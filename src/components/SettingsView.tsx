import React, { useEffect, useState } from 'react';
import {
  Store,
  Save,
  Download,
  Trash2,
  RotateCcw,
  Users,
  UserPlus,
  Shield,
  Sliders,
} from 'lucide-react';
import { PaymentMethod, StoreSettings, User } from '../types';
import { api } from '../services/api';

interface SettingsViewProps {
  settings: StoreSettings | null;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const ALL_PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'UPI',
  'Card',
  'Bank Transfer',
  'Credit / Udhaar',
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onRefresh,
  notify,
}) => {
  const [form, setForm] = useState<Partial<StoreSettings>>({
    store_name: 'ADITYA PROVISIONS',
    application_name: 'Aditya Provisions – Store Management',
    store_logo: '',
    address: '',
    phone: '',
    email: '',
    gstin: '',
    opening_time: '08:00 AM',
    closing_time: '10:00 PM',
    invoice_prefix: 'AP',
    invoice_footer: 'Thank you for shopping at Aditya Provisions! Visit again.',
    gst_enabled: true,
    default_gst_rate: 5,
    enabled_payment_methods: ALL_PAYMENT_METHODS,
    low_stock_threshold: 10,
    expiry_alert_days: 30,
  });

  const [users, setUsers] = useState<User[]>([]);
  const [demoStatus, setDemoStatus] = useState<{
    demo_initialized: boolean;
    counts: Record<string, { demo: number; genuine: number }>;
  } | null>(null);
  const [showDemoStatus, setShowDemoStatus] = useState(true);
  const [newUser, setNewUser] = useState({
    username: '',
    full_name: '',
    email: '',
    password: '',
    role: 'Staff' as 'Admin' | 'Staff',
    phone: '',
  });

  const loadAdminExtras = async () => {
    try {
      const [uRes, dRes] = await Promise.all([api.getUsers(), api.getDemoStatus()]);
      setUsers(uRes);
      setDemoStatus(dRes);
    } catch {}
  };

  useEffect(() => {
    if (settings) setForm(settings);
    loadAdminExtras();
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSettings(form);
      await onRefresh();
      notify('success', 'Store settings saved.');
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const toggleMethod = (m: PaymentMethod) => {
    const current = form.enabled_payment_methods || [];
    const next = current.includes(m) ? current.filter((x) => x !== m) : [...current, m];
    if (next.length === 0) return;
    setForm({ ...form, enabled_payment_methods: next });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createUser(newUser);
      setNewUser({ username: '', full_name: '', email: '', password: '', role: 'Staff', phone: '' });
      const updated = await api.getUsers();
      setUsers(updated);
      notify('success', 'Store user account created.');
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleToggleUserStatus = async (u: User) => {
    try {
      const nextStatus = u.status === 'Active' ? 'Inactive' : 'Active';
      await api.updateUser(u.user_id, { status: nextStatus });
      setUsers(await api.getUsers());
      notify('info', `User "${u.username}" marked ${nextStatus}.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleBackup = async () => {
    try {
      const backup = await api.exportBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Aditya_Provisions_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('success', 'Database backup downloaded.');
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleLoadDemo = async () => {
    try {
      const res = await api.loadDemoData();
      setDemoStatus(res.status);
      await onRefresh();
      notify('success', res.message);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleResetDemo = async () => {
    if (!confirm('Reset Demo Data? All demo items and demo transactions will be restored, while genuine store records remain untouched.')) {
      return;
    }
    try {
      const res = await api.resetDemoData();
      setDemoStatus(res.status);
      await onRefresh();
      notify('success', res.message);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleClearDemoTx = async () => {
    if (!confirm('Clear Demo Transactions? Genuine store transactions and catalog items will be preserved.')) {
      return;
    }
    try {
      const res = await api.clearDemoTransactions();
      setDemoStatus(res.status);
      await onRefresh();
      notify('info', res.message);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleClearData = async () => {
    if (!confirm('Clear all products, suppliers, customers, bills, purchases, and expenses to test an empty store database?')) {
      return;
    }
    try {
      await api.clearStoreData();
      await loadAdminExtras();
      await onRefresh();
      notify('info', 'Store data cleared. Empty database state active.');
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="settings-view" className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
          Store Settings &amp; Administration
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Configure Aditya Provisions details, GST &amp; invoice rules, regional settings, users, and backups
        </p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Store Info */}
        <section className="ap-card p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Store className="w-5 h-5 text-[#15803D]" />
            <span>Store Information (Printed on Invoices)</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Store Name</label>
              <input type="text" value={form.store_name || ''} onChange={(e) => setForm({ ...form, store_name: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
              <input type="text" value={form.gstin || ''} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} placeholder="Enter shop GSTIN if registered" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono uppercase" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Contact Number</label>
              <input type="text" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Shop mobile / landline" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
              <input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Shop contact email" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Store Address</label>
              <input type="text" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Full shop address for invoices" className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Store Logo URL (Optional)</label>
              <input type="url" value={form.store_logo || ''} onChange={(e) => setForm({ ...form, store_logo: e.target.value })} placeholder="https://..." className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Opening Time</label>
                <input type="text" value={form.opening_time || ''} onChange={(e) => setForm({ ...form, opening_time: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Closing Time</label>
                <input type="text" value={form.closing_time || ''} onChange={(e) => setForm({ ...form, closing_time: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
              </div>
            </div>
          </div>
        </section>

        {/* Regional + Tax + Alerts */}
        <section className="ap-card p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Sliders className="w-5 h-5 text-amber-600" />
            <span>Regional, GST, Invoice &amp; Alert Configuration</span>
          </h2>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div><span className="text-slate-500 block">Country</span><strong>India</strong></div>
            <div><span className="text-slate-500 block">Currency</span><strong>INR (₹)</strong></div>
            <div><span className="text-slate-500 block">Timezone</span><strong>Asia/Kolkata</strong></div>
            <div><span className="text-slate-500 block">Date / Time</span><strong>DD-MM-YYYY • 12-hour</strong></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Prefix</label>
              <input type="text" value={form.invoice_prefix || ''} onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value.toUpperCase() })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono uppercase" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Default GST Rate (%)</label>
              <input type="number" step="0.1" value={form.default_gst_rate ?? 5} onChange={(e) => setForm({ ...form, default_gst_rate: parseFloat(e.target.value) || 0 })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={Boolean(form.gst_enabled)} onChange={(e) => setForm({ ...form, gst_enabled: e.target.checked })} />
                <span>Enable GST on Billing</span>
              </label>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Thank-You Footer</label>
              <input type="text" value={form.invoice_footer || ''} onChange={(e) => setForm({ ...form, invoice_footer: e.target.value })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Low Stock Default</label>
                <input type="number" min="1" value={form.low_stock_threshold ?? 10} onChange={(e) => setForm({ ...form, low_stock_threshold: parseInt(e.target.value) || 10 })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Expiry Alert (Days)</label>
                <input type="number" min="1" value={form.expiry_alert_days ?? 30} onChange={(e) => setForm({ ...form, expiry_alert_days: parseInt(e.target.value) || 30 })} className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono" />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <p className="text-xs font-bold text-slate-700 mb-2">Enabled Payment Methods</p>
            <div className="flex flex-wrap gap-2">
              {ALL_PAYMENT_METHODS.map((m) => {
                const active = (form.enabled_payment_methods || []).includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMethod(m)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      active ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <button type="submit" className="ap-btn-primary px-6 text-sm inline-flex items-center gap-2 cursor-pointer">
          <Save className="w-4 h-4" />
          <span>Save Settings</span>
        </button>
      </form>

      {/* User Management */}
      <section className="ap-card p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
          <Users className="w-5 h-5 text-[#15803D]" />
          <span>User &amp; Staff Management</span>
        </h2>

        <form onSubmit={handleCreateUser} className="p-4 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end text-xs">
          <div>
            <label className="block font-bold mb-1">Full Name *</label>
            <input type="text" required value={newUser.full_name} onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })} className="w-full min-h-[38px] px-2.5 bg-white border border-slate-300 rounded" />
          </div>
          <div>
            <label className="block font-bold mb-1">Username *</label>
            <input type="text" required value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} className="w-full min-h-[38px] px-2.5 bg-white border border-slate-300 rounded" />
          </div>
          <div>
            <label className="block font-bold mb-1">Email *</label>
            <input type="email" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="w-full min-h-[38px] px-2.5 bg-white border border-slate-300 rounded" />
          </div>
          <div>
            <label className="block font-bold mb-1">Password (6+ chars) *</label>
            <input type="password" required minLength={6} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="w-full min-h-[38px] px-2.5 bg-white border border-slate-300 rounded" />
          </div>
          <div>
            <label className="block font-bold mb-1">Role</label>
            <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value as any })} className="w-full min-h-[38px] px-2.5 bg-white border border-slate-300 rounded">
              <option value="Staff">Staff</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
          <button type="submit" className="ap-btn-primary px-3 text-xs inline-flex items-center justify-center gap-1 cursor-pointer">
            <UserPlus className="w-3.5 h-3.5" /> Add User
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
              <tr>
                <th className="py-2.5 px-3">Name</th>
                <th className="py-2.5 px-3">Username</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td className="py-2.5 px-3 font-semibold">{u.full_name}</td>
                  <td className="py-2.5 px-3 font-mono text-xs">{u.username}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">{u.email}</td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-xs font-bold">
                      <Shield className="w-3 h-3" /> {u.role}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${u.status === 'Active' ? 'bg-emerald-100 text-[#15803D]' : 'bg-slate-200 text-slate-600'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button type="button" onClick={() => handleToggleUserStatus(u)} className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer">
                      {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Demo Data Management */}
      <section className="ap-card p-5 sm:p-6 space-y-4 border-l-4 border-l-amber-500">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">Demo Data Management</h2>
            <p className="text-sm text-slate-600">
              Manage seeded Aditya Provisions demo records separately from genuine store records (genuine records are never deleted).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowDemoStatus(!showDemoStatus);
              loadAdminExtras();
            }}
            className="ap-btn-secondary px-3.5 text-xs cursor-pointer"
          >
            {showDemoStatus ? 'Refresh Demo Data Status' : 'View Demo Data Status'}
          </button>
        </div>

        {showDemoStatus && demoStatus && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.entries(demoStatus.counts).map(([key, val]) => (
              <div key={key} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <p className="font-bold uppercase text-slate-500">{key}</p>
                <p className="mt-1 font-mono">
                  Demo: <strong className="text-amber-700">{val.demo}</strong>
                </p>
                <p className="font-mono">
                  Genuine: <strong className="text-[#15803D]">{val.genuine}</strong>
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleLoadDemo} className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <RotateCcw className="w-4 h-4" /> Load Demo Data
          </button>
          <button type="button" onClick={handleResetDemo} className="ap-btn-secondary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <RotateCcw className="w-4 h-4 text-amber-600" /> Reset Demo Data
          </button>
          <button type="button" onClick={handleClearDemoTx} className="ap-btn-secondary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <Trash2 className="w-4 h-4 text-[#B91C1C]" /> Clear Demo Transactions
          </button>
        </div>
      </section>

      {/* Backup & Data Management */}
      <section className="ap-card p-5 sm:p-6 space-y-3 border-l-4 border-l-[#0F172A]">
        <h2 className="text-lg font-bold text-[#0F172A]">Backup &amp; Database Tools</h2>
        <p className="text-sm text-slate-600">
          Download a full JSON backup or clear all data to test an empty store state.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button type="button" onClick={handleBackup} className="ap-btn-secondary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" /> Export JSON Backup
          </button>
          <button type="button" onClick={handleClearData} className="px-4 min-h-[44px] rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Trash2 className="w-4 h-4" /> Clear All Data (Empty DB)
          </button>
        </div>
      </section>
    </div>
  );
};
