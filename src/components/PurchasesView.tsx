import React, { useState } from 'react';
import {
  Plus,
  X,
  FileText,
  ShoppingCart,
} from 'lucide-react';
import { Purchase, Supplier, Product, UserRole } from '../types';

interface PurchasesViewProps {
  purchases: Purchase[];
  suppliers: Supplier[];
  products: Product[];
  userRole: UserRole;
  onCreatePurchase: (data: {
    supplier_id: number;
    notes?: string;
    items: {
      product_id: number;
      quantity: number;
      unit_cost: number;
      batch_number?: string;
      expiry_date?: string;
    }[];
  }) => void;
}

export const PurchasesView: React.FC<PurchasesViewProps> = ({
  purchases,
  suppliers,
  products,
  userRole,
  onCreatePurchase,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number>(
    suppliers[0]?.supplier_id || 1
  );
  const [purchaseNotes, setPurchaseNotes] = useState('');
  const [lineItems, setLineItems] = useState<
    {
      product_id: number;
      quantity: number;
      unit_cost: number;
      batch_number: string;
      expiry_date: string;
    }[]
  >([
    {
      product_id: products[0]?.product_id || 1,
      quantity: 50,
      unit_cost: products[0]?.purchase_price || 1.0,
      batch_number: `B-${Math.floor(100 + Math.random() * 900)}`,
      expiry_date: '2026-09-30',
    },
  ]);

  const [selectedPurchaseDetails, setSelectedPurchaseDetails] = useState<Purchase | null>(null);

  const handleAddLineItem = () => {
    const defaultProd = products[0];
    setLineItems([
      ...lineItems,
      {
        product_id: defaultProd ? defaultProd.product_id : 1,
        quantity: 20,
        unit_cost: defaultProd ? defaultProd.purchase_price : 1.0,
        batch_number: `B-${Math.floor(100 + Math.random() * 900)}`,
        expiry_date: '2026-09-30',
      },
    ]);
  };

  const handleRemoveLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const handleProductChange = (index: number, productId: number) => {
    const prod = products.find((p) => p.product_id === productId);
    const updated = [...lineItems];
    updated[index].product_id = productId;
    if (prod) {
      updated[index].unit_cost = prod.purchase_price;
    }
    setLineItems(updated);
  };

  const calculateTotal = () => {
    return lineItems.reduce((sum, item) => sum + item.quantity * item.unit_cost, 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lineItems.length === 0) {
      alert('Please add at least one line item.');
      return;
    }

    onCreatePurchase({
      supplier_id: Number(selectedSupplierId),
      notes: purchaseNotes,
      items: lineItems,
    });

    setIsModalOpen(false);
  };

  return (
    <div id="purchases-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="sg-page-title">Purchases</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Supplier deliveries, batch assignments, and inward stock orders.
          </p>
        </div>

        {userRole === 'Admin' && (
          <button
            id="btn-create-purchase-order"
            type="button"
            onClick={() => {
              setSelectedSupplierId(suppliers[0]?.supplier_id || 1);
              setLineItems([
                {
                  product_id: products[0]?.product_id || 1,
                  quantity: 50,
                  unit_cost: products[0]?.purchase_price || 1.0,
                  batch_number: `B-${Math.floor(100 + Math.random() * 900)}`,
                  expiry_date: '2026-09-30',
                },
              ]);
              setIsModalOpen(true);
            }}
            className="sg-btn-primary px-5 py-2 text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create purchase order</span>
          </button>
        )}
      </div>

      {/* Purchases Table */}
      <div className="sg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px] text-[#131921] min-w-[740px]">
            <thead className="bg-[#EAEDED]/60 border-b border-[#D5D9D9] text-[12px] font-bold text-[#565959] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5">PO Number</th>
                <th className="py-3 px-5">Supplier</th>
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Items Count</th>
                <th className="py-3 px-5">Total Cost</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5D9D9]">
              {purchases.map((p) => (
                <tr key={p.purchase_id} className="hover:bg-[#EAEDED]/40 transition-colors">
                  <td className="py-3.5 px-5 font-mono font-bold text-[#131921]">
                    {p.purchase_invoice_no}
                  </td>
                  <td className="py-3.5 px-5 font-semibold text-[#131921]">{p.supplier_name}</td>
                  <td className="py-3.5 px-5 text-[#565959]">{p.purchase_date.slice(0, 16)}</td>
                  <td className="py-3.5 px-5 text-[#565959]">
                    {p.items.reduce((s, i) => s + i.quantity, 0)} units ({p.items.length} SKUs)
                  </td>
                  <td className="py-3.5 px-5 font-bold font-mono text-[#131921]">
                    ${p.total_amount.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#E6F4F1] text-[#067D62] uppercase">
                      {p.payment_status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedPurchaseDetails(p)}
                      className="sg-link inline-flex items-center gap-1.5 text-[14px] min-h-[44px] px-2 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      <span>View breakdown</span>
                    </button>
                  </td>
                </tr>
              ))}

              {purchases.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 px-5 text-center">
                    <div className="space-y-1.5">
                      <ShoppingCart className="w-8 h-8 text-[#565959] mx-auto" />
                      <p className="text-[15px] font-semibold text-[#131921]">
                        No purchase orders yet
                      </p>
                      <p className="text-[14px] text-[#565959]">
                        Create a purchase order to receive stock from suppliers.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Purchase Order Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
              <div>
                <h3 className="sg-section-title">Create supplier purchase order</h3>
                <p className="text-[13px] text-[#565959]">
                  Auto-increments product stock and records batch numbers upon confirmation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#131921] hover:bg-[#EAEDED] rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Select Supplier *</label>
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] cursor-pointer"
                  >
                    {suppliers.map((s) => (
                      <option key={s.supplier_id} value={s.supplier_id}>
                        {s.supplier_name} ({s.contact_person})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Notes / Memo</label>
                  <input
                    type="text"
                    value={purchaseNotes}
                    onChange={(e) => setPurchaseNotes(e.target.value)}
                    placeholder="e.g. Regular weekly reorder batch"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#565959] uppercase tracking-wider">
                    Purchase Order Line Items
                  </span>
                  <button
                    type="button"
                    onClick={handleAddLineItem}
                    className="sg-link text-[14px] inline-flex items-center gap-1 min-h-[44px] px-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add item</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-64 overflow-y-auto">
                  {lineItems.map((item, index) => (
                    <div
                      key={index}
                      className="p-3 bg-[#EAEDED]/50 rounded-[8px] border border-[#D5D9D9] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-[14px]"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[12px] font-bold text-[#565959] mb-1">
                          Product
                        </label>
                        <select
                          value={item.product_id}
                          onChange={(e) => handleProductChange(index, Number(e.target.value))}
                          className="w-full min-h-[44px] px-2.5 py-1.5 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] text-[#131921] cursor-pointer"
                        >
                          {products.map((p) => (
                            <option key={p.product_id} value={p.product_id}>
                              {p.product_name} ({p.sku})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[12px] font-bold text-[#565959] mb-1">
                          Qty
                        </label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity}
                          onChange={(e) => {
                            const updated = [...lineItems];
                            updated[index].quantity = parseInt(e.target.value) || 1;
                            setLineItems(updated);
                          }}
                          className="w-full min-h-[44px] px-2.5 py-1.5 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] font-mono text-[#131921]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[12px] font-bold text-[#565959] mb-1">
                          Unit Cost ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={item.unit_cost}
                          onChange={(e) => {
                            const updated = [...lineItems];
                            updated[index].unit_cost = parseFloat(e.target.value) || 0;
                            setLineItems(updated);
                          }}
                          className="w-full min-h-[44px] px-2.5 py-1.5 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] font-mono text-[#131921]"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[12px] font-bold text-[#565959] mb-1">
                          Expiry Date
                        </label>
                        <input
                          type="date"
                          value={item.expiry_date}
                          onChange={(e) => {
                            const updated = [...lineItems];
                            updated[index].expiry_date = e.target.value;
                            setLineItems(updated);
                          }}
                          className="w-full min-h-[44px] px-2.5 py-1.5 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] text-[#131921] cursor-pointer"
                        />
                      </div>

                      <div className="sm:col-span-1 text-right">
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLineItem(index)}
                            aria-label="Remove line item"
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#B12704] rounded-full cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-[#EAEDED]/60 rounded-[8px] border border-[#D5D9D9] flex items-center justify-between">
                <span className="text-[15px] font-bold text-[#131921]">Total purchase amount:</span>
                <span className="text-[20px] font-bold text-[#131921] font-mono">
                  ${calculateTotal().toFixed(2)}
                </span>
              </div>

              <div className="pt-3 border-t border-[#D5D9D9] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="sg-btn-secondary px-5 text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sg-btn-primary px-6 text-[14px] cursor-pointer"
                >
                  Receive inward stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Breakdown Modal */}
      {selectedPurchaseDetails && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
              <div>
                <h3 className="sg-section-title font-mono">
                  {selectedPurchaseDetails.purchase_invoice_no}
                </h3>
                <p className="text-[14px] text-[#565959]">
                  Supplier: {selectedPurchaseDetails.supplier_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPurchaseDetails(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#131921] hover:bg-[#EAEDED] rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-[#D5D9D9] max-h-64 overflow-y-auto text-[14px]">
              {selectedPurchaseDetails.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#131921]">{item.product_name}</p>
                    <p className="text-[#565959] text-[13px]">
                      Batch: {item.batch_number} | Exp: {item.expiry_date}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold text-[#131921]">
                      {item.quantity} × ${item.unit_cost.toFixed(2)}
                    </p>
                    <p className="text-[#565959] font-semibold">${item.total_cost.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3.5 bg-[#EAEDED]/60 rounded-[8px] border border-[#D5D9D9] flex items-center justify-between text-[15px] font-bold">
              <span>Total received:</span>
              <span className="font-mono text-[18px] text-[#131921]">
                ${selectedPurchaseDetails.total_amount.toFixed(2)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSelectedPurchaseDetails(null)}
              className="w-full sg-btn-primary px-5 text-[15px] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
