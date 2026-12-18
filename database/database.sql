-- ============================================================================
-- ADITYA PROVISIONS – Smart Store Management System
-- Relational Database Schema (MySQL 8.0+ / InnoDB, 3NF Normalized, ACID)
-- Currency: INR (₹) | Timezone: Asia/Kolkata
-- ============================================================================

CREATE DATABASE IF NOT EXISTS aditya_provisions_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE aditya_provisions_db;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE (Authentication & Role-Based Access Control)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role ENUM('Admin', 'Staff') NOT NULL DEFAULT 'Staff',
    phone VARCHAR(20),
    status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_role (role),
    INDEX idx_user_status (status)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 2. STORE_SETTINGS TABLE (Single Physical Store Configuration)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS store_settings (
    setting_id INT PRIMARY KEY DEFAULT 1,
    store_name VARCHAR(150) NOT NULL DEFAULT 'ADITYA PROVISIONS',
    application_name VARCHAR(150) NOT NULL DEFAULT 'Aditya Provisions – Store Management',
    store_type VARCHAR(80) NOT NULL DEFAULT 'Grocery & Provision Store',
    store_logo TEXT,
    address TEXT,
    phone VARCHAR(30),
    email VARCHAR(120),
    gstin VARCHAR(30),
    opening_time VARCHAR(20) DEFAULT '08:00 AM',
    closing_time VARCHAR(20) DEFAULT '10:00 PM',
    country VARCHAR(60) NOT NULL DEFAULT 'India',
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    currency_symbol VARCHAR(5) NOT NULL DEFAULT '₹',
    language VARCHAR(30) NOT NULL DEFAULT 'English',
    timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
    date_format VARCHAR(20) NOT NULL DEFAULT 'DD-MM-YYYY',
    time_format VARCHAR(20) NOT NULL DEFAULT '12-hour',
    invoice_prefix VARCHAR(20) NOT NULL DEFAULT 'AP',
    invoice_footer VARCHAR(255) DEFAULT 'Thank you for shopping at Aditya Provisions! Visit again.',
    gst_enabled TINYINT(1) NOT NULL DEFAULT 1,
    default_gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 5.00,
    enabled_payment_methods TEXT,
    low_stock_threshold INT NOT NULL DEFAULT 10,
    expiry_alert_days INT NOT NULL DEFAULT 30,
    demo_initialized TINYINT(1) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 3. CATEGORIES TABLE (Indian Grocery & Provision Categories + Default GST)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    default_gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 5.00,
    icon_name VARCHAR(50) DEFAULT 'Layers',
    color_code VARCHAR(20) DEFAULT '#15803D',
    status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_category_name (category_name)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 4. SUPPLIERS TABLE (Wholesale Distributors & Suppliers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suppliers (
    supplier_id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(120),
    phone VARCHAR(25) NOT NULL,
    email VARCHAR(120),
    address TEXT,
    city VARCHAR(100),
    gstin VARCHAR(30),
    outstanding_balance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    lead_time_days INT NOT NULL DEFAULT 2,
    status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_supplier_name (supplier_name)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 5. PRODUCTS TABLE (Master Store Catalog in INR & Indian Units)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(60) NOT NULL UNIQUE,
    barcode VARCHAR(100) UNIQUE,
    product_name VARCHAR(180) NOT NULL,
    brand VARCHAR(100),
    image_url TEXT,
    category_id INT NOT NULL,
    supplier_id INT NOT NULL,
    unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
    purchase_price DECIMAL(10, 2) NOT NULL CHECK (purchase_price >= 0),
    selling_price DECIMAL(10, 2) NOT NULL CHECK (selling_price >= 0),
    mrp DECIMAL(10, 2) NOT NULL DEFAULT 0.00 CHECK (mrp >= 0),
    gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00 CHECK (gst_rate >= 0),
    quantity DECIMAL(12, 3) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    min_stock DECIMAL(12, 3) NOT NULL DEFAULT 10 CHECK (min_stock >= 0),
    manufacturing_date DATE NULL,
    expiry_date DATE NULL,
    batch_number VARCHAR(60),
    status ENUM('In Stock', 'Low Stock', 'Out of Stock', 'Discontinued') NOT NULL DEFAULT 'In Stock',
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_prod_category (category_id),
    INDEX idx_prod_supplier (supplier_id),
    INDEX idx_prod_expiry (expiry_date),
    INDEX idx_prod_stock (quantity, min_stock)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 6. CUSTOMERS TABLE (Profiles, Purchase Totals & Udhaar Balance)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(150) NOT NULL,
    mobile VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(120),
    address TEXT,
    total_purchases DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_payments DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    outstanding_balance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    loyalty_points INT NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cust_mobile (mobile)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 7. PURCHASES TABLE (Wholesale Inward Orders)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchases (
    purchase_id INT AUTO_INCREMENT PRIMARY KEY,
    purchase_invoice_no VARCHAR(60) NOT NULL UNIQUE,
    supplier_id INT NOT NULL,
    user_id INT NOT NULL,
    purchase_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    payment_status ENUM('Paid', 'Partial', 'Pending') NOT NULL DEFAULT 'Paid',
    received_status ENUM('Received', 'Pending') NOT NULL DEFAULT 'Received',
    notes TEXT,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_purchase_date (purchase_date),
    INDEX idx_purchase_supplier (supplier_id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 8. PURCHASE_ITEMS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchase_items (
    purchase_item_id INT AUTO_INCREMENT PRIMARY KEY,
    purchase_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity DECIMAL(12, 3) NOT NULL CHECK (quantity > 0),
    unit_cost DECIMAL(10, 2) NOT NULL CHECK (unit_cost >= 0),
    gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_cost DECIMAL(12, 2) NOT NULL,
    batch_number VARCHAR(60),
    manufacturing_date DATE NULL,
    expiry_date DATE NULL,
    FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_pi_purchase (purchase_id),
    INDEX idx_pi_product (product_id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 9. STOCK_BATCHES TABLE (Batch-Level Expiry & Stock Tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_batches (
    batch_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    batch_number VARCHAR(60) NOT NULL,
    purchase_id INT NULL,
    quantity_received DECIMAL(12, 3) NOT NULL DEFAULT 0,
    quantity_remaining DECIMAL(12, 3) NOT NULL DEFAULT 0 CHECK (quantity_remaining >= 0),
    purchase_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    manufacturing_date DATE NULL,
    expiry_date DATE NULL,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_sb_product (product_id),
    INDEX idx_sb_expiry (expiry_date)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 10. SALES TABLE (POS Bills & Invoices)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sales (
    sale_id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_no VARCHAR(60) NOT NULL UNIQUE,
    customer_id INT NULL,
    user_id INT NOT NULL,
    sale_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    discount_code VARCHAR(40),
    tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12, 2) NOT NULL,
    amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    balance_due DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    payment_method ENUM('Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar') NOT NULL DEFAULT 'Cash',
    payment_status ENUM('Paid', 'Partial', 'Unpaid') NOT NULL DEFAULT 'Paid',
    status ENUM('COMPLETED', 'REFUNDED', 'CANCELLED') NOT NULL DEFAULT 'COMPLETED',
    notes TEXT,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_sale_date (sale_date),
    INDEX idx_sale_customer (customer_id),
    INDEX idx_sale_status (status)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 11. SALE_ITEMS TABLE (With Per-Item GST & Historical Cost)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sale_items (
    sale_item_id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    product_id INT NOT NULL,
    batch_id INT NULL,
    product_name VARCHAR(180) NOT NULL,
    quantity DECIMAL(12, 3) NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    mrp DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_price DECIMAL(12, 2) NOT NULL,
    cost_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (batch_id) REFERENCES stock_batches(batch_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_si_sale (sale_id),
    INDEX idx_si_product (product_id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 12. INVENTORY_MOVEMENTS TABLE (Complete Audit Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventory_movements (
    movement_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    batch_id INT NULL,
    movement_type ENUM(
        'STOCK_ADDED',
        'STOCK_SOLD',
        'STOCK_ADJUSTED',
        'STOCK_DAMAGED',
        'STOCK_EXPIRED',
        'STOCK_RETURNED'
    ) NOT NULL,
    quantity_changed DECIMAL(12, 3) NOT NULL,
    balance_quantity DECIMAL(12, 3) NOT NULL,
    reference_id VARCHAR(60),
    user_id INT NULL,
    notes TEXT,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (batch_id) REFERENCES stock_batches(batch_id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_im_product (product_id),
    INDEX idx_im_type (movement_type)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 13. EXPENSES TABLE (Daily Store Operational Expenses)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expenses (
    expense_id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(80) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
    expense_date DATE NOT NULL,
    payment_method ENUM('Cash', 'UPI', 'Card', 'Bank Transfer') NOT NULL DEFAULT 'Cash',
    description TEXT,
    user_id INT NULL,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_exp_date (expense_date),
    INDEX idx_exp_cat (category)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 14. PAYMENTS TABLE (Unified Payments Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    reference_type ENUM('SALE', 'PURCHASE', 'CREDIT_COLLECTION') NOT NULL DEFAULT 'SALE',
    reference_id VARCHAR(60),
    sale_id INT NULL,
    purchase_id INT NULL,
    customer_id INT NULL,
    supplier_id INT NULL,
    payment_method ENUM('Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar') NOT NULL DEFAULT 'Cash',
    amount_paid DECIMAL(12, 2) NOT NULL CHECK (amount_paid >= 0),
    payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    payment_reference VARCHAR(120),
    notes TEXT,
    status ENUM('Success', 'Failed', 'Refunded') NOT NULL DEFAULT 'Success',
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_pay_sale (sale_id),
    INDEX idx_pay_customer (customer_id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 15. CUSTOMER_CREDITS TABLE (Udhaar Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_credits (
    credit_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    sale_id INT NULL,
    transaction_type ENUM('CREDIT_GIVEN', 'PAYMENT_RECEIVED') NOT NULL,
    amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
    balance_after DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    payment_method VARCHAR(40),
    notes TEXT,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_cc_customer (customer_id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 16. NOTIFICATIONS TABLE (Store Alerts & Events)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRY', 'CREDIT_DUE', 'SYSTEM') NOT NULL DEFAULT 'SYSTEM',
    severity ENUM('critical', 'warning', 'info') NOT NULL DEFAULT 'info',
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    related_entity VARCHAR(50),
    related_id INT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_read (is_read)
) ENGINE = InnoDB;

-- ============================================================================
-- VIEWS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE VIEW vw_low_stock_products AS
SELECT p.product_id, p.sku, p.product_name, p.brand, c.category_name, s.supplier_name,
       s.phone AS supplier_phone, p.quantity AS current_stock, p.min_stock,
       GREATEST(0, p.min_stock - p.quantity) AS reorder_deficit,
       p.purchase_price, p.selling_price, p.unit
FROM products p
JOIN categories c ON p.category_id = c.category_id
JOIN suppliers s ON p.supplier_id = s.supplier_id
WHERE p.quantity <= p.min_stock AND p.status <> 'Discontinued';

CREATE OR REPLACE VIEW vw_expiring_products AS
SELECT p.product_id, p.sku, p.product_name, c.category_name, p.batch_number,
       p.expiry_date, DATEDIFF(p.expiry_date, CURDATE()) AS days_remaining,
       p.quantity, (p.purchase_price * p.quantity) AS stock_value
FROM products p
JOIN categories c ON p.category_id = c.category_id
WHERE p.expiry_date IS NOT NULL
  AND p.expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
  AND p.quantity > 0
ORDER BY p.expiry_date ASC;
