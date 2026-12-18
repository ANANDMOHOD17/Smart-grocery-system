import React, { useEffect, useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import {
  ActiveTab,
  Category,
  Customer,
  DashboardData,
  Expense,
  Product,
  Purchase,
  Sale,
  StoreNotification,
  StoreSettings,
  Supplier,
  User,
} from './types';
import { api, getAuthToken, setAuthToken } from './services/api';
import { LoginView } from './components/LoginView';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { BillingView } from './components/BillingView';
import { ProductsView } from './components/ProductsView';
import { CategoriesView } from './components/CategoriesView';
import { InventoryView } from './components/InventoryView';
import { ExpiryView } from './components/ExpiryView';
import { PurchasesView } from './components/PurchasesView';
import { SuppliersView } from './components/SuppliersView';
import { CustomersView } from './components/CustomersView';
import { ExpensesView } from './components/ExpensesView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ToastContainer, ToastMessage } from './components/Toast';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Store state loaded from backend SQL database
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loadAllStoreData = useCallback(async () => {
    if (!user) return;
    setDashboardLoading(true);
    try {
      const admin = user.role === 'Admin';
      const [
        settingsRes,
        dashRes,
        prodRes,
        catRes,
        custRes,
        saleRes,
        notifRes,
        supRes,
        purRes,
        expRes,
      ] = await Promise.all([
        api.getSettings(),
        api.getDashboard(),
        api.getProducts(),
        api.getCategories(),
        api.getCustomers(),
        api.getSales(),
        api.getNotifications(),
        admin ? api.getSuppliers() : Promise.resolve([] as Supplier[]),
        admin ? api.getPurchases() : Promise.resolve([] as Purchase[]),
        admin ? api.getExpenses() : Promise.resolve([] as Expense[]),
      ]);
      setSettings(settingsRes);
      setDashboard(dashRes);
      setProducts(prodRes);
      setCategories(catRes);
      setSuppliers(supRes);
      setCustomers(custRes);
      setPurchases(purRes);
      setSales(saleRes);
      setExpenses(expRes);
      setNotifications(notifRes);
    } catch (err: any) {
      if (err.status === 401) {
        setAuthToken(null);
        setUser(null);
      } else {
        notify('error', err.message || 'Failed to sync with Aditya Provisions backend.');
      }
    } finally {
      setDashboardLoading(false);
    }
  }, [notify, user]);

  useEffect(() => {
    const init = async () => {
      const token = getAuthToken();
      if (!token) {
        setBootstrapping(false);
        return;
      }
      try {
        const res = await api.getMe();
        setUser(res.user);
      } catch {
        setAuthToken(null);
      } finally {
        setBootstrapping(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (user) {
      loadAllStoreData();
    }
  }, [user, loadAllStoreData]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setActiveTab('dashboard');
  };

  const handleMarkNotificationRead = async (id: number) => {
    await api.markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-[#0F172A] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        <p className="text-sm font-semibold">Loading Aditya Provisions – Store Management...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView
          onLoginSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            setActiveTab('dashboard');
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const isAdmin = user.role === 'Admin';

  return (
    <>
      <Layout
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        settings={settings}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllRead}
        onLogout={handleLogout}
        notify={notify}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            data={dashboard}
            loading={dashboardLoading}
            userRole={user.role}
            userFullName={user.full_name}
            onRefresh={loadAllStoreData}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'billing' && (
          <BillingView
            products={products}
            categories={categories}
            customers={customers}
            sales={sales}
            settings={settings}
            userRole={user.role}
            onSaleCompleted={loadAllStoreData}
            onCustomerCreated={loadAllStoreData}
            notify={notify}
          />
        )}

        {activeTab === 'products' && (
          <ProductsView
            products={products}
            categories={categories}
            suppliers={suppliers}
            userRole={user.role}
            onRefresh={loadAllStoreData}
            notify={notify}
          />
        )}

        {activeTab === 'categories' && isAdmin && (
          <CategoriesView
            categories={categories}
            userRole={user.role}
            onRefresh={loadAllStoreData}
            notify={notify}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryView userRole={user.role} onRefreshGlobal={loadAllStoreData} notify={notify} />
        )}

        {activeTab === 'expiry' && (
          <ExpiryView userRole={user.role} onRefreshGlobal={loadAllStoreData} notify={notify} />
        )}

        {activeTab === 'purchases' && isAdmin && (
          <PurchasesView
            purchases={purchases}
            suppliers={suppliers}
            products={products}
            userRole={user.role}
            onRefresh={loadAllStoreData}
            notify={notify}
          />
        )}

        {activeTab === 'suppliers' && isAdmin && (
          <SuppliersView
            suppliers={suppliers}
            userRole={user.role}
            onRefresh={loadAllStoreData}
            notify={notify}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersView
            customers={customers}
            onRefresh={loadAllStoreData}
            notify={notify}
          />
        )}

        {activeTab === 'expenses' && isAdmin && (
          <ExpensesView
            expenses={expenses}
            onRefresh={loadAllStoreData}
            notify={notify}
          />
        )}

        {activeTab === 'reports' && isAdmin && <ReportsView notify={notify} />}

        {activeTab === 'settings' && isAdmin && (
          <SettingsView
            settings={settings}
            onRefresh={loadAllStoreData}
            notify={notify}
          />
        )}
      </Layout>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </>
  );
}
