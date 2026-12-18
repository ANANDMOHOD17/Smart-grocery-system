import {
  Category,
  Customer,
  CustomerCredit,
  DashboardData,
  Expense,
  InventoryMovement,
  PaymentMethod,
  Product,
  Purchase,
  Sale,
  StockBatch,
  StoreNotification,
  StoreSettings,
  Supplier,
  User,
} from '../types';
import { standaloneApi } from './standaloneApi';

const TOKEN_KEY = 'aditya_provisions_auth_token';
const API_BASE = ((import.meta as any).env?.VITE_API_URL || '').replace(/\/$/, '');

let backendOnlineCache: boolean | null = null;
let backendProbePromise: Promise<boolean> | null = null;

export function getAuthToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null, rememberMe = false): void {
  if (token) {
    if (rememberMe) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }
}

function isStandaloneToken(token: string | null): boolean {
  if (!token) return false;
  try {
    const parsed = JSON.parse(atob(token));
    return parsed?.standalone === true;
  } catch {
    return false;
  }
}

async function probeBackend(force = false): Promise<boolean> {
  if (!force && backendOnlineCache !== null) return backendOnlineCache;
  if (!force && backendProbePromise) return backendProbePromise;

  backendProbePromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(`${API_BASE}/api/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        backendOnlineCache = false;
        return false;
      }
      const json = await res.json();
      const ok = json?.status === 'online' && json?.store === 'ADITYA PROVISIONS';
      backendOnlineCache = ok;
      return ok;
    } catch {
      backendOnlineCache = false;
      return false;
    } finally {
      clearTimeout(timer);
      backendProbePromise = null;
    }
  })();

  return backendProbePromise;
}

async function shouldUseStandalone(): Promise<boolean> {
  if (isStandaloneToken(getAuthToken())) return true;
  const online = await probeBackend();
  return !online;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const errMsg = json?.error || json?.message || `Request failed (${res.status})`;
    const err: any = new Error(errMsg);
    err.status = res.status;
    throw err;
  }
  return json as T;
}

export const api = {
  // Public
  getHealth: async () => {
    const online = await probeBackend(true);
    if (!online) return standaloneApi.getHealth();
    return request<{ status: string; store: string; engine: string; ist_date: string }>('/api/health');
  },
  getPublicStore: async () => {
    if (await shouldUseStandalone()) {
      const settings = await standaloneApi.getSettings();
      return {
        store_name: settings.store_name || 'ADITYA PROVISIONS',
        application_name: settings.application_name || 'Aditya Provisions – Store Management',
        store_type: settings.store_type || 'Grocery & Provision Store',
        store_logo: settings.store_logo || '',
      };
    }
    return request<{ store_name: string; application_name: string; store_type: string; store_logo?: string }>('/api/public/store');
  },

  // Auth & Users
  login: async (username: string, password: string, rememberMe = false) => {
    const online = await probeBackend();
    if (!online) return standaloneApi.login(username, password);
    return request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, rememberMe }),
    });
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    if (await shouldUseStandalone()) return standaloneApi.changePassword(currentPassword, newPassword);
    return request<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
  getMe: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getMe(getAuthToken() || '');
    return request<{ user: User }>('/api/auth/me');
  },
  getUsers: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getUsers();
    return request<User[]>('/api/users');
  },
  createUser: async (data: { username: string; email: string; password: string; full_name: string; role: 'Admin' | 'Staff'; phone?: string }) => {
    if (await shouldUseStandalone()) return standaloneApi.createUser(data);
    return request<User>('/api/users', { method: 'POST', body: JSON.stringify(data) });
  },
  updateUser: async (id: number, data: Partial<User> & { password?: string }) => {
    if (await shouldUseStandalone()) return standaloneApi.updateUser(id, data);
    return request<User>(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  // Settings & Admin Data Maintenance
  getSettings: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getSettings();
    return request<StoreSettings>('/api/settings');
  },
  updateSettings: async (data: Partial<StoreSettings>) => {
    if (await shouldUseStandalone()) return standaloneApi.updateSettings(data);
    return request<StoreSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(data) });
  },
  exportBackup: async () => {
    if (await shouldUseStandalone()) return standaloneApi.exportBackup();
    return request<any>('/api/admin/backup');
  },
  clearStoreData: async () => {
    if (await shouldUseStandalone()) return standaloneApi.clearStoreData();
    return request<{ message: string }>('/api/admin/clear-data', { method: 'POST' });
  },
  reseedStoreData: async () => {
    if (await shouldUseStandalone()) {
      const res = await standaloneApi.resetDemoData();
      return { message: res.message };
    }
    return request<{ message: string }>('/api/admin/reseed', { method: 'POST' });
  },

  // Demo Data Management
  getDemoStatus: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getDemoStatus();
    return request<{
      demo_initialized: boolean;
      counts: Record<string, { demo: number; genuine: number }>;
    }>('/api/demo/status');
  },
  loadDemoData: async () => {
    if (await shouldUseStandalone()) return standaloneApi.loadDemoData();
    return request<{ message: string; status: any }>('/api/demo/load', { method: 'POST' });
  },
  resetDemoData: async () => {
    if (await shouldUseStandalone()) return standaloneApi.resetDemoData();
    return request<{ message: string; status: any }>('/api/demo/reset', { method: 'POST' });
  },
  clearDemoTransactions: async () => {
    if (await shouldUseStandalone()) return standaloneApi.clearDemoTransactions();
    return request<{ message: string; status: any }>('/api/demo/clear-transactions', { method: 'POST' });
  },

  // Dashboard
  getDashboard: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getDashboard();
    return request<DashboardData>('/api/dashboard');
  },

  // Categories
  getCategories: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getCategories();
    return request<Category[]>('/api/categories');
  },
  createCategory: async (data: Partial<Category>) => {
    if (await shouldUseStandalone()) return standaloneApi.createCategory(data);
    return request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(data) });
  },
  updateCategory: async (id: number, data: Partial<Category>) => {
    if (await shouldUseStandalone()) return standaloneApi.updateCategory(id, data);
    return request<Category>(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteCategory: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.deleteCategory(id);
    return request<{ deleted: boolean }>(`/api/categories/${id}`, { method: 'DELETE' });
  },

  // Suppliers
  getSuppliers: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getSuppliers();
    return request<Supplier[]>('/api/suppliers');
  },
  createSupplier: async (data: Partial<Supplier>) => {
    if (await shouldUseStandalone()) return standaloneApi.createSupplier(data);
    return request<Supplier>('/api/suppliers', { method: 'POST', body: JSON.stringify(data) });
  },
  updateSupplier: async (id: number, data: Partial<Supplier>) => {
    if (await shouldUseStandalone()) return standaloneApi.updateSupplier(id, data);
    return request<Supplier>(`/api/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteSupplier: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.deleteSupplier(id);
    return request<{ deleted: boolean }>(`/api/suppliers/${id}`, { method: 'DELETE' });
  },
  paySupplier: async (id: number, data: { amount: number; payment_method: string; payment_reference?: string; notes?: string }) => {
    if (await shouldUseStandalone()) return standaloneApi.paySupplier(id, data);
    return request<Supplier>(`/api/suppliers/${id}/pay`, { method: 'POST', body: JSON.stringify(data) });
  },

  // Products
  getProducts: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getProducts();
    return request<Product[]>('/api/products');
  },
  createProduct: async (data: Partial<Product>) => {
    if (await shouldUseStandalone()) return standaloneApi.createProduct(data);
    return request<Product>('/api/products', { method: 'POST', body: JSON.stringify(data) });
  },
  updateProduct: async (id: number, data: Partial<Product>) => {
    if (await shouldUseStandalone()) return standaloneApi.updateProduct(id, data);
    return request<Product>(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteProduct: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.deleteProduct(id);
    return request<{ deleted: boolean }>(`/api/products/${id}`, { method: 'DELETE' });
  },
  importProducts: async (products: any[]) => {
    if (await shouldUseStandalone()) return standaloneApi.importProducts(products);
    return request<{ imported: number; skipped: number; errors: string[] }>('/api/products/import', {
      method: 'POST',
      body: JSON.stringify({ products }),
    });
  },

  // Inventory & Expiry
  getInventoryOverview: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getInventoryOverview();
    return request<{
      summary: {
        total_skus: number;
        total_units: number;
        total_cost_value: number;
        total_retail_value: number;
        available_products: number;
        low_stock_products: number;
        out_of_stock_products: number;
        expiring_products: number;
        expired_products: number;
      };
      products: Product[];
      movements: InventoryMovement[];
      batches: StockBatch[];
    }>('/api/inventory/overview');
  },
  adjustStock: async (data: {
    product_id: number;
    movement_type: InventoryMovement['movement_type'];
    quantity_changed: number;
    notes?: string;
    batch_id?: number | null;
  }) => {
    if (await shouldUseStandalone()) return standaloneApi.adjustStock(data);
    return request<Product>('/api/inventory/adjust', { method: 'POST', body: JSON.stringify(data) });
  },

  // Purchases
  getPurchases: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getPurchases();
    return request<Purchase[]>('/api/purchases');
  },
  createPurchase: async (data: {
    supplier_id: number;
    amount_paid?: number;
    payment_method?: string;
    received_status?: 'Received' | 'Pending';
    notes?: string;
    items: {
      product_id: number;
      quantity: number;
      unit_cost: number;
      gst_rate: number;
      batch_number?: string;
      manufacturing_date?: string;
      expiry_date?: string;
    }[];
  }) => {
    if (await shouldUseStandalone()) return standaloneApi.createPurchase(data);
    return request<Purchase>('/api/purchases', { method: 'POST', body: JSON.stringify(data) });
  },
  receivePurchase: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.receivePurchase(id);
    return request<Purchase>(`/api/purchases/${id}/receive`, { method: 'POST' });
  },

  // Customers & Udhaar
  getCustomers: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getCustomers();
    return request<Customer[]>('/api/customers');
  },
  getCustomerHistory: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.getCustomerHistory(id);
    return request<{ customer: Customer; sales: Sale[]; credits: CustomerCredit[]; payments: any[] }>(
      `/api/customers/${id}/history`
    );
  },
  createCustomer: async (data: { customer_name: string; mobile: string; email?: string; address?: string }) => {
    if (await shouldUseStandalone()) return standaloneApi.createCustomer(data);
    return request<Customer>('/api/customers', { method: 'POST', body: JSON.stringify(data) });
  },
  updateCustomer: async (id: number, data: Partial<Customer>) => {
    if (await shouldUseStandalone()) return standaloneApi.updateCustomer(id, data);
    return request<Customer>(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  collectCreditPayment: async (id: number, data: { amount: number; payment_method: string; payment_reference?: string; notes?: string }) => {
    if (await shouldUseStandalone()) return standaloneApi.collectCreditPayment(id, data);
    return request<Customer>(`/api/customers/${id}/credit-payment`, { method: 'POST', body: JSON.stringify(data) });
  },

  // Sales / Billing
  getSales: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getSales();
    return request<Sale[]>('/api/sales');
  },
  checkoutSale: async (data: {
    customer_id?: number | null;
    items: { product_id: number; quantity: number }[];
    discount_type?: 'Fixed' | 'Percentage';
    discount_value?: number;
    discount_code?: string;
    payment_method: PaymentMethod;
    amount_paid?: number;
    payment_reference?: string;
    notes?: string;
  }) => {
    if (await shouldUseStandalone()) return standaloneApi.checkoutSale(data);
    return request<Sale>('/api/sales/checkout', { method: 'POST', body: JSON.stringify(data) });
  },
  refundSale: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.refundSale(id);
    return request<Sale>(`/api/sales/${id}/refund`, { method: 'POST' });
  },

  // Expenses
  getExpenses: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getExpenses();
    return request<Expense[]>('/api/expenses');
  },
  createExpense: async (data: Partial<Expense>) => {
    if (await shouldUseStandalone()) return standaloneApi.createExpense(data);
    return request<Expense>('/api/expenses', { method: 'POST', body: JSON.stringify(data) });
  },
  updateExpense: async (id: number, data: Partial<Expense>) => {
    if (await shouldUseStandalone()) return standaloneApi.updateExpense(id, data);
    return request<Expense>(`/api/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteExpense: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.deleteExpense(id);
    return request<{ deleted: boolean }>(`/api/expenses/${id}`, { method: 'DELETE' });
  },

  // Reports
  getReports: async (from?: string, to?: string) => {
    if (await shouldUseStandalone()) return standaloneApi.getReports(from, to);
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request<any>(`/api/reports${query}`);
  },

  // Notifications
  getNotifications: async () => {
    if (await shouldUseStandalone()) return standaloneApi.getNotifications();
    return request<StoreNotification[]>('/api/notifications');
  },
  markNotificationRead: async (id: number) => {
    if (await shouldUseStandalone()) return standaloneApi.markNotificationRead(id);
    return request<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'POST' });
  },
  markAllNotificationsRead: async () => {
    if (await shouldUseStandalone()) return standaloneApi.markAllNotificationsRead();
    return request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' });
  },
};
