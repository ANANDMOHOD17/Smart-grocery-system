import React, { useState } from 'react';
import { Truck, Plus, Edit2, Trash2, Phone, Mail, MapPin, Search, X, IndianRupee } from 'lucide-react';
import { Supplier, UserRole } from '../types';
import { formatINR } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface SuppliersViewProps {
  suppliers: Supplier[];
  userRole: UserRole;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  userRole,
  onRefresh,
  notify,
}) => {
  const isAdmin = userRole === 'Admin';
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [paySupplierTarget, setPaySupplierTarget] = useState<Supplier | null>(null);
  useEscapeKey(isModalOpen, () => setIsModalOpen(false));
  useEscapeKey(Boolean(paySupplierTarget), () => setPaySupplierTarget(null));
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payNotes, setPayNotes] = useState('');

  const [form, setForm] = useState({
    supplier_name: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    gstin: '',
    lead_time_days: 2,
    status: 'Active' as 'Active' | 'Inactive',
  });

  const filtered = suppliers.filter((s) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      s.supplier_name.toLowerCase().includes(q) ||
      (s.contact_person && s.contact_person.toLowerCase().includes(q)) ||
      (s.city && s.city.toLowerCase().includes(q))
    );
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      supplier_name: '',
      contact_person: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      gstin: '',
      lead_time_days: 2,
      status: 'Active',
    });
    setIsModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditing(s);
    setForm({
      supplier_name: s.supplier_name,
      contact_person: s.contact_person || '',
      phone: s.phone,
      email: s.email || '',
      address: s.address || '',
      city: s.city || '',
      gstin: s.gstin || '',
      lead_time_days: s.lead_time_days,
      status: s.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.updateSupplier(editing.supplier_id, form);
        notify('success', `Supplier "${form.supplier_name}" updated.`);
      } else {
        await api.createSupplier(form);
        notify('success', `Supplier "${form.supplier_name}" added.`);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleDelete = async (s: Supplier) => {
    if (!confirm(`Delete supplier "${s.supplier_name}"?`)) return;
    try {
      await api.deleteSupplier(s.supplier_id);
      await onRefresh();
      notify('info', `Deleted "${s.supplier_name}".`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handlePayBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySupplierTarget) return;
    try {
      await api.paySupplier(paySupplierTarget.supplier_id, {
        amount: payAmount,
        payment_method: payMethod,
        notes: payNotes,
      });
      setPaySupplierTarget(null);
      await onRefresh();
      notify('success', `Payment of ${formatINR(payAmount)} recorded for ${paySupplierTarget.supplier_name}.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="suppliers-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Suppliers &amp; Wholesalers
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage distributor contacts, GSTIN, purchase history, and outstanding balances
          </p>
        </div>

        {isAdmin && (
          <button type="button" onClick={openAdd} className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer self-start">
            <Plus className="w-4 h-4" />
            <span>Add Supplier</span>
          </button>
        )}
      </div>

      <div className="ap-card p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers by name, contact, or city..."
            className="w-full min-h-[42px] pl-10 pr-3 border border-slate-300 rounded-lg text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((s) => (
          <div key={s.supplier_id} className="ap-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">{s.supplier_name}</h3>
                  <p className="text-xs text-slate-500">
                    Contact: <strong className="text-slate-800">{s.contact_person || '—'}</strong>
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    s.status === 'Active' ? 'bg-emerald-100 text-[#15803D]' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {s.status}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400" /> {s.phone}</p>
                {s.email && <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-slate-400" /> {s.email}</p>}
                <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {s.address}{s.city ? `, ${s.city}` : ''}</p>
                {s.gstin && <p className="font-mono text-slate-700">GSTIN: {s.gstin}</p>}
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <p className="text-slate-500">Outstanding Payable</p>
                  <p className={`font-mono font-bold text-sm ${s.outstanding_balance > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'}`}>
                    {formatINR(s.outstanding_balance)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-slate-500">Total Purchased</p>
                  <p className="font-mono font-bold text-[#0F172A]">{formatINR(s.total_purchases_amount || 0)}</p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              {isAdmin && s.outstanding_balance > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setPaySupplierTarget(s);
                    setPayAmount(s.outstanding_balance);
                    setPayNotes('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <IndianRupee className="w-3.5 h-3.5" />
                  <span>Pay Balance</span>
                </button>
              ) : (
                <span className="text-xs text-slate-500">Lead time: {s.lead_time_days}d</span>
              )}

              {isAdmin && (
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => openEdit(s)} className="p-2 text-slate-500 hover:text-[#15803D] rounded-lg cursor-pointer">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(s)} className="p-2 text-slate-500 hover:text-[#B91C1C] rounded-lg cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full ap-card py-12 text-center space-y-1.5">
            <Truck className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-[#0F172A]">No suppliers found</p>
          </div>
        )}
      </div>

      {/* Add/Edit Supplier Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Supplier' : 'Add Supplier'}
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {editing ? 'Edit Supplier' : 'Add Supplier'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Supplier Name *</label>
                <input type="text" required value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person</label>
                  <input type="text" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input type="text" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
                  <input type="text" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono uppercase" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                  <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lead Time (Days)</label>
                  <input type="number" min="1" value={form.lead_time_days} onChange={(e) => setForm({ ...form, lead_time_days: parseInt(e.target.value) || 1 })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="ap-btn-secondary px-4 text-xs cursor-pointer">Cancel</button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">Save Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Supplier Balance Modal */}
      {paySupplierTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pay Supplier Balance"
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Pay Supplier Balance</h3>
                <p className="text-xs text-slate-500">
                  {paySupplierTarget.supplier_name} • Due: {formatINR(paySupplierTarget.outstanding_balance)}
                </p>
              </div>
              <button type="button" onClick={() => setPaySupplierTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePayBalance} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹) *</label>
                <input type="number" step="0.01" min="0.01" max={paySupplierTarget.outstanding_balance} required value={payAmount} onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white">
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <input type="text" value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="Reference / remarks" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPaySupplierTarget(null)} className="ap-btn-secondary px-4 text-xs cursor-pointer">Cancel</button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
