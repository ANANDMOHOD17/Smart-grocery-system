export type UserRole = 'Admin' | 'Staff';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Credit / Udhaar';

export interface User {
  user_id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  status: 'Active' | 'Inactive';
  created_at?: string;
}

export interface StoreSettings {
  setting_id: number;
  store_name: string;
  application_name: string;
  store_type: string;
  store_logo?: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  opening_time: string;
  closing_time: string;
  country: string;
  currency: string;
  currency_symbol: string;
  language: string;
  timezone: string;
  date_format: string;
  time_format: string;
  invoice_prefix: string;
  invoice_footer: string;
  gst_enabled: boolean;
  default_gst_rate: number;
  enabled_payment_methods: PaymentMethod[];
  low_stock_threshold: number;
  expiry_alert_days: number;
  updated_at?: string;
}

export interface Category {
  category_id: number;
  category_name: string;
  description: string;
  default_gst_rate: number;
  icon_name: string;
  color_code: string;
  status: 'Active' | 'Inactive';
  created_at?: string;
  product_count?: number;
}

export interface Supplier {
  supplier_id: number;
  supplier_name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  gstin: string;
  outstanding_balance: number;
  lead_time_days: number;
  status: 'Active' | 'Inactive';
  created_at?: string;
  total_purchases_amount?: number;
  purchase_count?: number;
}

export type ProductStatus = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Discontinued';

export interface Product {
  product_id: number;
  sku: string;
  barcode?: string | null;
  product_name: string;
  brand?: string;
  image_url?: string;
  category_id: number;
  supplier_id: number;
  category_name?: string;
  supplier_name?: string;
  unit: string;
  purchase_price: number;
  selling_price: number;
  mrp: number;
  gst_rate: number;
  quantity: number;
  min_stock: number;
  manufacturing_date?: string | null;
  expiry_date?: string | null;
  batch_number?: string;
  status: ProductStatus;
  is_expired?: boolean;
  is_expiring_soon?: boolean;
  days_remaining?: number | null;
  stock_value?: number;
  created_at?: string;
  updated_at?: string;
}

export interface StockBatch {
  batch_id: number;
  product_id: number;
  product_name?: string;
  sku?: string;
  unit?: string;
  category_name?: string;
  batch_number: string;
  purchase_id?: number | null;
  quantity_received: number;
  quantity_remaining: number;
  purchase_price: number;
  manufacturing_date?: string | null;
  expiry_date?: string | null;
  days_remaining?: number | null;
  stock_value?: number;
}

export interface Customer {
  customer_id: number;
  customer_name: string;
  mobile: string;
  email: string;
  address: string;
  total_purchases: number;
  total_payments: number;
  outstanding_balance: number;
  loyalty_points: number;
  registered_at?: string;
  order_count?: number;
}

export interface CustomerCredit {
  credit_id: number;
  customer_id: number;
  sale_id?: number | null;
  transaction_type: 'CREDIT_GIVEN' | 'PAYMENT_RECEIVED';
  amount: number;
  balance_after: number;
  payment_method: string;
  notes: string;
  created_at: string;
}

export interface PurchaseItem {
  purchase_item_id?: number;
  purchase_id?: number;
  product_id: number;
  product_name?: string;
  sku?: string;
  unit?: string;
  quantity: number;
  unit_cost: number;
  gst_rate: number;
  tax_amount: number;
  total_cost: number;
  batch_number?: string;
  manufacturing_date?: string | null;
  expiry_date?: string | null;
}

export interface Purchase {
  purchase_id: number;
  purchase_invoice_no: string;
  supplier_id: number;
  supplier_name?: string;
  user_id: number;
  user_name?: string;
  purchase_date: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  payment_status: 'Paid' | 'Partial' | 'Pending';
  received_status: 'Received' | 'Pending';
  notes?: string;
  items: PurchaseItem[];
}

export interface SaleItem {
  sale_item_id?: number;
  sale_id?: number;
  product_id: number;
  batch_id?: number | null;
  product_name: string;
  sku?: string;
  unit?: string;
  quantity: number;
  unit_price: number;
  mrp: number;
  gst_rate: number;
  tax_amount: number;
  discount_amount: number;
  total_price: number;
  cost_price: number;
}

