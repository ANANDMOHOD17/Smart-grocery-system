import React, { useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  Package,
  Layers,
  Warehouse,
  Clock,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  BarChart3,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  Store,
  CheckCheck,
  AlertTriangle,
  Info,
  KeyRound,
  ChevronDown,
  User as UserIcon,
} from 'lucide-react';
import { ActiveTab, StoreNotification, StoreSettings, User } from '../types';
import { formatDateIN, formatTimeIN } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface LayoutProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  user: User;
  settings: StoreSettings | null;
  notifications: StoreNotification[];
  onMarkNotificationRead: (id: number) => void;
  onMarkAllRead: () => void;
  onLogout: () => void;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  setActiveTab,
  user,
  settings,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
  onLogout,
  notify,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  useEscapeKey(showProfileModal, () => setShowProfileModal(false));
  useEscapeKey(mobileMenuOpen, () => setMobileMenuOpen(false));

  const isAdmin = user.role === 'Admin';
  const roleLabel = isAdmin ? 'Administrator' : 'Staff';
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'billing', label: 'Billing & POS', icon: Receipt },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: Layers, adminOnly: true },
    { id: 'inventory', label: 'Inventory', icon: Warehouse },
    { id: 'expiry', label: 'Expiry Alerts', icon: Clock },
    { id: 'purchases', label: 'Purchases', icon: ShoppingCart, adminOnly: true },
    { id: 'suppliers', label: 'Suppliers', icon: Truck, adminOnly: true },
    { id: 'customers', label: 'Customers & Udhaar', icon: Users },
    { id: 'expenses', label: 'Expenses', icon: Wallet, adminOnly: true },
    { id: 'reports', label: 'Reports', icon: BarChart3, adminOnly: true },
    { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true },
  ];

  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin);
  const now = new Date();

  const handleNav = (id: ActiveTab) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notify('error', 'New password and confirmation do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowProfileModal(false);
      notify('success', 'Password changed successfully.');
    } catch (err: any) {
      notify('error', err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  const storeTitle = settings?.store_name || 'ADITYA PROVISIONS';

  return (
    <div className="min-h-screen flex bg-[#F3F5F7] text-[#0F172A]">
      {/* Desktop Dark Navy Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#0F172A] text-slate-200 flex-shrink-0 sticky top-0 h-screen border-r border-slate-800">
        {/* Brand */}
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          {settings?.store_logo ? (
            <img
              src={settings.store_logo}
              alt={storeTitle}
              className="w-10 h-10 rounded-lg object-cover bg-white flex-shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[#15803D] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <Store className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-white truncate">{storeTitle}</p>
            <p className="text-[11px] text-amber-400 font-medium truncate">
              Grocery &amp; Provision Store
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Store navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#15803D] text-white font-semibold shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* Operator Footer */}
        <div className="p-3.5 border-t border-slate-800 space-y-2.5 bg-[#0B1120]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 font-bold text-sm flex items-center justify-center flex-shrink-0">
              {user.full_name?.[0] || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.full_name}</p>
              <p className="text-[11px] text-emerald-400 font-medium">{roleLabel}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="min-h-[38px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Profile</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[38px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0F172A] truncate lg:hidden">{storeTitle}</p>
              <p className="hidden lg:block text-sm font-semibold text-[#0F172A]">
                {settings?.application_name || 'Aditya Provisions – Store Management'}
              </p>
              <p className="text-xs text-slate-500 hidden sm:block">
                IST: {formatDateIN(now)} • {formatTimeIN(now)} • Currency: INR (₹)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick POS CTA */}
            <button
              type="button"
              onClick={() => handleNav('billing')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>New Bill</span>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileMenuOpen(false);
                }}
                aria-label={`Store notifications (${unreadCount} unread)`}
                className="relative min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#B91C1C] text-white text-[11px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">Store Notifications</p>
                      <p className="text-xs text-slate-500">{unreadCount} unread alerts</p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <button
                        key={n.notification_id}
                        type="button"
                        onClick={() => {
                          onMarkNotificationRead(n.notification_id);
                          if (n.type === 'EXPIRY') handleNav('expiry');
                          else if (n.type === 'LOW_STOCK' || n.type === 'OUT_OF_STOCK') handleNav('inventory');
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left p-3.5 hover:bg-slate-50 flex items-start gap-2.5 cursor-pointer ${
                          n.is_read ? 'opacity-65' : 'bg-amber-50/30'
                        }`}
                      >
                        {n.severity === 'critical' ? (
                          <AlertTriangle className="w-4 h-4 text-[#B91C1C] mt-0.5 flex-shrink-0" />
                        ) : n.severity === 'warning' ? (
                          <Clock className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                        ) : (
                          <Info className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#0F172A]">{n.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                        </div>
                      </button>
                    ))}

                    {notifications.length === 0 && (
                      <div className="py-8 text-center text-sm text-slate-500">
                        All clear! No active alerts.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Logout Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(!profileMenuOpen);
                  setNotifOpen(false);
                }}
                className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-[#0F172A] text-amber-400 text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {user.full_name?.[0] || 'A'}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-bold text-[#0F172A] leading-tight">{user.full_name}</p>
                  <p className="text-[11px] text-[#15803D] font-semibold leading-tight">{roleLabel}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-bold text-[#0F172A]">{user.full_name}</p>
                    <p className="text-xs text-[#15803D] font-semibold">{roleLabel}</p>
                    <p className="text-[11px] text-slate-500">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setShowProfileModal(true);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[#15803D]" />
                    <span>Profile &amp; Change Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#B91C1C] hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0F172A] text-white border-b border-slate-800 p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg flex items-center gap-2 text-xs font-semibold cursor-pointer ${
                      active ? 'bg-[#15803D] text-white' : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300 truncate">
                {user.full_name} ({roleLabel})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowProfileModal(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-white cursor-pointer"
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1480px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Profile & Change Password Modal */}
      {showProfileModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Operator Profile"
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Operator Profile</h3>
                <p className="text-xs text-slate-500">
                  {user.full_name} • {roleLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p><span className="text-slate-500">Full Name:</span> <strong>{user.full_name}</strong></p>
              <p><span className="text-slate-500">Username:</span> <strong className="font-mono">{user.username}</strong></p>
              <p><span className="text-slate-500">Role:</span> <strong className="text-[#15803D]">{roleLabel}</strong></p>
              <p><span className="text-slate-500">Status:</span> <strong>{user.status}</strong></p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3 text-sm">
              <p className="text-xs font-bold uppercase text-slate-600">Change Password</p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password *</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (6+ chars) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="ap-btn-secondary px-4 text-xs cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="ap-btn-primary px-5 text-xs cursor-pointer"
                >
                  {savingPwd ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
