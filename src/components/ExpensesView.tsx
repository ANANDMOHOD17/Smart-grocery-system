import React, { useState } from 'react';
import { Wallet, Plus, Edit2, Trash2, X } from 'lucide-react';
import { Expense } from '../types';
import { formatDateIN, formatINR, getTodayIST } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface ExpensesViewProps {
  expenses: Expense[];
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const EXPENSE_CATEGORIES = [
  'Electricity Bill',
  'Shop Rent',
  'Transportation',
  'Packaging',
  'Employee Salary',
  'Maintenance',
  'Other Expenses',
];

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  onRefresh,
  notify,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  useEscapeKey(isModalOpen, () => setIsModalOpen(false));
  const [editing, setEditing] = useState<Expense | null>(null);
  const [form, setForm] = useState({
    category: EXPENSE_CATEGORIES[0],
    amount: 0,
    expense_date: getTodayIST(),
    payment_method: 'Cash' as Expense['payment_method'],
    description: '',
  });

  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const thisMonthPrefix = getTodayIST().slice(0, 7);
  const monthlyTotal = expenses
    .filter((e) => e.expense_date.startsWith(thisMonthPrefix))
    .reduce((s, e) => s + Number(e.amount), 0);

  const openAdd = () => {
    setEditing(null);
    setForm({
      category: EXPENSE_CATEGORIES[0],
      amount: 0,
      expense_date: getTodayIST(),
      payment_method: 'Cash',
      description: '',
    });
    setIsModalOpen(true);
  };

  const openEdit = (ex: Expense) => {
    setEditing(ex);
    setForm({
      category: ex.category,
      amount: ex.amount,
      expense_date: ex.expense_date,
      payment_method: ex.payment_method,
      description: ex.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.updateExpense(editing.expense_id, form);
        notify('success', 'Expense updated.');
      } else {
        await api.createExpense(form);
        notify('success', 'Expense recorded.');
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleDelete = async (ex: Expense) => {
    if (!confirm(`Delete expense "${ex.category}" (${formatINR(ex.amount)})?`)) return;
    try {
      await api.deleteExpense(ex.expense_id);
      await onRefresh();
      notify('info', 'Expense deleted.');
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="expenses-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Store Expenses
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track daily operating expenses included automatically in Aditya Provisions Net Profit
          </p>
        </div>

        <button type="button" onClick={openAdd} className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer self-start">
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">This Month Expenses</p>
          <p className="text-2xl font-bold font-mono text-[#B91C1C] mt-1">{formatINR(monthlyTotal)}</p>
        </div>
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">All-Time Recorded</p>
          <p className="text-2xl font-bold font-mono text-[#0F172A] mt-1">{formatINR(totalExpenses)}</p>
        </div>
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Entries Count</p>
          <p className="text-2xl font-bold font-mono text-[#0F172A] mt-1">{expenses.length}</p>
        </div>
      </div>

      <div className="ap-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Amount (₹)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map((ex) => (
                <tr key={ex.expense_id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono text-xs text-slate-600">{formatDateIN(ex.expense_date)}</td>
                  <td className="py-3 px-4 font-semibold text-[#0F172A]">{ex.category}</td>
                  <td className="py-3 px-4 text-slate-600">{ex.description || '—'}</td>
                  <td className="py-3 px-4">{ex.payment_method}</td>
                  <td className="py-3 px-4 font-mono font-bold text-[#B91C1C]">{formatINR(ex.amount)}</td>
                  <td className="py-3 px-4 text-right space-x-1">
                    <button type="button" onClick={() => openEdit(ex)} className="p-2 text-slate-500 hover:text-[#15803D] cursor-pointer"><Edit2 className="w-4 h-4" /></button>
                    <button type="button" onClick={() => handleDelete(ex)} className="p-2 text-slate-500 hover:text-[#B91C1C] cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
              {expenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <Wallet className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    No store expenses recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Expense' : 'Add Store Expense'}
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#0F172A]">{editing ? 'Edit Expense' : 'Add Store Expense'}</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white">
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹) *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date *</label>
                  <input type="date" required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value as any })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional bill/receipt note" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="ap-btn-secondary px-4 text-xs cursor-pointer">Cancel</button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">Save Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
