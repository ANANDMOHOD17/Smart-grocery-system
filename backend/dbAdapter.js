/**
 * Unified Relational SQL Database Adapter for Aditya Provisions
 * - Uses MySQL 8.0+ (backend/db.js) when configured via DB_PASSWORD / USE_MYSQL=true
 * - Uses built-in Node.js SQLite (node:sqlite) with foreign keys & ACID transactions
 *   stored at backend/data/aditya_provisions.sqlite out-of-the-box
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';
import { seedDemoDataset } from './demoSeed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const SQLITE_PATH = path.join(DATA_DIR, 'aditya_provisions.sqlite');

// One-way bcrypt hash for initial admin bootstrap (no plaintext password in source)
const INITIAL_ADMIN_BCRYPT_HASH = '$2b$10$J2RzDysiVefMsJS.r2d.AupRn1iIZ39DQsaIzvj5KlQmVYf0EUtby';

export function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    return bcrypt.compareSync(password, storedHash);
  }
  if (storedHash.includes(':')) {
    const [salt, keyHex] = storedHash.split(':');
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  }
  return false;
}

export function getISTDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getISTDateTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day} ${hour}:${map.minute}:${map.second}`;
}

export function addDaysIST(days) {
  const d = new Date(Date.now() + days * 86400000);
  return getISTDate(d);
}

let engine = 'sqlite';
let sqliteDb = null;

function createSqliteSchema(dbConn) {
  dbConn.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Admin', 'Staff')) DEFAULT 'Staff',
      phone TEXT DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      setting_id INTEGER PRIMARY KEY DEFAULT 1,
      store_name TEXT NOT NULL DEFAULT 'ADITYA PROVISIONS',
      application_name TEXT NOT NULL DEFAULT 'Aditya Provisions – Store Management',
      store_type TEXT NOT NULL DEFAULT 'Grocery & Provision Store',
      store_logo TEXT DEFAULT '',
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      gstin TEXT DEFAULT '',
      opening_time TEXT DEFAULT '08:00 AM',
      closing_time TEXT DEFAULT '10:00 PM',
      country TEXT NOT NULL DEFAULT 'India',
      currency TEXT NOT NULL DEFAULT 'INR',
      currency_symbol TEXT NOT NULL DEFAULT '₹',
      language TEXT NOT NULL DEFAULT 'English',
      timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
      date_format TEXT NOT NULL DEFAULT 'DD-MM-YYYY',
      time_format TEXT NOT NULL DEFAULT '12-hour',
      invoice_prefix TEXT NOT NULL DEFAULT 'AP',
      invoice_footer TEXT DEFAULT 'Thank you for shopping at Aditya Provisions! Visit again.',
      gst_enabled INTEGER NOT NULL DEFAULT 1,
      default_gst_rate REAL NOT NULL DEFAULT 5.0,
      enabled_payment_methods TEXT DEFAULT '["Cash","UPI","Card","Bank Transfer","Credit / Udhaar"]',
      low_stock_threshold INTEGER NOT NULL DEFAULT 10,
      expiry_alert_days INTEGER NOT NULL DEFAULT 30,
      demo_initialized INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      category_id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_name TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      default_gst_rate REAL NOT NULL DEFAULT 5.0,
      icon_name TEXT DEFAULT 'Layers',
      color_code TEXT DEFAULT '#15803D',
      status TEXT NOT NULL CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      supplier_id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_name TEXT NOT NULL,
      contact_person TEXT DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      city TEXT DEFAULT '',
      gstin TEXT DEFAULT '',
      outstanding_balance REAL NOT NULL DEFAULT 0.0,
      lead_time_days INTEGER NOT NULL DEFAULT 2,
      status TEXT NOT NULL CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      product_id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      barcode TEXT UNIQUE,
      product_name TEXT NOT NULL,
      brand TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      category_id INTEGER NOT NULL,
      supplier_id INTEGER NOT NULL,
      unit TEXT NOT NULL DEFAULT 'pcs',
      purchase_price REAL NOT NULL CHECK(purchase_price >= 0),
      selling_price REAL NOT NULL CHECK(selling_price >= 0),
      mrp REAL NOT NULL DEFAULT 0 CHECK(mrp >= 0),
      gst_rate REAL NOT NULL DEFAULT 0 CHECK(gst_rate >= 0),
      quantity REAL NOT NULL DEFAULT 0 CHECK(quantity >= 0),
      min_stock REAL NOT NULL DEFAULT 10 CHECK(min_stock >= 0),
      manufacturing_date TEXT,
      expiry_date TEXT,
      batch_number TEXT DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('In Stock', 'Low Stock', 'Out of Stock', 'Discontinued')) DEFAULT 'In Stock',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT ON UPDATE CASCADE,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customers (
      customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      mobile TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      total_purchases REAL NOT NULL DEFAULT 0.0,
      total_payments REAL NOT NULL DEFAULT 0.0,
      outstanding_balance REAL NOT NULL DEFAULT 0.0,
      loyalty_points INTEGER NOT NULL DEFAULT 0 CHECK(loyalty_points >= 0),
      is_demo INTEGER NOT NULL DEFAULT 0,
      registered_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS purchases (
      purchase_id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_invoice_no TEXT NOT NULL UNIQUE,
      supplier_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      purchase_date TEXT NOT NULL,
      subtotal REAL NOT NULL DEFAULT 0.0,
      tax_amount REAL NOT NULL DEFAULT 0.0,
      total_amount REAL NOT NULL DEFAULT 0.0,
      amount_paid REAL NOT NULL DEFAULT 0.0,
      payment_status TEXT NOT NULL CHECK(payment_status IN ('Paid', 'Partial', 'Pending')) DEFAULT 'Paid',
      received_status TEXT NOT NULL CHECK(received_status IN ('Received', 'Pending')) DEFAULT 'Received',
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE RESTRICT ON UPDATE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS purchase_items (
      purchase_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL CHECK(quantity > 0),
      unit_cost REAL NOT NULL CHECK(unit_cost >= 0),
      gst_rate REAL NOT NULL DEFAULT 0.0,
      tax_amount REAL NOT NULL DEFAULT 0.0,
      total_cost REAL NOT NULL,
      batch_number TEXT DEFAULT '',
      manufacturing_date TEXT,
      expiry_date TEXT,
      FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS stock_batches (
      batch_id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      batch_number TEXT NOT NULL,
      purchase_id INTEGER,
      quantity_received REAL NOT NULL DEFAULT 0,
      quantity_remaining REAL NOT NULL DEFAULT 0 CHECK(quantity_remaining >= 0),
      purchase_price REAL NOT NULL DEFAULT 0.0,
      manufacturing_date TEXT,
      expiry_date TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id) ON DELETE SET NULL ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sales (
      sale_id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT NOT NULL UNIQUE,
      customer_id INTEGER,
      user_id INTEGER NOT NULL,
      sale_date TEXT NOT NULL,
      subtotal REAL NOT NULL DEFAULT 0.0,
      discount_amount REAL NOT NULL DEFAULT 0.0,
      discount_code TEXT DEFAULT '',
      tax_amount REAL NOT NULL DEFAULT 0.0,
      total_amount REAL NOT NULL,
      amount_paid REAL NOT NULL DEFAULT 0.0,
      balance_due REAL NOT NULL DEFAULT 0.0,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar')) DEFAULT 'Cash',
      payment_status TEXT NOT NULL CHECK(payment_status IN ('Paid', 'Partial', 'Unpaid')) DEFAULT 'Paid',
      status TEXT NOT NULL CHECK(status IN ('COMPLETED', 'REFUNDED', 'CANCELLED')) DEFAULT 'COMPLETED',
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL ON UPDATE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      sale_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      batch_id INTEGER,
      product_name TEXT NOT NULL,
      quantity REAL NOT NULL CHECK(quantity > 0),
      unit_price REAL NOT NULL CHECK(unit_price >= 0),
      mrp REAL NOT NULL DEFAULT 0.0,
      gst_rate REAL NOT NULL DEFAULT 0.0,
      tax_amount REAL NOT NULL DEFAULT 0.0,
      discount_amount REAL NOT NULL DEFAULT 0.0,
      total_price REAL NOT NULL,
      cost_price REAL NOT NULL DEFAULT 0.0,
      FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT ON UPDATE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES stock_batches(batch_id) ON DELETE SET NULL ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inventory_movements (
      movement_id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      batch_id INTEGER,
      movement_type TEXT NOT NULL CHECK(movement_type IN ('STOCK_ADDED','STOCK_SOLD','STOCK_ADJUSTED','STOCK_DAMAGED','STOCK_EXPIRED','STOCK_RETURNED')),
      quantity_changed REAL NOT NULL,
      balance_quantity REAL NOT NULL,
      reference_id TEXT DEFAULT '',
      user_id INTEGER,
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES stock_batches(batch_id) ON DELETE SET NULL ON UPDATE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      expense_id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      expense_date TEXT NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('Cash', 'UPI', 'Card', 'Bank Transfer')) DEFAULT 'Cash',
      description TEXT DEFAULT '',
      user_id INTEGER,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_type TEXT NOT NULL CHECK(reference_type IN ('SALE', 'PURCHASE', 'CREDIT_COLLECTION')) DEFAULT 'SALE',
      reference_id TEXT DEFAULT '',
      sale_id INTEGER,
      purchase_id INTEGER,
      customer_id INTEGER,
      supplier_id INTEGER,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar')) DEFAULT 'Cash',
      amount_paid REAL NOT NULL CHECK(amount_paid >= 0),
      payment_date TEXT NOT NULL,
      payment_reference TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('Success', 'Failed', 'Refunded')) DEFAULT 'Success',
      is_demo INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL ON UPDATE CASCADE,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE SET NULL ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customer_credits (
      credit_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      sale_id INTEGER,
      transaction_type TEXT NOT NULL CHECK(transaction_type IN ('CREDIT_GIVEN', 'PAYMENT_RECEIVED')),
      amount REAL NOT NULL CHECK(amount > 0),
      balance_after REAL NOT NULL DEFAULT 0.0,
      payment_method TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE SET NULL ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRY', 'CREDIT_DUE', 'SYSTEM')) DEFAULT 'SYSTEM',
      severity TEXT NOT NULL CHECK(severity IN ('critical', 'warning', 'info')) DEFAULT 'info',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      related_entity TEXT DEFAULT '',
      related_id INTEGER,
      is_read INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

function makeRunner(sqliteConn, mysqlConn) {
  if (engine === 'mysql') {
    return {
      async query(sql, params = []) {
        const [rows] = await mysqlConn.execute(sql, params);
        return rows;
      },
      async get(sql, params = []) {
        const [rows] = await mysqlConn.execute(sql, params);
        return rows[0] || null;
      },
      async run(sql, params = []) {
        const [result] = await mysqlConn.execute(sql, params);
        return { insertId: Number(result.insertId || 0), changes: Number(result.affectedRows || 0) };
      },
    };
  }
  return {
    async query(sql, params = []) {
      const stmt = sqliteConn.prepare(sql);
      return stmt.all(...params);
    },
    async get(sql, params = []) {
      const stmt = sqliteConn.prepare(sql);
      return stmt.get(...params) || null;
    },
    async run(sql, params = []) {
      const stmt = sqliteConn.prepare(sql);
      const res = stmt.run(...params);
      return { insertId: Number(res.lastInsertRowid || 0), changes: Number(res.changes || 0) };
    },
  };
}

export const db = {
  getEngine() {
    return engine;
  },
  async query(sql, params = []) {
    return makeRunner(sqliteDb, pool).query(sql, params);
  },
  async get(sql, params = []) {
    return makeRunner(sqliteDb, pool).get(sql, params);
  },
  async run(sql, params = []) {
    return makeRunner(sqliteDb, pool).run(sql, params);
  },
  async transaction(callback) {
    if (engine === 'mysql') {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const tx = makeRunner(null, conn);
        const result = await callback(tx);
        await conn.commit();
        return result;
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } else {
      sqliteDb.exec('BEGIN IMMEDIATE');
      try {
        const tx = makeRunner(sqliteDb, null);
        const result = await callback(tx);
        sqliteDb.exec('COMMIT');
        return result;
      } catch (err) {
        sqliteDb.exec('ROLLBACK');
        throw err;
      }
    }
  },
};

export async function seedInitialStoreData(includeDemoData = true) {
  const now = getISTDateTime();

  // 1. Ensure Default Admin ("Anand Mohod") exists via secure bcrypt hashing
  const existingAdmins = await db.query("SELECT user_id, username FROM users WHERE role = 'Admin'");
  if (existingAdmins.length === 0) {
    const adminName = process.env.DEFAULT_ADMIN_NAME || 'Anand Mohod';
    const adminUsername = process.env.DEFAULT_ADMIN_USERNAME || 'Anand Mohod';
    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@adityaprovisions.local';
    const adminPasswordHash = process.env.DEFAULT_ADMIN_PASSWORD
      ? hashPassword(process.env.DEFAULT_ADMIN_PASSWORD)
      : process.env.DEFAULT_ADMIN_PASSWORD_HASH || INITIAL_ADMIN_BCRYPT_HASH;

    await db.run(
      `INSERT INTO users (username, email, password_hash, full_name, role, phone, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Admin', '', 'Active', ?, ?)`,
      [adminUsername, adminEmail, adminPasswordHash, adminName, now, now]
    );
  }

  // 2. Ensure store_settings row 1 exists
  const existingSettings = await db.get('SELECT * FROM store_settings WHERE setting_id = 1');
  if (!existingSettings) {
    await db.run(
      `INSERT INTO store_settings (
        setting_id, store_name, application_name, store_type, store_logo, address, phone, email, gstin,
        opening_time, closing_time, country, currency, currency_symbol, language, timezone, date_format, time_format,
        invoice_prefix, invoice_footer, gst_enabled, default_gst_rate, enabled_payment_methods,
        low_stock_threshold, expiry_alert_days, demo_initialized
      ) VALUES (1, 'ADITYA PROVISIONS', 'Aditya Provisions – Store Management', 'Grocery & Provision Store', '', '', '', '', '',
        '08:00 AM', '10:00 PM', 'India', 'INR', '₹', 'English', 'Asia/Kolkata', 'DD-MM-YYYY', '12-hour',
        'AP', 'Thank you for shopping at Aditya Provisions! Visit again.', 1, 5.0,
        '["Cash","UPI","Card","Bank Transfer","Credit / Udhaar"]', 10, 30, 0)`
    );
  }

  // 3. Ensure core grocery categories exist
  const categories = [
    ['Rice & Grains', 'Basmati, Kolam, Poha, Wheat Flour & Grains', 0, 'Package', '#15803D'],
    ['Pulses & Dals', 'Toor Dal, Moong Dal, Chana Dal, Rajma & Pulses', 0, 'Layers', '#16A34A'],
    ['Edible Oils', 'Sunflower Oil, Soybean Oil, Mustard Oil & Groundnut Oil', 5, 'Droplets', '#D97706'],
    ['Spices & Masalas', 'Turmeric, Red Chilli, Garam Masala, Coriander & Cumin Seeds', 5, 'Flame', '#B45309'],
    ['Biscuits & Snacks', 'Parle-G, Good Day, Marie Gold, Kurkure & Chips', 12, 'Cookie', '#EA580C'],
    ['Beverages', 'Tea Powder, Coffee, Fruit Juices & Cold Drinks', 12, 'Coffee', '#0284C7'],
    ['Dairy Products', 'Milk, Butter, Cheese, Ghee, Paneer & Curd', 5, 'Milk', '#2563EB'],
    ['Personal Care', 'Soaps, Shampoos, Toothpaste, Hair Oil & Handwash', 18, 'Sparkles', '#7C3AED'],
    ['Household Products', 'Detergent Powder, Dishwash Bar, Floor & Toilet Cleaners, Bags', 18, 'SprayCan', '#0D9488'],
    ['Packaged Foods', 'Noodles, Pasta, Sauces, Jams & Ready Mixes', 12, 'Box', '#DB2777'],
    ['Sugar & Salt', 'Sugar, Jaggery, Iodized Salt & Rock Salt', 5, 'Package', '#4F46E5'],
    ['Dry Fruits', 'Almonds, Cashews, Raisins & Pistachios', 12, 'Apple', '#9333EA'],
    ['Other Grocery Items', 'Matches, Incense, Stationery & Daily Essentials', 5, 'ShoppingBag', '#475569'],
  ];
  for (const [name, desc, gst, icon, color] of categories) {
    const exists = await db.get('SELECT category_id FROM categories WHERE category_name = ?', [name]);
    if (!exists) {
      await db.run(
        `INSERT INTO categories (category_name, description, default_gst_rate, icon_name, color_code, status, is_demo)
         VALUES (?, ?, ?, ?, ?, 'Active', 0)`,
        [name, desc, gst, icon, color]
      );
    }
  }

  // 4. Seed demo data ONLY ONCE unless explicitly requested later via Demo Data Management
  const currentSettings = await db.get('SELECT demo_initialized FROM store_settings WHERE setting_id = 1');
  if (includeDemoData && Number(currentSettings?.demo_initialized || 0) === 0) {
    await seedDemoDataset(db, getISTDate, getISTDateTime, addDaysIST);
    await db.run('UPDATE store_settings SET demo_initialized = 1 WHERE setting_id = 1');
  }
}

async function ensureSqliteMigrations(dbConn) {
  const tablesWithDemo = [
    'categories',
    'suppliers',
    'products',
    'customers',
    'purchases',
    'stock_batches',
    'sales',
    'inventory_movements',
    'expenses',
    'payments',
    'customer_credits',
    'notifications',
  ];
  for (const tbl of tablesWithDemo) {
    const cols = dbConn.prepare(`PRAGMA table_info(${tbl})`).all();
    if (!cols.some((c) => c.name === 'is_demo')) {
      dbConn.exec(`ALTER TABLE ${tbl} ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0`);
    }
  }
  const settingsCols = dbConn.prepare('PRAGMA table_info(store_settings)').all();
  if (!settingsCols.some((c) => c.name === 'demo_initialized')) {
    dbConn.exec('ALTER TABLE store_settings ADD COLUMN demo_initialized INTEGER NOT NULL DEFAULT 0');
  }
}

export async function initDatabase() {
  const tryMysql = process.env.USE_MYSQL === 'true' || Boolean(process.env.DB_PASSWORD);
  if (tryMysql) {
    try {
      const conn = await pool.getConnection();
      await conn.ping();
      conn.release();
      engine = 'mysql';
      console.log('[DB] Connected to MySQL 8.0+ database');
      await seedInitialStoreData(true);
      return engine;
    } catch (err) {
      console.warn('[DB] MySQL unavailable, falling back to local SQLite persistence:', err.message);
    }
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const { DatabaseSync } = await import('node:sqlite');
  sqliteDb = new DatabaseSync(SQLITE_PATH);
  createSqliteSchema(sqliteDb);
  await ensureSqliteMigrations(sqliteDb);
  engine = 'sqlite';
  console.log(`[DB] Connected to SQLite relational database at ${SQLITE_PATH}`);
  await seedInitialStoreData(true);
  return engine;
}
