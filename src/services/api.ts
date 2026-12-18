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

const TOKEN_KEY = 'aditya_provisions_auth_token';
const API_BASE = ((import.meta as any).env?.VITE_API_URL || '').replace(/\/$/, '');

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
  getHealth: () => request<{ status: string; store: string; engine: string; ist_date: string }>('/api/health'),
  getPublicStore: () => request<{ store_name: string; application_name: string; store_type: string; store_logo?: string }>('/api/public/store'),

  // Auth & Users
  login: (username: string, password: string, rememberMe = false) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, rememberMe }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getMe: () => request<{ user: User }>('/api/auth/me'),
  getUsers: () => request<User[]>('/api/users'),
  createUser: (data: { username: string; email: string; password: string; full_name: string; role: 'Admin' | 'Staff'; phone?: string }) =>
    request<User>('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: number, data: Partial<User> & { password?: string }) =>
    request<User>(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Settings & Admin Data Maintenance
  getSettings: () => request<StoreSettings>('/api/settings'),
  updateSettings: (data: Partial<StoreSettings>) =>
    request<StoreSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(data) }),
  exportBackup: () => request<any>('/api/admin/backup'),
  clearStoreData: () => request<{ message: string }>('/api/admin/clear-data', { method: 'POST' }),
  reseedStoreData: () => request<{ message: string }>('/api/admin/reseed', { method: 'POST' }),

  // Demo Data Management
  getDemoStatus: () =>
    request<{
      demo_initialized: boolean;
      counts: Record<string, { demo: number; genuine: number }>;
    }>('/api/demo/status'),
  loadDemoData: () => request<{ message: string; status: any }>('/api/demo/load', { method: 'POST' }),
  resetDemoData: () => request<{ message: string; status: any }>('/api/demo/reset', { method: 'POST' }),
  clearDemoTransactions: () =>
    request<{ message: string; status: any }>('/api/demo/clear-transactions', { method: 'POST' }),

  // Dashboard
  getDashboard: () => request<DashboardData>('/api/dashboard'),

  // Categories
  getCategories: () => request<Category[]>('/api/categories'),
  createCategory: (data: Partial<Category>) =>
    request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id: number, data: Partial<Category>) =>
    request<Category>(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id: number) =>
    request<{ deleted: boolean }>(`/api/categories/${id}`, { method: 'DELETE' }),

  // Suppliers
  getSuppliers: () => request<Supplier[]>('/api/suppliers'),
  createSupplier: (data: Partial<Supplier>) =>
    request<Supplier>('/api/suppliers', { method: 'POST', body: JSON.stringify(data) }),
  updateSupplier: (id: number, data: Partial<Supplier>) =>
    request<Supplier>(`/api/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSupplier: (id: number) =>
    request<{ deleted: boolean }>(`/api/suppliers/${id}`, { method: 'DELETE' }),
  paySupplier: (id: number, data: { amount: number; payment_method: string; payment_reference?: string; notes?: string }) =>
    request<Supplier>(`/api/suppliers/${id}/pay`, { method: 'POST', body: JSON.stringify(data) }),

  // Products
  getProducts: () => request<Product[]>('/api/products'),
  createProduct: (data: Partial<Product>) =>
    request<Product>('/api/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: number, data: Partial<Product>) =>
    request<Product>(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id: number) =>
    request<{ deleted: boolean }>(`/api/products/${id}`, { method: 'DELETE' }),
  importProducts: (products: any[]) =>
    request<{ imported: number; skipped: number; errors: string[] }>('/api/products/import', {
      method: 'POST',
      body: JSON.stringify({ products }),
    }),

  // Inventory & Expiry
  getInventoryOverview: () =>
    request<{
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
    }>('/api/inventory/overview'),
  adjustStock: (data: {
    product_id: number;
    movement_type: InventoryMovement['movement_type'];
    quantity_changed: number;
    notes?: string;
    batch_id?: number | null;
  }) => request<Product>('/api/inventory/adjust', { method: 'POST', body: JSON.stringify(data) }),

  // Purchases
  getPurchases: () => request<Purchase[]>('/api/purchases'),
  createPurchase: (data: {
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
  }) => request<Purchase>('/api/purchases', { method: 'POST', body: JSON.stringify(data) }),
  receivePurchase: (id: number) =>
    request<Purchase>(`/api/purchases/${id}/receive`, { method: 'POST' }),

  // Customers & Udhaar
  getCustomers: () => request<Customer[]>('/api/customers'),
  getCustomerHistory: (id: number) =>
    request<{ customer: Customer; sales: Sale[]; credits: CustomerCredit[]; payments: any[] }>(
      `/api/customers/${id}/history`
    ),
  createCustomer: (data: { customer_name: string; mobile: string; email?: string; address?: string }) =>
    request<Customer>('/api/customers', { method: 'POST', body: JSON.stringify(data) }),
  updateCustomer: (id: number, data: Partial<Customer>) =>
    request<Customer>(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  collectCreditPayment: (id: number, data: { amount: number; payment_method: string; payment_reference?: string; notes?: string }) =>
    request<Customer>(`/api/customers/${id}/credit-payment`, { method: 'POST', body: JSON.stringify(data) }),

  // Sales / Billing
  getSales: () => request<Sale[]>('/api/sales'),
  checkoutSale: (data: {
    customer_id?: number | null;
    items: { product_id: number; quantity: number }[];
    discount_type?: 'Fixed' | 'Percentage';
    discount_value?: number;
    discount_code?: string;
    payment_method: PaymentMethod;
    amount_paid?: number;
    payment_reference?: string;
    notes?: string;
  }) => request<Sale>('/api/sales/checkout', { method: 'POST', body: JSON.stringify(data) }),
  refundSale: (id: number) => request<Sale>(`/api/sales/${id}/refund`, { method: 'POST' }),

  // Expenses
  getExpenses: () => request<Expense[]>('/api/expenses'),
  createExpense: (data: Partial<Expense>) =>
    request<Expense>('/api/expenses', { method: 'POST', body: JSON.stringify(data) }),
  updateExpense: (id: number, data: Partial<Expense>) =>
    request<Expense>(`/api/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteExpense: (id: number) =>
    request<{ deleted: boolean }>(`/api/expenses/${id}`, { method: 'DELETE' }),

  // Reports
  getReports: (from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request<any>(`/api/reports${query}`);
  },

  // Notifications
  getNotifications: () => request<StoreNotification[]>('/api/notifications'),
  markNotificationRead: (id: number) => request<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
};
