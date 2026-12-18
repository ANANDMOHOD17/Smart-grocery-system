import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  AlertTriangle,
  ShoppingBag,
  UserPlus,
  History,
  RotateCcw,
  FileText,
  X,
  Loader2,
} from 'lucide-react';
import {
  Category,
  Customer,
  PaymentMethod,
  Product,
  Sale,
  StoreSettings,
  UserRole,
} from '../types';
import { formatDateTimeIN, formatINR } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';
import { InvoiceModal } from './InvoiceModal';

interface BillingViewProps {
  products: Product[];
  categories: Category[];
  customers: Customer[];
  sales: Sale[];
  settings: StoreSettings | null;
  userRole: UserRole;
  onSaleCompleted: () => Promise<void>;
  onCustomerCreated: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

interface CartLine {
  product: Product;
  quantity: number;
}

export const BillingView: React.FC<BillingViewProps> = ({
  products,
  categories,
  customers,
  sales,
  settings,
  userRole,
  onSaleCompleted,
  onCustomerCreated,
  notify,
}) => {
  const [subView, setSubView] = useState<'pos' | 'history'>('pos');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [discountType, setDiscountType] = useState<'Fixed' | 'Percentage'>('Fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [partialMode, setPartialMode] = useState(false);
  const [amountPaidInput, setAmountPaidInput] = useState<string>('');
  const [paymentRef, setPaymentRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<Sale | null>(null);

  // Quick Add Customer Modal
  const [showAddCust, setShowAddCust] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustMobile, setNewCustMobile] = useState('');
  const [newCustAddr, setNewCustAddr] = useState('');
  useEscapeKey(showAddCust, () => setShowAddCust(false));

  const gstEnabled = settings ? settings.gst_enabled : true;
  const enabledMethods: PaymentMethod[] =
    settings?.enabled_payment_methods?.length
      ? settings.enabled_payment_methods
      : ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar'];

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (p.status === 'Discontinued') return false;
      const matchesQuery =
        !q ||
        p.product_name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q));
      const matchesCat =
        selectedCategory === 'All' || p.category_name === selectedCategory;
      return matchesQuery && matchesCat;
    });
  }, [products, search, selectedCategory]);

  const addProductToCart = (product: Product) => {
    if (product.is_expired) {
      notify('error', `"${product.product_name}" is expired (${product.expiry_date}) and cannot be sold.`);
      return;
    }
    if (product.quantity <= 0) {
      notify('error', `"${product.product_name}" is out of stock.`);
      return;
    }

    const existing = cart.find((c) => c.product.product_id === product.product_id);
    if (existing) {
      if (existing.quantity + 1 > product.quantity) {
        notify('error', `Only ${product.quantity} ${product.unit} available in stock.`);
        return;
      }
      setCart(
        cart.map((c) =>
          c.product.product_id === product.product_id
            ? { ...c, quantity: Number((c.quantity + 1).toFixed(3)) }
            : c
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && search.trim()) {
      const q = search.trim().toLowerCase();
      const exact = products.find(
        (p) =>
          (p.barcode && p.barcode.toLowerCase() === q) ||
          p.sku.toLowerCase() === q
      );
      if (exact) {
        e.preventDefault();
        addProductToCart(exact);
        setSearch('');
      }
    }
  };

  const updateCartQty = (productId: number, nextQty: number) => {
    if (nextQty <= 0) {
      setCart(cart.filter((c) => c.product.product_id !== productId));
      return;
    }
    const line = cart.find((c) => c.product.product_id === productId);
    if (line && nextQty > line.product.quantity) {
      notify('error', `Maximum available stock is ${line.product.quantity} ${line.product.unit}.`);
      return;
    }
    setCart(
      cart.map((c) =>
        c.product.product_id === productId ? { ...c, quantity: nextQty } : c
      )
    );
  };

  // Calculations mirroring backend exactly
  const subtotal = Number(
    cart.reduce((sum, c) => sum + c.quantity * c.product.selling_price, 0).toFixed(2)
  );
  const discountAmount =
    discountValue > 0
      ? discountType === 'Percentage'
        ? Number(((subtotal * Math.min(100, discountValue)) / 100).toFixed(2))
        : Number(Math.min(subtotal, discountValue).toFixed(2))
      : 0;
  const ratio = subtotal > 0 ? (subtotal - discountAmount) / subtotal : 1;

  const totalTax = gstEnabled
    ? Number(
        cart
          .reduce((sum, c) => {
            const lineBase = c.quantity * c.product.selling_price;
            const taxable = Math.max(0, lineBase * ratio);
            return sum + (taxable * (c.product.gst_rate || 0)) / 100;
          }, 0)
          .toFixed(2)
      )
    : 0;

  const grandTotal = Number((Math.max(0, subtotal - discountAmount) + totalTax).toFixed(2));

  const effectiveAmountPaid =
    paymentMethod === 'Credit / Udhaar'
      ? partialMode
        ? Math.min(grandTotal, Math.max(0, Number(amountPaidInput || 0)))
        : 0
      : partialMode
      ? Math.min(grandTotal, Math.max(0, Number(amountPaidInput || 0)))
      : grandTotal;

  const balanceDue = Number((grandTotal - effectiveAmountPaid).toFixed(2));

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (balanceDue > 0 && !selectedCustomerId) {
      notify('error', 'Select a registered customer for Credit / Udhaar or partial payment.');
      return;
    }

    setSubmitting(true);
    try {
      const createdSale = await api.checkoutSale({
        customer_id: selectedCustomerId,
        items: cart.map((c) => ({ product_id: c.product.product_id, quantity: c.quantity })),
        discount_type: discountType,
        discount_value: discountValue,
        payment_method: paymentMethod,
        amount_paid: effectiveAmountPaid,
        payment_reference: paymentRef.trim() || undefined,
      });

      setCart([]);
      setDiscountValue(0);
      setPartialMode(false);
      setAmountPaidInput('');
      setPaymentRef('');
      setActiveInvoice(createdSale);
      await onSaleCompleted();
      notify('success', `Bill ${createdSale.invoice_no} generated (${formatINR(createdSale.total_amount)}).`);
    } catch (err: any) {
      notify('error', err.message || 'Failed to complete bill.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const cust = await api.createCustomer({
        customer_name: newCustName,
        mobile: newCustMobile,
        address: newCustAddr,
      });
      await onCustomerCreated();
      setSelectedCustomerId(cust.customer_id);
      setShowAddCust(false);
      setNewCustName('');
      setNewCustMobile('');
      setNewCustAddr('');
      notify('success', `Customer "${cust.customer_name}" registered.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleRefund = async (sale: Sale) => {
    if (!confirm(`Refund bill ${sale.invoice_no} (${formatINR(sale.total_amount)}) and restore stock?`)) {
      return;
    }
    try {
      await api.refundSale(sale.sale_id);
      await onSaleCompleted();
      notify('info', `Bill ${sale.invoice_no} refunded and stock restored.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const categoryNames = ['All', ...categories.map((c) => c.category_name)];

  return (
    <div id="billing-view" className="space-y-6">
      {/* Header + POS / History Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Billing &amp; POS Terminal
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Fast barcode billing, category-wise GST, Cash/UPI/Udhaar &amp; printable invoices
          </p>
        </div>

        <div className="inline-flex bg-white border border-slate-200 p-1 rounded-lg gap-1 self-start">
          <button
            type="button"
            onClick={() => setSubView('pos')}
            className={`px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              subView === 'pos' ? 'bg-[#0F172A] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>New Bill</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('history')}
            className={`px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              subView === 'history' ? 'bg-[#0F172A] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Bills History ({sales.length})</span>
          </button>
        </div>
      </div>

      {subView === 'pos' ? (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left: Search & Product Grid */}
          <div className="flex-1 w-full min-w-0 space-y-4">
            <div className="ap-card p-4 space-y-3">
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pos-barcode-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Scan barcode or search product by name, brand, or SKU (Press Enter on barcode)..."
                  className="w-full min-h-[48px] pl-11 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-[#0F172A] focus:bg-white focus:border-[#15803D]"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {categoryNames.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border cursor-pointer transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredProducts.map((p) => {
                const blocked = Boolean(p.is_expired) || p.quantity <= 0;
                const isLow = !blocked && p.quantity <= p.min_stock;
                return (
                  <div
                    key={p.product_id}
                    className={`ap-card p-4 flex flex-col justify-between gap-3 ${
                      blocked ? 'opacity-70 bg-slate-50' : 'hover:border-[#15803D]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono text-slate-500">#{p.sku}</span>
                        {p.is_expired ? (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-red-100 text-[#B91C1C]">
                            Expired — Blocked
                          </span>
                        ) : p.quantity <= 0 ? (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-red-100 text-[#B91C1C]">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800">
                            Low: {p.quantity} {p.unit}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-[#15803D]">
                            {p.quantity} {p.unit}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-[#0F172A] leading-snug line-clamp-2">
                        {p.product_name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {p.category_name} • GST {gstEnabled ? `${p.gst_rate}%` : 'Off'}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-base font-bold font-mono text-[#0F172A]">
                          {formatINR(p.selling_price)}
                        </p>
                        {p.mrp > p.selling_price && (
                          <p className="text-[11px] text-slate-400 line-through font-mono">
                            MRP {formatINR(p.mrp)}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={blocked}
                        onClick={() => addProductToCart(p)}
                        className="ap-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredProducts.length === 0 && (
                <div className="col-span-full ap-card py-12 text-center space-y-1.5">
                  <ShoppingBag className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-[#0F172A]">No products found</p>
                  <p className="text-xs text-slate-500">
                    Adjust your search or add products in Product Management.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Current Bill Panel */}
          <aside className="w-full lg:w-[430px] lg:flex-shrink-0 ap-card border-t-4 border-t-[#15803D] p-5 space-y-4 lg:sticky lg:top-20">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#15803D]" />
                <h2 className="text-lg font-bold text-[#0F172A]">Current Bill</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                {cart.length} {cart.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {/* Customer Select + Quick Add */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">Customer</label>
                <button
                  type="button"
                  onClick={() => setShowAddCust(true)}
                  className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Quick Add</span>
                </button>
              </div>
              <select
                value={selectedCustomerId || ''}
                onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-[#0F172A]"
              >
                <option value="">Walk-in Customer (Cash / UPI / Card)</option>
                {customers.map((c) => (
                  <option key={c.customer_id} value={c.customer_id}>
                    {c.customer_name} ({c.mobile}) {c.outstanding_balance > 0 ? `• Due: ${formatINR(c.outstanding_balance)}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Cart Items */}
            <div className="max-h-60 overflow-y-auto divide-y divide-dashed divide-slate-200 border-y border-dashed border-slate-200">
              {cart.map((line) => (
                <div key={line.product.product_id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">
                      {line.product.product_name}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      {formatINR(line.product.selling_price)} / {line.product.unit} • GST {gstEnabled ? `${line.product.gst_rate}%` : '0%'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(line.product.product_id, Number((line.quantity - 1).toFixed(3)))}
                      className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={line.quantity}
                      onChange={(e) => updateCartQty(line.product.product_id, parseFloat(e.target.value) || 0)}
                      className="w-14 text-center py-1 border border-slate-300 rounded text-xs font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => updateCartQty(line.product.product_id, Number((line.quantity + 1).toFixed(3)))}
                      className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>

                    <span className="w-20 text-right font-mono text-xs font-bold text-[#0F172A]">
                      {formatINR(line.quantity * line.product.selling_price)}
                    </span>

                    <button
                      type="button"
                      onClick={() => updateCartQty(line.product.product_id, 0)}
                      className="p-1 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {cart.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-500">
                  Add products from the left catalog to start a bill.
                </div>
              )}
            </div>

            {/* Discount */}
            <div className="grid grid-cols-3 gap-2">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'Fixed' | 'Percentage')}
                className="min-h-[40px] px-2.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
              >
                <option value="Fixed">Discount (₹)</option>
                <option value="Percentage">Discount (%)</option>
              </select>
              <input
                type="number"
                min="0"
                step="0.01"
                value={discountValue || ''}
                onChange={(e) => setDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))}
                placeholder={discountType === 'Fixed' ? '₹ Amount' : '% Off'}
                className="col-span-2 min-h-[40px] px-3 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">Payment Method</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {enabledMethods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(method);
                      if (method === 'Credit / Udhaar') {
                        setPartialMode(true);
                        setAmountPaidInput('0');
                      } else {
                        setPartialMode(false);
                        setAmountPaidInput('');
                      }
                    }}
                    className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      paymentMethod === method
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={partialMode}
                    onChange={(e) => {
                      setPartialMode(e.target.checked);
                      if (!e.target.checked) setAmountPaidInput('');
                    }}
                    className="rounded border-slate-300"
                  />
                  <span>Partial payment / custom paid amount</span>
                </label>
              </div>

              {partialMode && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Amount Paid (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={grandTotal}
                      step="0.01"
                      value={amountPaidInput}
                      onChange={(e) => setAmountPaidInput(e.target.value)}
                      placeholder="0.00"
                      className="w-full min-h-[40px] px-3 border border-slate-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Payment Ref (UPI/Txn)
                    </label>
                    <input
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="Optional ref"
                      className="w-full min-h-[40px] px-3 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
              )}

              {!partialMode && paymentMethod === 'UPI' && (
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="Optional UPI Transaction ID / Reference"
                  className="w-full min-h-[40px] px-3 border border-slate-300 rounded-lg text-xs"
                />
              )}
            </div>

            {/* Totals Summary */}
            <div className="pt-3 border-t border-slate-200 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#15803D] font-semibold">
                  <span>Discount</span>
                  <span className="font-mono">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Applicable GST {gstEnabled ? '' : '(Disabled)'}</span>
                <span className="font-mono">{formatINR(totalTax)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-[#0F172A] pt-2 border-t border-slate-300">
                <span>Final Total</span>
                <span className="font-mono text-[#15803D]">{formatINR(grandTotal)}</span>
              </div>

              {balanceDue > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs flex justify-between font-bold text-amber-900">
                  <span>Balance Due (Udhaar):</span>
                  <span className="font-mono">{formatINR(balanceDue)}</span>
                </div>
              )}

              {balanceDue > 0 && !selectedCustomerId && (
                <p className="text-xs text-[#B91C1C] font-semibold flex items-center gap-1 pt-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Select a customer above to record Udhaar balance.</span>
                </p>
              )}

              <button
                id="btn-complete-sale"
                type="button"
                disabled={cart.length === 0 || submitting}
                onClick={handleCheckout}
                className="w-full ap-btn-primary mt-2 px-5 py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {submitting ? 'Processing Bill...' : `Complete Bill (${formatINR(grandTotal)})`}
                </span>
              </button>
            </div>
          </aside>
        </div>
      ) : (
        /* Bills History Table */
        <div className="ap-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[800px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Paid / Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((s) => (
                  <tr key={s.sale_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">{s.invoice_no}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{formatDateTimeIN(s.sale_date)}</td>
                    <td className="py-3 px-4 font-medium">{s.customer_name}</td>
                    <td className="py-3 px-4 text-slate-600">{s.items?.length || 0}</td>
                    <td className="py-3 px-4">{s.payment_method}</td>
                    <td className="py-3 px-4 font-mono font-bold">{formatINR(s.total_amount)}</td>
                    <td className="py-3 px-4 font-mono text-xs">
                      <span className="text-[#15803D] font-semibold">{formatINR(s.amount_paid)}</span>
                      {s.balance_due > 0 && (
                        <span className="block text-[#B91C1C] font-bold">Due: {formatINR(s.balance_due)}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          s.status === 'REFUNDED'
                            ? 'bg-slate-200 text-slate-700'
                            : s.payment_status === 'Paid'
                            ? 'bg-emerald-100 text-[#15803D]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {s.status === 'REFUNDED' ? 'REFUNDED' : s.payment_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setActiveInvoice(s)}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>
                      {userRole === 'Admin' && s.status === 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => handleRefund(s)}
                          className="px-2.5 py-1 rounded border border-red-200 text-[#B91C1C] hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Refund</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {sales.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      No bills generated yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Add Customer Modal */}
      {showAddCust && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Register Customer"
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#0F172A]">Quick Register Customer</h3>
              <button type="button" onClick={() => setShowAddCust(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleQuickAddCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="text"
                  required
                  value={newCustMobile}
                  onChange={(e) => setNewCustMobile(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={newCustAddr}
                  onChange={(e) => setNewCustAddr(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddCust(false)} className="ap-btn-secondary px-4 text-xs cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      <InvoiceModal
        sale={activeInvoice}
        settings={settings}
        onClose={() => setActiveInvoice(null)}
      />
    </div>
  );
};
