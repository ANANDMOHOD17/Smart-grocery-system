import React, { useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Tag,
  Printer,
  CheckCircle2,
  AlertTriangle,
  ShoppingBag,
  Sparkles,
  ReceiptText,
} from 'lucide-react';
import { Product, Customer, Discount, Sale, Payment } from '../types';

interface SalesBillingViewProps {
  products: Product[];
  customers: Customer[];
  discounts: Discount[];
  sales: Sale[];
  onProcessSale: (data: {
    customer_id?: number | null;
    items: { product_id: number; quantity: number }[];
    discount_code?: string;
    payment_method: Payment['payment_method'];
    tax_rate?: number;
  }) => Sale;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export const SalesBillingView: React.FC<SalesBillingViewProps> = ({
  products,
  customers,
  discounts,
  sales: _sales,
  onProcessSale,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [discountCodeInput, setDiscountCodeInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<Discount | null>(null);
  const [discountError, setDiscountError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Payment['payment_method']>('Card');
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [transactionError, setTransactionError] = useState('');

  // Filter products for POS grid
  const availableProducts = products.filter((p) => {
    const matchSearch =
      p.product_name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.includes(search));

    const matchCat =
      selectedCategory === 'All' || p.category_name === selectedCategory;

    return matchSearch && matchCat && p.quantity > 0;
  });

  const handleAddToCart = (product: Product) => {
    setTransactionError('');
    const existing = cart.find((item) => item.product.product_id === product.product_id);
    if (existing) {
      if (existing.quantity + 1 > product.quantity) {
        setTransactionError(`Cannot add more. Only ${product.quantity} units available in inventory.`);
        return;
      }
      setCart(
        cart.map((item) =>
          item.product.product_id === product.product_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const handleUpdateQty = (productId: number, delta: number) => {
    setTransactionError('');
    setCart(
      cart
        .map((item) => {
          if (item.product.product_id === productId) {
            const newQty = item.quantity + delta;
            if (newQty > item.product.quantity) {
              setTransactionError(
                `Max inventory reached: Only ${item.product.quantity} in stock.`
              );
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveFromCart = (productId: number) => {
    setCart(cart.filter((item) => item.product.product_id !== productId));
  };

  const handleApplyDiscount = () => {
    setDiscountError('');
    if (!discountCodeInput.trim()) return;

    const matched = discounts.find(
      (d) =>
        d.discount_code.toUpperCase() === discountCodeInput.trim().toUpperCase() &&
        d.status === 'Active'
    );

    if (!matched) {
      setDiscountError('Invalid or expired promo code.');
      setAppliedDiscount(null);
      return;
    }

    const subtotal = cart.reduce(
      (sum, item) => sum + item.quantity * item.product.selling_price,
      0
    );

    if (subtotal < matched.min_purchase_amount) {
      setDiscountError(
        `Requires minimum purchase of $${matched.min_purchase_amount.toFixed(2)}.`
      );
      setAppliedDiscount(null);
      return;
    }

    setAppliedDiscount(matched);
  };

  // Calculations
  const subtotal = cart.reduce(
    (sum, item) => sum + item.quantity * item.product.selling_price,
    0
  );

  let discountAmount = 0;
  if (appliedDiscount && subtotal >= appliedDiscount.min_purchase_amount) {
    if (appliedDiscount.discount_type === 'Percentage') {
      discountAmount = (subtotal * appliedDiscount.discount_value) / 100;
    } else {
      discountAmount = appliedDiscount.discount_value;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const taxRate = 0.05; // 5% tax
  const taxAmount = discountedSubtotal * taxRate;
  const grandTotal = discountedSubtotal + taxAmount;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setTransactionError('');

    try {
      const saleResult = onProcessSale({
        customer_id: selectedCustomerId,
        items: cart.map((c) => ({
          product_id: c.product.product_id,
          quantity: c.quantity,
        })),
        discount_code: appliedDiscount?.discount_code,
        payment_method: paymentMethod,
        tax_rate: taxRate,
      });

      // Clear cart on success
      setCart([]);
      setAppliedDiscount(null);
      setDiscountCodeInput('');
      setCompletedSale(saleResult);
    } catch (err: any) {
      setTransactionError(err.message || 'Transaction failed');
    }
  };

  const categoriesList = ['All', ...new Set(products.map((p) => p.category_name || 'General'))];

  return (
    <div id="sales-pos-view" className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="sg-page-title">Billing</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Scan barcodes or pick items to build a customer receipt.
          </p>
        </div>
      </div>

      {transactionError && (
        <div
          role="alert"
          className="sg-card p-4 bg-[#FDF2F2] border-[#B12704] text-[#B12704] text-[15px] font-semibold flex items-center gap-3"
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{transactionError}</span>
        </div>
      )}

      {/* Two-Column Workspace: Left Product Catalog + Right 420px Receipt */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left: Search/Barcode Field + 3-column Product Grid */}
        <div className="flex-1 w-full min-w-0 space-y-5">
          <div className="sg-card p-4 sm:p-5 space-y-4">
            <div className="relative">
              <Search className="w-5 h-5 text-[#565959] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="pos-search-input"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Scan barcode or search by product name or SKU..."
                aria-label="Scan barcode or search products"
                className="w-full min-h-[50px] pl-12 pr-4 py-2.5 bg-white border border-[#D5D9D9] rounded-[8px] text-[16px] text-[#131921] placeholder-[#565959]"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {categoriesList.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[44px] px-4 py-1.5 rounded-full text-[14px] font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-[#232F3E] text-white border-[#232F3E]'
                        : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Column Grid of White Product Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {availableProducts.map((product) => {
              const isLow = product.quantity <= product.min_stock;
              return (
                <article
                  key={product.product_id}
                  className="sg-card p-4 flex flex-col justify-between gap-3 hover:border-[#131921] transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-mono text-[#565959]">#{product.sku}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          isLow
                            ? 'bg-[#FDF2F2] text-[#B12704] border border-[#F5C6CB]'
                            : 'bg-[#E6F4F1] text-[#067D62]'
                        }`}
                      >
                        {isLow ? `Low: ${product.quantity}` : `${product.quantity} in stock`}
                      </span>
                    </div>

                    <h3 className="text-[16px] font-bold text-[#131921] leading-snug line-clamp-2">
                      {product.product_name}
                    </h3>
                    <p className="text-[13px] text-[#565959]">
                      {product.category_name || 'General'} • {product.unit}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#D5D9D9] space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[20px] font-bold font-mono text-[#131921]">
                        ${product.selling_price.toFixed(2)}
                      </span>
                      <span className="text-[13px] text-[#565959]">per {product.unit}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className="w-full sg-btn-primary px-4 py-2 text-[14px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add to bill</span>
                    </button>
                  </div>
                </article>
              );
            })}

            {availableProducts.length === 0 && (
              <div className="col-span-full sg-card py-12 px-4 text-center space-y-2">
                <ShoppingBag className="w-8 h-8 text-[#565959] mx-auto" />
                <p className="text-[15px] font-semibold text-[#131921]">
                  No products found
                </p>
                <p className="text-[14px] text-[#565959]">
                  No in-stock items matched your search or category filter.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right (420px): Receipt-Styled Current Bill */}
        <aside
          aria-label="Current bill receipt"
          className="w-full lg:w-[420px] lg:flex-shrink-0 sg-card border-t-[6px] border-t-[#FF9900] p-5 sm:p-6 space-y-5 lg:sticky lg:top-[96px]"
        >
          {/* Receipt Header */}
          <div className="flex items-center justify-between pb-3 border-b border-dashed border-[#D5D9D9]">
            <div className="flex items-center gap-2">
              <ReceiptText className="w-5 h-5 text-[#131921]" />
              <h2 className="sg-section-title">Current bill</h2>
            </div>
            <span className="px-3 py-1 rounded-full text-[13px] font-bold bg-[#EAEDED] text-[#131921] border border-[#D5D9D9]">
              {cart.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          {/* Customer Selector */}
          <div>
            <label
              htmlFor="pos-customer-select"
              className="block text-[13px] font-bold text-[#131921] mb-1.5"
            >
              Customer (Loyalty)
            </label>
            <select
              id="pos-customer-select"
              value={selectedCustomerId || ''}
              onChange={(e) =>
                setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)
              }
              className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] text-[#131921] cursor-pointer"
            >
              <option value="">Walk-in Customer (Guest)</option>
              {customers.map((c) => (
                <option key={c.customer_id} value={c.customer_id}>
                  {c.customer_name} ({c.loyalty_points} pts) - {c.phone}
                </option>
              ))}
            </select>
          </div>

          {/* Receipt Items List with Dashed Lines Between Items */}
          <div className="max-h-64 overflow-y-auto divide-y divide-dashed divide-[#D5D9D9] border-y border-dashed border-[#D5D9D9]">
            {cart.map((item) => (
              <div
                key={item.product.product_id}
                className="py-3 flex items-center justify-between gap-2"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#131921] truncate">
                    {item.product.product_name}
                  </p>
                  <p className="text-[13px] text-[#565959] font-mono">
                    ${item.product.selling_price.toFixed(2)} / {item.product.unit}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="inline-flex items-center border border-[#D5D9D9] rounded-full bg-[#EAEDED]/50">
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(item.product.product_id, -1)}
                      aria-label={`Decrease ${item.product.product_name} quantity`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#131921] hover:bg-[#EAEDED] rounded-l-full cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 font-bold text-[#131921] font-mono text-[14px]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(item.product.product_id, 1)}
                      aria-label={`Increase ${item.product.product_name} quantity`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#131921] hover:bg-[#EAEDED] rounded-r-full cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="font-bold text-[#131921] font-mono text-[14px] w-16 text-right">
                    ${(item.quantity * item.product.selling_price).toFixed(2)}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleRemoveFromCart(item.product.product_id)}
                    aria-label={`Remove ${item.product.product_name}`}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#565959] hover:text-[#B12704] rounded-full cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {cart.length === 0 && (
              <div className="py-8 text-center space-y-1.5">
                <ShoppingBag className="w-8 h-8 mx-auto text-[#565959]" />
                <p className="text-[15px] font-semibold text-[#131921]">Bill is empty</p>
                <p className="text-[13px] text-[#565959]">
                  Select "Add to bill" on any product card to begin.
                </p>
              </div>
            )}
          </div>

          {/* Discount Promo Field */}
          <div>
            <label
              htmlFor="pos-promo-input"
              className="block text-[13px] font-bold text-[#131921] mb-1.5"
            >
              Discount code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#565959] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pos-promo-input"
                  type="text"
                  value={discountCodeInput}
                  onChange={(e) => setDiscountCodeInput(e.target.value.toUpperCase())}
                  placeholder="Promo (SAVE10, FRESH20)"
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] uppercase font-mono text-[#131921] placeholder-[#565959]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyDiscount}
                className="sg-btn-secondary px-5 text-[14px] cursor-pointer"
              >
                Apply
              </button>
            </div>
            {discountError && (
              <p className="text-[13px] text-[#B12704] font-semibold mt-1.5">{discountError}</p>
            )}
            {appliedDiscount && (
              <p className="text-[13px] text-[#067D62] font-semibold mt-1.5 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Applied: {appliedDiscount.discount_name}
              </p>
            )}
          </div>

          {/* Payment Method Buttons */}
          <div>
            <span className="block text-[13px] font-bold text-[#131921] mb-1.5">
              Payment method
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['Card', 'Cash', 'UPI', 'Store Credit'] as const).map((method) => {
                const isSelected = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[44px] px-2 py-2 rounded-full text-[13px] font-semibold transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-[#232F3E] text-white border-[#232F3E]'
                        : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subtotal, Discount, Tax & Large Total */}
          <div className="pt-3 border-t border-dashed border-[#D5D9D9] space-y-2 text-[15px]">
            <div className="flex justify-between text-[#565959]">
              <span>Subtotal</span>
              <span className="font-mono font-semibold text-[#131921]">
                ${subtotal.toFixed(2)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#067D62] font-semibold">
                <span>Discount ({appliedDiscount?.discount_code})</span>
                <span className="font-mono">-${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#565959]">
              <span>Sales Tax (5%)</span>
              <span className="font-mono font-semibold text-[#131921]">
                ${taxAmount.toFixed(2)}
              </span>
            </div>

            <div className="pt-3 border-t border-dashed border-[#D5D9D9] flex items-baseline justify-between">
              <span className="text-[18px] font-bold text-[#131921]">Total</span>
              <span className="text-[28px] font-bold font-mono text-[#131921]">
                ${grandTotal.toFixed(2)}
              </span>
            </div>

            <button
              id="btn-complete-checkout"
              type="button"
              disabled={cart.length === 0}
              onClick={handleCheckout}
              className="w-full sg-btn-primary mt-3 px-6 py-3 text-[16px] cursor-pointer"
            >
              Complete sale
            </button>
          </div>
        </aside>
      </div>

      {/* Sale Success & Thermal Receipt Modal */}
      {completedSale && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card border-t-[6px] border-t-[#FF9900] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="text-center space-y-1">
              <div className="w-11 h-11 rounded-full bg-[#E6F4F1] text-[#067D62] flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="sg-section-title">Sale completed</h3>
              <p className="text-[14px] text-[#565959]">
                Transaction saved and product stock updated.
              </p>
            </div>

            <div className="p-4 bg-[#EAEDED]/50 rounded-[8px] border border-dashed border-[#D5D9D9] font-mono text-[13px] text-[#131921] space-y-3">
              <div className="text-center border-b border-dashed border-[#D5D9D9] pb-2">
                <p className="font-bold text-[14px]">SMART GROCERY</p>
                <p className="text-[12px] text-[#565959]">1400 Market Street, San Francisco, CA</p>
                <p className="text-[12px] text-[#565959]">Invoice: #{completedSale.invoice_no}</p>
                <p className="text-[12px] text-[#565959]">{completedSale.sale_date}</p>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {completedSale.items.map((i, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="truncate pr-2">
                      {i.quantity}x {i.product_name}
                    </span>
                    <span>${i.total_price.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-[#D5D9D9] pt-2 space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${completedSale.subtotal.toFixed(2)}</span>
                </div>
                {completedSale.discount_amount > 0 && (
                  <div className="flex justify-between text-[#067D62]">
                    <span>Discount ({completedSale.discount_code}):</span>
                    <span>-${completedSale.discount_amount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax (5%):</span>
                  <span>${completedSale.tax_amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-[16px] pt-1.5 border-t border-dashed border-[#D5D9D9]">
                  <span>TOTAL:</span>
                  <span>${completedSale.total_amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[12px] text-[#565959] pt-1">
                  <span>Payment:</span>
                  <span>
                    {completedSale.payment?.payment_method} ({completedSale.payment?.payment_reference})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 sg-btn-secondary px-4 py-2 text-[14px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print bill</span>
              </button>
              <button
                type="button"
                onClick={() => setCompletedSale(null)}
                className="flex-1 sg-btn-primary px-4 py-2 text-[14px] cursor-pointer"
              >
                Next sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
