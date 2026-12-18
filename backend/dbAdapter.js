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
import { pool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const SQLITE_PATH = path.join(DATA_DIR, 'aditya_provisions.sqlite');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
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

function createSqliteSchema(db) {
  db.exec(`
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

export async function seedInitialStoreData(includeSampleCatalog = true) {
  const existingUsers = await db.query('SELECT user_id FROM users LIMIT 1');
  if (existingUsers.length === 0) {
    const now = getISTDateTime();
    await db.run(
      `INSERT INTO users (username, email, password_hash, full_name, role, phone, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'Active', ?, ?)`,
      ['admin', 'admin@adityaprovisions.local', hashPassword('admin123'), 'Store Administrator', 'Admin', '', now, now]
    );
    await db.run(
      `INSERT INTO users (username, email, password_hash, full_name, role, phone, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'Active', ?, ?)`,
      ['staff', 'staff@adityaprovisions.local', hashPassword('staff123'), 'Counter Staff', 'Staff', '', now, now]
    );
  }

  const existingSettings = await db.get('SELECT setting_id FROM store_settings WHERE setting_id = 1');
  if (!existingSettings) {
    await db.run(
      `INSERT INTO store_settings (
        setting_id, store_name, application_name, store_type, store_logo, address, phone, email, gstin,
        opening_time, closing_time, country, currency, currency_symbol, language, timezone, date_format, time_format,
        invoice_prefix, invoice_footer, gst_enabled, default_gst_rate, enabled_payment_methods, low_stock_threshold, expiry_alert_days
      ) VALUES (1, 'ADITYA PROVISIONS', 'Aditya Provisions – Store Management', 'Grocery & Provision Store', '', '', '', '', '',
        '08:00 AM', '10:00 PM', 'India', 'INR', '₹', 'English', 'Asia/Kolkata', 'DD-MM-YYYY', '12-hour',
        'AP', 'Thank you for shopping at Aditya Provisions! Visit again.', 1, 5.0,
        '["Cash","UPI","Card","Bank Transfer","Credit / Udhaar"]', 10, 30)`
    );
  }

  const existingCats = await db.query('SELECT category_id FROM categories LIMIT 1');
  if (existingCats.length === 0) {
    const categories = [
      ['Rice & Grains', 'Basmati, Sona Masoori, Poha, Wheat & Millets', 0, 'Package', '#15803D'],
      ['Pulses & Dals', 'Toor Dal, Moong Dal, Chana Dal, Rajma & Kabuli Chana', 0, 'Layers', '#16A34A'],
      ['Edible Oils', 'Mustard Oil, Groundnut Oil, Sunflower Oil & Ghee', 5, 'Droplets', '#D97706'],
      ['Spices & Masalas', 'Turmeric, Chilli, Coriander, Garam Masala & Whole Spices', 5, 'Flame', '#B45309'],
      ['Biscuits & Snacks', 'Biscuits, Namkeen, Bhujia, Chips & Wafers', 12, 'Cookie', '#EA580C'],
      ['Beverages', 'Tea, Coffee, Fruit Juices, Health Drinks & Water', 12, 'Coffee', '#0284C7'],
      ['Dairy Products', 'Milk, Curd, Paneer, Butter & Cheese', 5, 'Milk', '#2563EB'],
      ['Personal Care', 'Soaps, Shampoos, Toothpaste & Hair Oils', 18, 'Sparkles', '#7C3AED'],
      ['Home Cleaning', 'Detergents, Dishwash, Floor Cleaners & Phenyl', 18, 'SprayCan', '#0D9488'],
      ['Packaged Foods', 'Noodles, Pasta, Sauces, Jams & Ready Mixes', 12, 'Box', '#DB2777'],
      ['Sugar & Salt', 'Sugar, Jaggery, Iodized Salt & Rock Salt', 5, 'Package', '#4F46E5'],
      ['Dry Fruits', 'Almonds, Cashews, Raisins & Pistachios', 12, 'Apple', '#9333EA'],
      ['Other Grocery Items', 'Matches, Incense, Stationery & Daily Essentials', 5, 'ShoppingBag', '#475569'],
    ];
    for (const [name, desc, gst, icon, color] of categories) {
      await db.run(
        `INSERT INTO categories (category_name, description, default_gst_rate, icon_name, color_code, status)
         VALUES (?, ?, ?, ?, ?, 'Active')`,
        [name, desc, gst, icon, color]
      );
    }
  }

  if (!includeSampleCatalog) return;

  const existingSup = await db.query('SELECT supplier_id FROM suppliers LIMIT 1');
  if (existingSup.length === 0) {
    const suppliers = [
      ['Mahalaxmi Agro Traders', 'Ramesh Gupta', '+91 98200 11001', 'orders@mahalaxmiagro.example', 'APMC Grain Market Yard', 'Pune', '', 0, 2],
      ['Shree Ganesh Oil & Spice Depot', 'Suresh Agarwal', '+91 98200 11002', 'sales@ganeshoils.example', 'Wholesale Kirana Mandi', 'Nagpur', '', 0, 3],
      ['Nandini Dairy & Fresh Supplies', 'Prakash Kulkarni', '+91 98200 11003', 'dispatch@nandinifresh.example', 'Dairy Cooperative Road', 'Pune', '', 0, 1],
      ['Bharat FMCG Distributors', 'Vikram Mehta', '+91 98200 11004', 'billing@bharatfmcg.example', 'Industrial Estate Phase 2', 'Mumbai', '', 0, 3],
    ];
    for (const s of suppliers) {
      await db.run(
        `INSERT INTO suppliers (supplier_name, contact_person, phone, email, address, city, gstin, outstanding_balance, lead_time_days, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')`,
        s
      );
    }
  }

  const existingProducts = await db.query('SELECT product_id FROM products LIMIT 1');
  if (existingProducts.length === 0) {
    const today = getISTDate();
    const expSoon3 = addDaysIST(3);
    const expSoon10 = addDaysIST(10);
    const expSoon22 = addDaysIST(22);
    const expLong = addDaysIST(240);

    const catRows = await db.query('SELECT category_id, category_name FROM categories');
    const catMap = Object.fromEntries(catRows.map((c) => [c.category_name, c.category_id]));
    const supRows = await db.query('SELECT supplier_id, supplier_name FROM suppliers');
    const supMap = Object.fromEntries(supRows.map((s) => [s.supplier_name, s.supplier_id]));

    const products = [
      ['AP-101', '8901058001011', 'India Gate Classic Basmati Rice (5 kg)', 'India Gate', catMap['Rice & Grains'] || 1, supMap['Mahalaxmi Agro Traders'] || 1, 'packet', 465, 540, 595, 0, 28, 10, today, expLong, 'B-RICE-01'],
      ['AP-102', '8901058001028', 'Sona Masoori Raw Rice (1 kg)', 'Royal Harvest', catMap['Rice & Grains'] || 1, supMap['Mahalaxmi Agro Traders'] || 1, 'kg', 54, 68, 75, 0, 65, 20, today, expLong, 'B-RICE-02'],
      ['AP-103', '8901058001035', 'Tata Sampann Unpolished Toor Dal (1 kg)', 'Tata Sampann', catMap['Pulses & Dals'] || 2, supMap['Mahalaxmi Agro Traders'] || 1, 'packet', 142, 168, 185, 0, 8, 15, today, expLong, 'B-DAL-01'],
      ['AP-104', '8901058001042', 'Fortune Kachi Ghani Mustard Oil (1 L)', 'Fortune', catMap['Edible Oils'] || 3, supMap['Shree Ganesh Oil & Spice Depot'] || 2, 'bottle', 132, 155, 175, 5, 34, 12, today, expLong, 'B-OIL-01'],
      ['AP-105', '8901058001059', 'Everest Haldi / Turmeric Powder (200 g)', 'Everest', catMap['Spices & Masalas'] || 4, supMap['Shree Ganesh Oil & Spice Depot'] || 2, 'packet', 46, 62, 68, 5, 42, 15, today, expLong, 'B-SPC-01'],
      ['AP-106', '8901058001066', 'Amul Taaza Toned Milk (1 L)', 'Amul', catMap['Dairy Products'] || 7, supMap['Nandini Dairy & Fresh Supplies'] || 3, 'pcs', 62, 72, 74, 5, 9, 20, today, expSoon3, 'B-MLK-01'],
      ['AP-107', '8901058001073', 'Amul Fresh Paneer Block (200 g)', 'Amul', catMap['Dairy Products'] || 7, supMap['Nandini Dairy & Fresh Supplies'] || 3, 'packet', 78, 95, 100, 5, 14, 10, today, expSoon10, 'B-PNR-01'],
      ['AP-108', '8901058001080', 'Parle-G Gold Biscuits Family Pack (800 g)', 'Parle', catMap['Biscuits & Snacks'] || 5, supMap['Bharat FMCG Distributors'] || 4, 'packet', 72, 90, 95, 12, 48, 15, today, expSoon22, 'B-BIS-01'],
      ['AP-109', '8901058001097', 'Tata Tea Gold Leaf (500 g)', 'Tata Tea', catMap['Beverages'] || 6, supMap['Bharat FMCG Distributors'] || 4, 'packet', 225, 275, 295, 5, 22, 10, today, expLong, 'B-TEA-01'],
      ['AP-110', '8901058001103', 'Tata Iodized Salt (1 kg)', 'Tata', catMap['Sugar & Salt'] || 11, supMap['Bharat FMCG Distributors'] || 4, 'packet', 21, 28, 28, 0, 75, 25, today, expLong, 'B-SLT-01'],
      ['AP-111', '8901058001110', 'Surf Excel Easy Wash Detergent (1 kg)', 'Surf Excel', catMap['Home Cleaning'] || 9, supMap['Bharat FMCG Distributors'] || 4, 'packet', 110, 138, 145, 18, 6, 12, today, expLong, 'B-CLN-01'],
      ['AP-112', '8901058001127', 'Colgate Strong Teeth Toothpaste (200 g)', 'Colgate', catMap['Personal Care'] || 8, supMap['Bharat FMCG Distributors'] || 4, 'pcs', 92, 118, 125, 18, 30, 10, today, expLong, 'B-PRC-01'],
      ['AP-113', '8901058001134', 'California Whole Almonds (250 g)', 'Aditya Gold', catMap['Dry Fruits'] || 12, supMap['Mahalaxmi Agro Traders'] || 1, 'packet', 195, 260, 290, 12, 18, 8, today, expLong, 'B-DRY-01'],
      ['AP-114', '8901058001141', 'Maggi 2-Minute Masala Noodles (12-Pack)', 'Nestle', catMap['Packaged Foods'] || 10, supMap['Bharat FMCG Distributors'] || 4, 'pack', 138, 168, 180, 12, 26, 10, today, expLong, 'B-PKG-01'],
    ];

    for (const p of products) {
      const qty = p[11];
      const minStock = p[12];
      const status = qty === 0 ? 'Out of Stock' : qty <= minStock ? 'Low Stock' : 'In Stock';
      const ins = await db.run(
        `INSERT INTO products (
          sku, barcode, product_name, brand, category_id, supplier_id, unit,
          purchase_price, selling_price, mrp, gst_rate, quantity, min_stock,
          manufacturing_date, expiry_date, batch_number, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...p, status]
      );
      await db.run(
        `INSERT INTO stock_batches (product_id, batch_number, quantity_received, quantity_remaining, purchase_price, manufacturing_date, expiry_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [ins.insertId, p[15], qty, qty, p[7], p[13], p[14]]
      );
      await db.run(
        `INSERT INTO inventory_movements (product_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
         VALUES (?, 'STOCK_ADDED', ?, ?, ?, 1, 'Opening store stock')`,
        [ins.insertId, qty, qty, `OPEN-${p[0]}`]
      );
    }

    // Seed sample customers
    await db.run(
      `INSERT INTO customers (customer_name, mobile, email, address, total_purchases, total_payments, outstanding_balance, loyalty_points)
       VALUES (?, ?, ?, ?, 0, 0, 0, 0)`,
      ['Rajesh Sharma', '9876543210', '', 'Shastri Nagar', ]
    );
    await db.run(
      `INSERT INTO customers (customer_name, mobile, email, address, total_purchases, total_payments, outstanding_balance, loyalty_points)
       VALUES (?, ?, ?, ?, 0, 0, 0, 0)`,
      ['Priya Deshmukh', '9876543211', '', 'Tilak Road']
    );
    await db.run(
      `INSERT INTO customers (customer_name, mobile, email, address, total_purchases, total_payments, outstanding_balance, loyalty_points)
       VALUES (?, ?, ?, ?, 0, 0, 0, 0)`,
      ['Anil Verma', '9876543212', '', 'Station Road']
    );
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
  engine = 'sqlite';
  console.log(`[DB] Connected to SQLite relational database at ${SQLITE_PATH}`);
  await seedInitialStoreData(true);
  return engine;
}
