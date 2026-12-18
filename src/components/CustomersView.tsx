import React, { useState } from 'react';
import { Users, Plus, Edit2, Search, X, IndianRupee, History } from 'lucide-react';
import { Customer, CustomerCredit, Sale } from '../types';
import { formatDateIN, formatDateTimeIN, formatINR } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface CustomersViewProps {
  customers: Customer[];
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  onRefresh,
  notify,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState({ customer_name: '', mobile: '', email: '', address: '' });

  // Udhaar Payment Modal
  const [collectTarget, setCollectTarget] = useState<Customer | null>(null);
  const [collectAmt, setCollectAmt] = useState<number>(0);
  const [collectMethod, setCollectMethod] = useState('Cash');
  const [collectNotes, setCollectNotes] = useState('');

  // History Modal
  const [historyData, setHistoryData] = useState<{
    customer: Customer;
    sales: Sale[];
    credits: CustomerCredit[];
  } | null>(null);

  useEscapeKey(isModalOpen, () => setIsModalOpen(false));
  useEscapeKey(Boolean(collectTarget), () => setCollectTarget(null));
  useEscapeKey(Boolean(historyData), () => setHistoryData(null));

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.customer_name.toLowerCase().includes(q) ||
      c.mobile.includes(q) ||
      (c.address && c.address.toLowerCase().includes(q))
    );
  });

  const totalUdhaarOutstanding = customers.reduce((sum, c) => sum + Number(c.outstanding_balance || 0), 0);

  const openAdd = () => {
    setEditing(null);
    setForm({ customer_name: '', mobile: '', email: '', address: '' });
    setIsModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      customer_name: c.customer_name,
      mobile: c.mobile,
      email: c.email || '',
      address: c.address || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.updateCustomer(editing.customer_id, form);
        notify('success', `Customer "${form.customer_name}" updated.`);
      } else {
        await api.createCustomer(form);
        notify('success', `Customer "${form.customer_name}" registered.`);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const openHistory = async (c: Customer) => {
    try {
      const res = await api.getCustomerHistory(c.customer_id);
      setHistoryData({ customer: res.customer, sales: res.sales, credits: res.credits });
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleCollectUdhaar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectTarget) return;
    try {
      await api.collectCreditPayment(collectTarget.customer_id, {
        amount: collectAmt,
        payment_method: collectMethod,
        notes: collectNotes,
      });
      setCollectTarget(null);
      await onRefresh();
      notify('success', `Collected ${formatINR(collectAmt)} Udhaar from ${collectTarget.customer_name}.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="customers-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Customers &amp; Udhaar (Credit)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track shopper purchase histories, Udhaar credit given, payments received, and due balances
          </p>
        </div>

        <button type="button" onClick={openAdd} className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer self-start">
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Registered Customers</p>
          <p className="text-2xl font-bold font-mono text-[#0F172A] mt-1">{customers.length}</p>
        </div>
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Total Udhaar Outstanding</p>
          <p className={`text-2xl font-bold font-mono mt-1 ${totalUdhaarOutstanding > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'}`}>
            {formatINR(totalUdhaarOutstanding)}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Customers with Due Balance</p>
          <p className="text-2xl font-bold font-mono text-amber-700 mt-1">
            {customers.filter((c) => c.outstanding_balance > 0).length}
          </p>
        </div>
      </div>

      <div className="ap-card p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, mobile, or address..."
            className="w-full min-h-[42px] pl-10 pr-3 border border-slate-300 rounded-lg text-sm"
          />
        </div>
      </div>

      <div className="ap-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Mobile / Address</th>
                <th className="py-3 px-4">Total Purchases</th>
                <th className="py-3 px-4">Total Paid</th>
                <th className="py-3 px-4">Udhaar Due</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.customer_id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-[#0F172A]">
                    {c.customer_name}
                    <span className="block text-xs text-slate-500 font-normal">
                      {c.order_count || 0} bills
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="font-mono font-semibold text-slate-800">{c.mobile}</p>
                    <p className="text-slate-500">{c.address || '—'}</p>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold">{formatINR(c.total_purchases)}</td>
                  <td className="py-3 px-4 font-mono text-[#15803D] font-semibold">{formatINR(c.total_payments)}</td>
                  <td className="py-3 px-4 font-mono font-bold">
                    <span className={c.outstanding_balance > 0 ? 'text-[#B91C1C]' : 'text-slate-500'}>
                      {formatINR(c.outstanding_balance)}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">{formatDateIN(c.registered_at)}</td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    {c.outstanding_balance > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCollectTarget(c);
                          setCollectAmt(c.outstanding_balance);
                          setCollectNotes('');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        <span>Collect</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openHistory(c)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Ledger</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-2 text-slate-500 hover:text-[#0F172A] rounded-lg cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Customer Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Customer' : 'Register Customer'}
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {editing ? 'Edit Customer' : 'Register Customer'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name *</label>
                <input type="text" required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                <input type="text" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email (Optional)</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="ap-btn-secondary px-4 text-xs cursor-pointer">Cancel</button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Collect Udhaar Modal */}
      {collectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Collect Udhaar Payment"
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Collect Udhaar Payment</h3>
                <p className="text-xs text-slate-500">
                  {collectTarget.customer_name} • Due: {formatINR(collectTarget.outstanding_balance)}
                </p>
              </div>
              <button type="button" onClick={() => setCollectTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCollectUdhaar} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount Received (₹) *</label>
                <input type="number" step="0.01" min="0.01" max={collectTarget.outstanding_balance} required value={collectAmt} onChange={(e) => setCollectAmt(parseFloat(e.target.value) || 0)} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                <select value={collectMethod} onChange={(e) => setCollectMethod(e.target.value)} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <input type="text" value={collectNotes} onChange={(e) => setCollectNotes(e.target.value)} placeholder="UPI Ref / cash receipt" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCollectTarget(null)} className="ap-btn-secondary px-4 text-xs cursor-pointer">Cancel</button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History & Udhaar Ledger Modal */}
      {historyData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Customer history for ${historyData.customer.customer_name}`}
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">{historyData.customer.customer_name}</h3>
                <p className="text-xs text-slate-500">
                  Mobile: {historyData.customer.mobile} • Outstanding Udhaar: {formatINR(historyData.customer.outstanding_balance)}
                </p>
              </div>
              <button type="button" onClick={() => setHistoryData(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase text-slate-500">Udhaar Credit &amp; Payment Ledger</h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {historyData.credits.map((cr) => (
                  <div key={cr.credit_id} className="p-3 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-[#0F172A]">
                        {cr.transaction_type === 'CREDIT_GIVEN' ? 'Credit Given' : 'Payment Received'}
                      </p>
                      <p className="text-slate-500">{formatDateTimeIN(cr.created_at)} • {cr.notes}</p>
                    </div>
                    <div className="text-right font-mono">
                      <p className={`font-bold ${cr.transaction_type === 'CREDIT_GIVEN' ? 'text-[#B91C1C]' : 'text-[#15803D]'}`}>
                        {cr.transaction_type === 'CREDIT_GIVEN' ? '+' : '-'}{formatINR(cr.amount)}
                      </p>
                      <p className="text-slate-500">Bal: {formatINR(cr.balance_after)}</p>
                    </div>
                  </div>
                ))}
                {historyData.credits.length === 0 && (
                  <p className="p-4 text-center text-xs text-slate-500">No credit transactions recorded.</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase text-slate-500">Billing History ({historyData.sales.length})</h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {historyData.sales.map((s) => (
                  <div key={s.sale_id} className="p-3 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-mono font-bold text-[#0F172A]">{s.invoice_no}</p>
                      <p className="text-slate-500">{formatDateTimeIN(s.sale_date)} • {s.payment_method}</p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="font-bold">{formatINR(s.total_amount)}</p>
                      {s.balance_due > 0 && <p className="text-[#B91C1C]">Due: {formatINR(s.balance_due)}</p>}
                    </div>
                  </div>
                ))}
                {historyData.sales.length === 0 && (
                  <p className="p-4 text-center text-xs text-slate-500">No bills recorded for this customer yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