export interface PaymentRecord {
  payment_id: number;
  reference_type: 'SALE' | 'PURCHASE' | 'CREDIT_COLLECTION';
  reference_id: string;
  sale_id?: number | null;
  purchase_id?: number | null;
  customer_id?: number | null;
  supplier_id?: number | null;
  payment_method: PaymentMethod;
  amount_paid: number;
  payment_date: string;
  payment_reference?: string;
  notes?: string;
  status: 'Success' | 'Failed' | 'Refunded';
}

export interface Sale {
  sale_id: number;
  invoice_no: string;
  customer_id?: number | null;
  customer_name: string;
  customer_mobile?: string;
  user_id: number;
  user_name?: string;
  sale_date: string;
  subtotal: number;
  discount_amount: number;
  discount_code?: string;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  payment_method: PaymentMethod;
  payment_status: 'Paid' | 'Partial' | 'Unpaid';
  status: 'COMPLETED' | 'REFUNDED' | 'CANCELLED';
  notes?: string;
  items: SaleItem[];
  payment?: PaymentRecord | null;
}

export interface InventoryMovement {
  movement_id: number;
  product_id: number;
  batch_id?: number | null;
  product_name?: string;
  sku?: string;
  movement_type:
    | 'STOCK_ADDED'
    | 'STOCK_SOLD'
    | 'STOCK_ADJUSTED'
    | 'STOCK_DAMAGED'
    | 'STOCK_EXPIRED'
    | 'STOCK_RETURNED';
  quantity_changed: number;
  balance_quantity: number;
  reference_id: string;
  user_id?: number | null;
  user_name?: string;
  notes: string;
  created_at: string;
}

export interface Expense {
  expense_id: number;
  category: string;
  amount: number;
  expense_date: string;
  payment_method: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
  description: string;
  user_id?: number | null;
  user_name?: string;
  created_at?: string;
}

export interface StoreNotification {
  notification_id: number;
  type: 'LOW_STOCK' | 'OUT_OF_STOCK' | 'EXPIRY' | 'CREDIT_DUE' | 'SYSTEM';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  related_entity?: string;
  related_id?: number | null;
  is_read: boolean;
  created_at: string;
}

export interface DashboardData {
  cards: {
    today_sales: number;
    yesterday_sales: number;
    today_orders: number;
    yesterday_orders: number;
    total_products: number;
    total_inventory_value: number;
    low_stock_count: number;
    expiring_count: number;
    today_profit: number;
    yesterday_profit: number;
    total_customers: number;
    total_orders?: number;
    total_purchases?: number;
    gross_profit?: number;
    net_profit?: number;
  };
  today_overview: {
    total_sales: number;
    cash_sales: number;
    upi_sales: number;
    card_sales: number;
    bank_sales: number;
    credit_sales: number;
    sales_growth_pct: number | null;
  };
  charts: {
    daily: { label: string; date: string; amount: number; isCurrent: boolean }[];
    weekly: { label: string; date: string; amount: number; isCurrent: boolean }[];
    monthly: { label: string; date: string; amount: number; isCurrent: boolean }[];
    yearly: { label: string; date: string; amount: number; isCurrent: boolean }[];
  };
  low_stock_alerts: {
    product_id: number;
    sku: string;
    product_name: string;
    category_name: string;
    supplier_name: string;
    quantity: number;
    min_stock: number;
    unit: string;
  }[];
  expiry_alerts: {
    product_id: number;
    sku: string;
    product_name: string;
    category_name: string;
    batch_number: string;
    expiry_date: string;
    days_remaining: number;
    quantity: number;
    stock_value: number;
  }[];
  recent_transactions: Sale[];
  top_products: {
    product_id: number;
    product_name: string;
    quantity_sold: number;
    revenue: number;
    profit: number;
  }[];
}

export type ActiveTab =
  | 'dashboard'
  | 'billing'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'expiry'
  | 'purchases'
  | 'suppliers'
  | 'customers'
  | 'expenses'
  | 'reports'
  | 'settings';
