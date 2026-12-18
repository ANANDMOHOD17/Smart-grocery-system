import React, { useState } from 'react';
import { Plus, X, FileText, ShoppingCart, CheckCircle2 } from 'lucide-react';
import { Product, Purchase, Supplier, UserRole } from '../types';
import { formatDateIN, formatDateTimeIN, formatINR } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface PurchasesViewProps {
  purchases: Purchase[];
  suppliers: Supplier[];
  products: Product[];
  userRole: UserRole;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const PurchasesView: React.FC<PurchasesViewProps> = ({
  purchases,
  suppliers,
  products,
  userRole,
  onRefresh,
  notify,
}) => {
  const isAdmin = userRole === 'Admin';
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [details, setDetails] = useState<Purchase | null>(null);
  useEscapeKey(isModalOpen, () => setIsModalOpen(false));
  useEscapeKey(Boolean(details), () => setDetails(null));
  const [supplierId, setSupplierId] = useState<number>(suppliers[0]?.supplier_id || 1);
  const [receivedStatus, setReceivedStatus] = useState<'Received' | 'Pending'>('Received');
  const [paymentMode, setPaymentMode] = useState<'Paid' | 'Partial' | 'Pending'>('Paid');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<
    {
      product_id: number;
      quantity: number;
      unit_cost: number;
      gst_rate: number;
      batch_number: string;
      expiry_date: string;
    }[]
  >([]);

  const openModal = () => {
    if (suppliers.length === 0 || products.length === 0) {
      notify('error', 'Ensure at least one supplier and one product exist before creating a purchase order.');
      return;
    }
    const firstProd = products[0];
    setSupplierId(suppliers[0].supplier_id);
    setReceivedStatus('Received');
    setPaymentMode('Paid');
    setNotes('');
    setItems([
      {
        product_id: firstProd.product_id,
        quantity: 20,
        unit_cost: firstProd.purchase_price,
        gst_rate: firstProd.gst_rate || 0,
        batch_number: `B-${Date.now().toString().slice(-4)}`,
        expiry_date: firstProd.expiry_date || '',
      },
    ]);
    setIsModalOpen(true);
  };

  const addLine = () => {
    const p = products[0];
    setItems([
      ...items,
      {
        product_id: p.product_id,
        quantity: 10,
        unit_cost: p.purchase_price,
        gst_rate: p.gst_rate || 0,
        batch_number: `B-${Date.now().toString().slice(-4)}`,
        expiry_date: p.expiry_date || '',
      },
    ]);
  };

  const updateProduct = (idx: number, prodId: number) => {
    const p = products.find((x) => x.product_id === prodId);
    const next = [...items];
    next[idx].product_id = prodId;
    if (p) {
      next[idx].unit_cost = p.purchase_price;
      next[idx].gst_rate = p.gst_rate || 0;
      next[idx].expiry_date = p.expiry_date || '';
    }
    setItems(next);
  };

  const subtotal = items.reduce((s, i) => s + i.quantity * i.unit_cost, 0);
  const taxTotal = items.reduce((s, i) => s + (i.quantity * i.unit_cost * i.gst_rate) / 100, 0);
  const grandTotal = Number((subtotal + taxTotal).toFixed(2));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const paid =
        paymentMode === 'Paid' ? grandTotal : paymentMode === 'Pending' ? 0 : Math.min(grandTotal, amountPaid);
      await api.createPurchase({
        supplier_id: supplierId,
        items,
        received_status: receivedStatus,
        amount_paid: paid,
        payment_method: paymentMethod,
        notes,
      });
      setIsModalOpen(false);
      await onRefresh();
      notify('success', `Purchase order recorded (${formatINR(grandTotal)}).`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleMarkReceived = async (po: Purchase) => {
    try {
      await api.receivePurchase(po.purchase_id);
      await onRefresh();
      notify('success', `Stock received for ${po.purchase_invoice_no}.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="purchases-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Purchase Orders
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Wholesale stock purchases, GST input tracking, supplier payments, and batch receiving
          </p>
        </div>

        {isAdmin && (
          <button type="button" onClick={openModal} className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer self-start">
            <Plus className="w-4 h-4" />
            <span>Create Purchase Order</span>
          </button>
        )}
      </div>

      <div className="ap-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Total (₹)</th>
                <th className="py-3 px-4">Paid (₹)</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4">Received Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchases.map((p) => (
                <tr key={p.purchase_id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">{p.purchase_invoice_no}</td>
                  <td className="py-3 px-4 font-semibold">{p.supplier_name}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{formatDateTimeIN(p.purchase_date)}</td>
                  <td className="py-3 px-4 font-mono font-bold">{formatINR(p.total_amount)}</td>
                  <td className="py-3 px-4 font-mono">{formatINR(p.amount_paid)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        p.payment_status === 'Paid'
                          ? 'bg-emerald-100 text-[#15803D]'
                          : p.payment_status === 'Partial'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-[#B91C1C]'
                      }`}
                    >
                      {p.payment_status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        p.received_status === 'Received'
                          ? 'bg-emerald-100 text-[#15803D]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.received_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    {isAdmin && p.received_status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => handleMarkReceived(p)}
                        className="px-2.5 py-1 rounded bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Receive Stock</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDetails(p)}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>
                  </td>
                </tr>
              ))}
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <ShoppingCart className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    No purchase orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Purchase Order Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Purchase Order"
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#0F172A]">Create Purchase Order</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Supplier *</label>
                  <select value={supplierId} onChange={(e) => setSupplierId(Number(e.target.value))} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white">
                    {suppliers.map((s) => (
                      <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Receiving Status</label>
                  <select value={receivedStatus} onChange={(e) => setReceivedStatus(e.target.value as any)} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white">
                    <option value="Received">Received Immediately (Add to Stock)</option>
                    <option value="Pending">Pending Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                  <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Invoice / delivery memo" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-600">Purchase Line Items</span>
                  <button type="button" onClick={addLine} className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Add Line
                  </button>
                </div>

                {items.map((line, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Product</label>
                      <select value={line.product_id} onChange={(e) => updateProduct(idx, Number(e.target.value))} className="w-full min-h-[38px] px-2 bg-white border border-slate-300 rounded text-xs">
                        {products.map((p) => (
                          <option key={p.product_id} value={p.product_id}>{p.product_name} ({p.sku})</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Qty</label>
                      <input type="number" step="any" min="0.01" required value={line.quantity} onChange={(e) => { const n = [...items]; n[idx].quantity = parseFloat(e.target.value) || 0; setItems(n); }} className="w-full min-h-[38px] px-2 bg-white border border-slate-300 rounded text-xs font-mono" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Unit Cost (₹)</label>
                      <input type="number" step="0.01" min="0" required value={line.unit_cost} onChange={(e) => { const n = [...items]; n[idx].unit_cost = parseFloat(e.target.value) || 0; setItems(n); }} className="w-full min-h-[38px] px-2 bg-white border border-slate-300 rounded text-xs font-mono" />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">GST %</label>
                      <input type="number" step="0.1" min="0" value={line.gst_rate} onChange={(e) => { const n = [...items]; n[idx].gst_rate = parseFloat(e.target.value) || 0; setItems(n); }} className="w-full min-h-[38px] px-2 bg-white border border-slate-300 rounded text-xs font-mono" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Expiry Date</label>
                      <input type="date" value={line.expiry_date} onChange={(e) => { const n = [...items]; n[idx].expiry_date = e.target.value; setItems(n); }} className="w-full min-h-[38px] px-2 bg-white border border-slate-300 rounded text-xs" />
                    </div>
                    <div className="sm:col-span-1 text-right">
                      {items.length > 1 && (
                        <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="p-2 text-slate-400 hover:text-[#B91C1C] cursor-pointer">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Payment Options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Status</label>
                  <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as any)} className="w-full min-h-[40px] px-2.5 bg-white border border-slate-300 rounded-lg text-xs">
                    <option value="Paid">Fully Paid</option>
                    <option value="Partial">Partial Payment</option>
                    <option value="Pending">Pending (Credit)</option>
                  </select>
                </div>
                {paymentMode === 'Partial' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Amount Paid (₹)</label>
                    <input type="number" step="0.01" min="0" max={grandTotal} value={amountPaid} onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)} className="w-full min-h-[40px] px-2.5 bg-white border border-slate-300 rounded-lg text-xs font-mono" />
                  </div>
                )}
                {paymentMode !== 'Pending' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full min-h-[40px] px-2.5 bg-white border border-slate-300 rounded-lg text-xs">
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-[#0F172A] text-white rounded-lg flex flex-wrap justify-between items-center gap-2 text-sm">
                <span>Subtotal: {formatINR(subtotal)} + GST: {formatINR(taxTotal)}</span>
                <span className="text-lg font-bold font-mono text-amber-400">Total: {formatINR(grandTotal)}</span>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="ap-btn-secondary px-4 text-xs cursor-pointer">Cancel</button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">Save Purchase Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Breakdown Modal */}
      {details && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Purchase Order ${details.purchase_invoice_no}`}
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold font-mono">{details.purchase_invoice_no}</h3>
                <p className="text-xs text-slate-500">{details.supplier_name} • {formatDateIN(details.purchase_date)}</p>
              </div>
              <button type="button" onClick={() => setDetails(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto text-xs">
              {details.items.map((it, idx) => (
                <div key={idx} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{it.product_name}</p>
                    <p className="text-slate-500">Batch: {it.batch_number} {it.expiry_date ? `• Exp: ${formatDateIN(it.expiry_date)}` : ''}</p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold">{it.quantity} × {formatINR(it.unit_cost)} (+{it.gst_rate}% GST)</p>
                    <p className="text-slate-600">{formatINR(it.total_cost)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between font-bold text-sm">
              <span>Total Purchase</span>
              <span className="font-mono">{formatINR(details.total_amount)}</span>
            </div>
            <button type="button" onClick={() => setDetails(null)} className="w-full ap-btn-primary text-xs cursor-pointer">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};
