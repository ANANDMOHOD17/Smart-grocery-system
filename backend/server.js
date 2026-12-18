/**
 * ADITYA PROVISIONS – Smart Store Management System
 * Express REST API Server backed by MySQL 8.0+ / SQLite (node:sqlite)
 */

import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  db,
  initDatabase,
  seedInitialStoreData,
  hashPassword,
  verifyPassword,
  getISTDate,
  getISTDateTime,
  addDaysIST,
} from './dbAdapter.js';
import {
  seedDemoDataset,
  getDemoStatus,
  clearDemoTransactionsOnly,
  resetDemoDataSafely,
} from './demoSeed.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const TOKEN_SECRET = process.env.JWT_SECRET || 'aditya_provisions_local_secret_key_change_in_prod';
const ALLOWED_ORIGINS = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});
app.use(
  cors(
    ALLOWED_ORIGINS?.length
      ? { origin: ALLOWED_ORIGINS, credentials: false }
      : undefined
  )
);
app.use(express.json({ limit: '5mb' }));

// Sliding-window rate limit for auth endpoints
const authAttempts = new Map();
function authRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (authAttempts.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 30) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes and try again.' });
  }
  recent.push(now);
  authAttempts.set(ip, recent);
  next();
}

// -----------------------------------------------------------------------------
// AUTH HELPERS (HMAC-SHA256 Signed Stateless Token)
// -----------------------------------------------------------------------------

function signToken(payload, rememberMe = false) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + ttlMs })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  try {
    const [header, body, sig] = token.split('.');
    if (!header || !body || !sig) return null;
    const expected = crypto
      .createHmac('sha256', TOKEN_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');
    if (sig !== expected) return null;
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const user = await db.get(
    'SELECT user_id, username, email, full_name, role, phone, status FROM users WHERE user_id = ?',
    [decoded.user_id]
  );
  if (!user || user.status !== 'Active') {
    return res.status(401).json({ error: 'Account is inactive or no longer exists.' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin permission required for this action.' });
  }
  next();
}

function computeProductStatus(quantity, minStock, existingStatus) {
  if (existingStatus === 'Discontinued') return 'Discontinued';
  if (Number(quantity) <= 0) return 'Out of Stock';
  if (Number(quantity) <= Number(minStock)) return 'Low Stock';
  return 'In Stock';
}

function daysBetweenDates(dateA, dateB) {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.ceil((a - b) / 86400000);
}

async function syncStoreNotifications() {
  const settings = await db.get('SELECT low_stock_threshold, expiry_alert_days FROM store_settings WHERE setting_id = 1');
  const expiryDays = Number(settings?.expiry_alert_days ?? 30);
  const today = getISTDate();

  const products = await db.query(
    `SELECT product_id, product_name, quantity, min_stock, expiry_date, status
     FROM products WHERE status <> 'Discontinued'`
  );

  // Refresh dynamic alert notifications without erasing read state for unchanged alerts
  const existing = await db.query(
    "SELECT notification_id, type, related_id, is_read FROM notifications WHERE type IN ('LOW_STOCK','OUT_OF_STOCK','EXPIRY')"
  );
  const readMap = new Map(existing.map((n) => [`${n.type}:${n.related_id}`, n.is_read]));

  await db.run("DELETE FROM notifications WHERE type IN ('LOW_STOCK','OUT_OF_STOCK','EXPIRY')");

  for (const p of products) {
    if (Number(p.quantity) <= 0) {
      const isRead = readMap.get(`OUT_OF_STOCK:${p.product_id}`) || 0;
      await db.run(
        `INSERT INTO notifications (type, severity, title, message, related_entity, related_id, is_read)
         VALUES ('OUT_OF_STOCK', 'critical', ?, ?, 'product', ?, ?)`,
        [`Out of Stock: ${p.product_name}`, `${p.product_name} has 0 stock remaining.`, p.product_id, isRead]
      );
    } else if (Number(p.quantity) <= Number(p.min_stock)) {
      const isRead = readMap.get(`LOW_STOCK:${p.product_id}`) || 0;
      await db.run(
        `INSERT INTO notifications (type, severity, title, message, related_entity, related_id, is_read)
         VALUES ('LOW_STOCK', 'warning', ?, ?, 'product', ?, ?)`,
        [
          `Low Stock: ${p.product_name}`,
          `${p.product_name} is at ${p.quantity} (min ${p.min_stock}).`,
          p.product_id,
          isRead,
        ]
      );
    }

    if (p.expiry_date && Number(p.quantity) > 0) {
      const daysLeft = daysBetweenDates(p.expiry_date, today);
      if (daysLeft <= expiryDays) {
        const isRead = readMap.get(`EXPIRY:${p.product_id}`) || 0;
        const severity = daysLeft <= 7 ? 'critical' : 'warning';
        const msg =
          daysLeft < 0
            ? `${p.product_name} expired ${Math.abs(daysLeft)} day(s) ago (${p.expiry_date}).`
            : daysLeft === 0
            ? `${p.product_name} expires today (${p.expiry_date}).`
            : `${p.product_name} expires in ${daysLeft} day(s) (${p.expiry_date}).`;
        await db.run(
          `INSERT INTO notifications (type, severity, title, message, related_entity, related_id, is_read)
           VALUES ('EXPIRY', ?, ?, ?, 'product', ?, ?)`,
          [severity, daysLeft < 0 ? `Expired: ${p.product_name}` : `Expiring Soon: ${p.product_name}`, msg, p.product_id, isRead]
        );
      }
    }
  }
}

// -----------------------------------------------------------------------------
// HEALTH & PUBLIC STORE INFO
// -----------------------------------------------------------------------------

app.get('/api/health', async (req, res) => {
  res.json({
    status: 'online',
    store: 'ADITYA PROVISIONS',
    engine: db.getEngine(),
    ist_date: getISTDate(),
    ist_datetime: getISTDateTime(),
  });
});

app.get('/api/public/store', async (req, res) => {
  try {
    const settings = await db.get(
      'SELECT store_name, application_name, store_type, store_logo FROM store_settings WHERE setting_id = 1'
    );
    res.json(settings || { store_name: 'ADITYA PROVISIONS', application_name: 'Aditya Provisions – Store Management' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 1. AUTHENTICATION & USERS
// -----------------------------------------------------------------------------

app.post('/api/auth/login', authRateLimit, async (req, res) => {
  try {
    const { username, password, rememberMe } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }
    const user = await db.get('SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)', [
      username.trim(),
      username.trim(),
    ]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ error: 'This user account is inactive. Contact Admin.' });
    }

    const token = signToken({ user_id: user.user_id, role: user.role, username: user.username }, Boolean(rememberMe));
    const { password_hash: _ph, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const userRow = await db.get('SELECT * FROM users WHERE user_id = ?', [req.user.user_id]);
    if (!userRow || !verifyPassword(currentPassword, userRow.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    await db.run('UPDATE users SET password_hash = ?, updated_at = ? WHERE user_id = ?', [
      hashPassword(newPassword),
      getISTDateTime(),
      req.user.user_id,
    ]);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

app.get('/api/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await db.query(
      'SELECT user_id, username, email, full_name, role, phone, status, created_at FROM users ORDER BY user_id ASC'
    );
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { username, email, password, full_name, role, phone } = req.body;
    if (!username?.trim() || !email?.trim() || !password || !full_name?.trim()) {
      return res.status(400).json({ error: 'Username, email, full name, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const now = getISTDateTime();
    const resIns = await db.run(
      `INSERT INTO users (username, email, password_hash, full_name, role, phone, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'Active', ?, ?)`,
      [
        username.trim(),
        email.trim(),
        hashPassword(password),
        full_name.trim(),
        role === 'Admin' ? 'Admin' : 'Staff',
        phone || '',
        now,
        now,
      ]
    );
    const created = await db.get(
      'SELECT user_id, username, email, full_name, role, phone, status, created_at FROM users WHERE user_id = ?',
      [resIns.insertId]
    );
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message.includes('UNIQUE') ? 'Username or email already exists.' : err.message });
  }
});

app.put('/api/users/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM users WHERE user_id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'User not found.' });

    const { full_name, email, role, phone, status, password } = req.body;
    if (id === req.user.user_id && status === 'Inactive') {
      return res.status(400).json({ error: 'You cannot deactivate your own logged-in account.' });
    }

    const passwordHash = password && password.length >= 6 ? hashPassword(password) : existing.password_hash;
    await db.run(
      `UPDATE users SET full_name = ?, email = ?, role = ?, phone = ?, status = ?, password_hash = ?, updated_at = ?
       WHERE user_id = ?`,
      [
        full_name ?? existing.full_name,
        email ?? existing.email,
        role === 'Admin' || role === 'Staff' ? role : existing.role,
        phone ?? existing.phone,
        status === 'Active' || status === 'Inactive' ? status : existing.status,
        passwordHash,
        getISTDateTime(),
        id,
      ]
    );
    const updated = await db.get(
      'SELECT user_id, username, email, full_name, role, phone, status, created_at FROM users WHERE user_id = ?',
      [id]
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 2. STORE SETTINGS, BACKUP & RESTORE
// -----------------------------------------------------------------------------

app.get('/api/settings', requireAuth, async (req, res) => {
  try {
    const row = await db.get('SELECT * FROM store_settings WHERE setting_id = 1');
    if (row) {
      row.gst_enabled = Boolean(row.gst_enabled);
      try {
        row.enabled_payment_methods = JSON.parse(row.enabled_payment_methods || '[]');
      } catch {
        row.enabled_payment_methods = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar'];
      }
    }
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const current = await db.get('SELECT * FROM store_settings WHERE setting_id = 1');
    const body = req.body;
    const paymentMethodsJson = Array.isArray(body.enabled_payment_methods)
      ? JSON.stringify(body.enabled_payment_methods)
      : current.enabled_payment_methods;

    await db.run(
      `UPDATE store_settings SET
        store_name = ?, application_name = ?, store_type = ?, store_logo = ?,
        address = ?, phone = ?, email = ?, gstin = ?,
        opening_time = ?, closing_time = ?,
        invoice_prefix = ?, invoice_footer = ?,
        gst_enabled = ?, default_gst_rate = ?,
        enabled_payment_methods = ?, low_stock_threshold = ?, expiry_alert_days = ?,
        updated_at = ?
       WHERE setting_id = 1`,
      [
        body.store_name ?? current.store_name,
        body.application_name ?? current.application_name,
        body.store_type ?? current.store_type,
        body.store_logo ?? current.store_logo,
        body.address ?? current.address,
        body.phone ?? current.phone,
        body.email ?? current.email,
        body.gstin ?? current.gstin,
        body.opening_time ?? current.opening_time,
        body.closing_time ?? current.closing_time,
        body.invoice_prefix ?? current.invoice_prefix,
        body.invoice_footer ?? current.invoice_footer,
        body.gst_enabled === undefined ? current.gst_enabled : body.gst_enabled ? 1 : 0,
        Number(body.default_gst_rate ?? current.default_gst_rate),
        paymentMethodsJson,
        Number(body.low_stock_threshold ?? current.low_stock_threshold),
        Number(body.expiry_alert_days ?? current.expiry_alert_days),
        getISTDateTime(),
      ]
    );
    await syncStoreNotifications();
    const updated = await db.get('SELECT * FROM store_settings WHERE setting_id = 1');
    updated.gst_enabled = Boolean(updated.gst_enabled);
    updated.enabled_payment_methods = JSON.parse(updated.enabled_payment_methods || '[]');
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/admin/backup', requireAuth, requireAdmin, async (req, res) => {
  try {
    const tables = [
      'store_settings',
      'categories',
      'suppliers',
      'products',
      'stock_batches',
      'customers',
      'purchases',
      'purchase_items',
      'sales',
      'sale_items',
      'inventory_movements',
      'expenses',
      'payments',
      'customer_credits',
    ];
    const backup = { exported_at: getISTDateTime(), store: 'ADITYA PROVISIONS', data: {} };
    for (const t of tables) {
      backup.data[t] = await db.query(`SELECT * FROM ${t}`);
    }
    res.json(backup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/clear-data', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.transaction(async (tx) => {
      await tx.run('DELETE FROM notifications');
      await tx.run('DELETE FROM customer_credits');
      await tx.run('DELETE FROM payments');
      await tx.run('DELETE FROM inventory_movements');
      await tx.run('DELETE FROM sale_items');
      await tx.run('DELETE FROM sales');
      await tx.run('DELETE FROM stock_batches');
      await tx.run('DELETE FROM purchase_items');
      await tx.run('DELETE FROM purchases');
      await tx.run('DELETE FROM expenses');
      await tx.run('DELETE FROM products');
      await tx.run('DELETE FROM customers');
      await tx.run('DELETE FROM suppliers');
    });
    res.json({ message: 'Store catalog and transactions cleared. Ready for fresh entry.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/reseed', requireAuth, requireAdmin, async (req, res) => {
  try {
    await resetDemoDataSafely(db, getISTDate, getISTDateTime, addDaysIST);
    await syncStoreNotifications();
    res.json({ message: 'Demo store data reset cleanly without deleting genuine records.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 2B. DEMO DATA MANAGEMENT (Preserves Genuine Store Records)
// -----------------------------------------------------------------------------

app.get('/api/demo/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    res.json(await getDemoStatus(db));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/demo/load', requireAuth, requireAdmin, async (req, res) => {
  try {
    await seedDemoDataset(db, getISTDate, getISTDateTime, addDaysIST);
    await db.run('UPDATE store_settings SET demo_initialized = 1 WHERE setting_id = 1');
    await syncStoreNotifications();
    res.json({ message: 'Demo grocery data loaded.', status: await getDemoStatus(db) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/demo/reset', requireAuth, requireAdmin, async (req, res) => {
  try {
    await resetDemoDataSafely(db, getISTDate, getISTDateTime, addDaysIST);
    await syncStoreNotifications();
    res.json({ message: 'Demo data reset cleanly (genuine records preserved).', status: await getDemoStatus(db) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/demo/clear-transactions', requireAuth, requireAdmin, async (req, res) => {
  try {
    await clearDemoTransactionsOnly(db);
    await syncStoreNotifications();
    res.json({ message: 'Demo transactions cleared (catalog & genuine records preserved).', status: await getDemoStatus(db) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 3. CATEGORIES
// -----------------------------------------------------------------------------

app.get('/api/categories', requireAuth, async (req, res) => {
  try {
    const cats = await db.query(
      `SELECT c.*, COUNT(p.product_id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.category_id
       GROUP BY c.category_id
       ORDER BY c.category_id ASC`
    );
    res.json(cats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/categories', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { category_name, description, default_gst_rate, icon_name, color_code, status } = req.body;
    if (!category_name?.trim()) return res.status(400).json({ error: 'Category name is required.' });
    const ins = await db.run(
      `INSERT INTO categories (category_name, description, default_gst_rate, icon_name, color_code, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        category_name.trim(),
        description || '',
        Number(default_gst_rate ?? 5),
        icon_name || 'Layers',
        color_code || '#15803D',
        status || 'Active',
      ]
    );
    const created = await db.get('SELECT * FROM categories WHERE category_id = ?', [ins.insertId]);
    res.status(201).json({ ...created, product_count: 0 });
  } catch (err) {
    res.status(400).json({ error: err.message.includes('UNIQUE') ? 'Category already exists.' : err.message });
  }
});

app.put('/api/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM categories WHERE category_id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    const { category_name, description, default_gst_rate, icon_name, color_code, status } = req.body;
    await db.run(
      `UPDATE categories SET category_name = ?, description = ?, default_gst_rate = ?, icon_name = ?, color_code = ?, status = ?
       WHERE category_id = ?`,
      [
        category_name ?? existing.category_name,
        description ?? existing.description,
        Number(default_gst_rate ?? existing.default_gst_rate),
        icon_name ?? existing.icon_name,
        color_code ?? existing.color_code,
        status ?? existing.status,
        id,
      ]
    );
    const updated = await db.get('SELECT * FROM categories WHERE category_id = ?', [id]);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const linked = await db.get('SELECT product_id FROM products WHERE category_id = ? LIMIT 1', [id]);
    if (linked) {
      return res.status(400).json({ error: 'Cannot delete category with assigned products.' });
    }
    await db.run('DELETE FROM categories WHERE category_id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 4. SUPPLIERS
// -----------------------------------------------------------------------------

app.get('/api/suppliers', requireAuth, async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT s.*, COALESCE(SUM(p.total_amount), 0) AS total_purchases_amount, COUNT(p.purchase_id) AS purchase_count
       FROM suppliers s
       LEFT JOIN purchases p ON p.supplier_id = s.supplier_id
       GROUP BY s.supplier_id
       ORDER BY s.supplier_id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/suppliers', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { supplier_name, contact_person, phone, email, address, city, gstin, lead_time_days, status } = req.body;
    if (!supplier_name?.trim() || !phone?.trim()) {
      return res.status(400).json({ error: 'Supplier name and phone number are required.' });
    }
    const ins = await db.run(
      `INSERT INTO suppliers (supplier_name, contact_person, phone, email, address, city, gstin, lead_time_days, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        supplier_name.trim(),
        contact_person || '',
        phone.trim(),
        email || '',
        address || '',
        city || '',
        gstin || '',
        Number(lead_time_days || 2),
        status || 'Active',
      ]
    );
    const created = await db.get('SELECT * FROM suppliers WHERE supplier_id = ?', [ins.insertId]);
    res.status(201).json({ ...created, total_purchases_amount: 0, purchase_count: 0 });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/suppliers/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM suppliers WHERE supplier_id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Supplier not found.' });
    const b = req.body;
    await db.run(
      `UPDATE suppliers SET supplier_name = ?, contact_person = ?, phone = ?, email = ?, address = ?, city = ?, gstin = ?, lead_time_days = ?, status = ?
       WHERE supplier_id = ?`,
      [
        b.supplier_name ?? existing.supplier_name,
        b.contact_person ?? existing.contact_person,
        b.phone ?? existing.phone,
        b.email ?? existing.email,
        b.address ?? existing.address,
        b.city ?? existing.city,
        b.gstin ?? existing.gstin,
        Number(b.lead_time_days ?? existing.lead_time_days),
        b.status ?? existing.status,
        id,
      ]
    );
    const updated = await db.get('SELECT * FROM suppliers WHERE supplier_id = ?', [id]);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/suppliers/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const linkedProd = await db.get('SELECT product_id FROM products WHERE supplier_id = ? LIMIT 1', [id]);
    const linkedPur = await db.get('SELECT purchase_id FROM purchases WHERE supplier_id = ? LIMIT 1', [id]);
    if (linkedProd || linkedPur) {
      return res.status(400).json({ error: 'Cannot delete supplier linked to existing products or purchase orders.' });
    }
    await db.run('DELETE FROM suppliers WHERE supplier_id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/suppliers/:id/pay', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const amount = Number(req.body.amount || 0);
    const paymentMethod = req.body.payment_method || 'Bank Transfer';
    if (amount <= 0) return res.status(400).json({ error: 'Payment amount must be greater than zero.' });

    const result = await db.transaction(async (tx) => {
      const sup = await tx.get('SELECT * FROM suppliers WHERE supplier_id = ?', [id]);
      if (!sup) throw new Error('Supplier not found.');
      const payAmt = Math.min(amount, Number(sup.outstanding_balance));
      if (payAmt <= 0) throw new Error('Supplier has no pending balance.');

      await tx.run('UPDATE suppliers SET outstanding_balance = outstanding_balance - ? WHERE supplier_id = ?', [
        payAmt,
        id,
      ]);
      await tx.run(
        `INSERT INTO payments (reference_type, reference_id, supplier_id, payment_method, amount_paid, payment_date, payment_reference, notes, status)
         VALUES ('PURCHASE', ?, ?, ?, ?, ?, ?, ?, 'Success')`,
        [
          `SUP-${id}`,
          id,
          paymentMethod,
          payAmt,
          getISTDateTime(),
          req.body.payment_reference || `SUPPAY-${Date.now().toString().slice(-6)}`,
          req.body.notes || 'Supplier dues settlement',
        ]
      );

      // Allocate across unpaid/partial purchases FIFO
      let remaining = payAmt;
      const openPurchases = await tx.query(
        "SELECT * FROM purchases WHERE supplier_id = ? AND payment_status <> 'Paid' ORDER BY purchase_date ASC",
        [id]
      );
      for (const p of openPurchases) {
        if (remaining <= 0) break;
        const due = Number((p.total_amount - p.amount_paid).toFixed(2));
        const apply = Math.min(remaining, due);
        const newPaid = Number((p.amount_paid + apply).toFixed(2));
        const newStatus = newPaid >= p.total_amount - 0.01 ? 'Paid' : 'Partial';
        await tx.run('UPDATE purchases SET amount_paid = ?, payment_status = ? WHERE purchase_id = ?', [
          newPaid,
          newStatus,
          p.purchase_id,
        ]);
        remaining = Number((remaining - apply).toFixed(2));
      }

      return await tx.get('SELECT * FROM suppliers WHERE supplier_id = ?', [id]);
    });

    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 5. PRODUCTS & CSV IMPORT
// -----------------------------------------------------------------------------

app.get('/api/products', requireAuth, async (req, res) => {
  try {
    const today = getISTDate();
    const rows = await db.query(
      `SELECT p.*, c.category_name, s.supplier_name
       FROM products p
       JOIN categories c ON p.category_id = c.category_id
       JOIN suppliers s ON p.supplier_id = s.supplier_id
       ORDER BY p.product_id DESC`
    );
    const enriched = rows.map((p) => {
      const daysRemaining = p.expiry_date ? daysBetweenDates(p.expiry_date, today) : null;
      return {
        ...p,
        is_expired: daysRemaining !== null && daysRemaining < 0,
        days_remaining: daysRemaining,
      };
    });
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', requireAuth, requireAdmin, async (req, res) => {
  try {
    const b = req.body;
    if (!b.sku?.trim() || !b.product_name?.trim() || !b.category_id || !b.supplier_id) {
      return res.status(400).json({ error: 'SKU, Product Name, Category, and Supplier are required.' });
    }
    const purchasePrice = Number(b.purchase_price);
    const sellingPrice = Number(b.selling_price);
    const mrp = Number(b.mrp ?? sellingPrice);
    const qty = Number(b.quantity ?? 0);
    const minStock = Number(b.min_stock ?? 10);

    if (Number.isNaN(purchasePrice) || purchasePrice < 0 || Number.isNaN(sellingPrice) || sellingPrice < 0) {
      return res.status(400).json({ error: 'Purchase price and selling price must be non-negative numbers.' });
    }
    if (qty < 0 || minStock < 0) {
      return res.status(400).json({ error: 'Stock quantity and minimum stock cannot be negative.' });
    }

    const dupSku = await db.get('SELECT product_id FROM products WHERE LOWER(sku) = LOWER(?)', [b.sku.trim()]);
    if (dupSku) return res.status(409).json({ error: `Duplicate SKU "${b.sku.trim()}" already exists.` });

    if (b.barcode?.trim()) {
      const dupBar = await db.get('SELECT product_id FROM products WHERE barcode = ?', [b.barcode.trim()]);
      if (dupBar) return res.status(409).json({ error: `Duplicate barcode "${b.barcode.trim()}" already exists.` });
    }

    const created = await db.transaction(async (tx) => {
      const now = getISTDateTime();
      const status = computeProductStatus(qty, minStock, b.status);
      const ins = await tx.run(
        `INSERT INTO products (
          sku, barcode, product_name, brand, image_url, category_id, supplier_id, unit,
          purchase_price, selling_price, mrp, gst_rate, quantity, min_stock,
          manufacturing_date, expiry_date, batch_number, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.sku.trim().toUpperCase(),
          b.barcode?.trim() || null,
          b.product_name.trim(),
          b.brand?.trim() || '',
          b.image_url?.trim() || '',
          Number(b.category_id),
          Number(b.supplier_id),
          b.unit || 'pcs',
          purchasePrice,
          sellingPrice,
          mrp,
          Number(b.gst_rate ?? 0),
          qty,
          minStock,
          b.manufacturing_date || null,
          b.expiry_date || null,
          b.batch_number?.trim() || `B-${Date.now().toString().slice(-4)}`,
          status,
          now,
          now,
        ]
      );

      if (qty > 0) {
        const batchRes = await tx.run(
          `INSERT INTO stock_batches (product_id, batch_number, quantity_received, quantity_remaining, purchase_price, manufacturing_date, expiry_date)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            ins.insertId,
            b.batch_number?.trim() || `B-${Date.now().toString().slice(-4)}`,
            qty,
            qty,
            purchasePrice,
            b.manufacturing_date || null,
            b.expiry_date || null,
          ]
        );
        await tx.run(
          `INSERT INTO inventory_movements (product_id, batch_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
           VALUES (?, ?, 'STOCK_ADDED', ?, ?, ?, ?, ?)`,
          [ins.insertId, batchRes.insertId, qty, qty, `INIT-${b.sku.trim().toUpperCase()}`, req.user.user_id, 'Opening product stock']
        );
      }

      return await tx.get(
        `SELECT p.*, c.category_name, s.supplier_name
         FROM products p JOIN categories c ON p.category_id = c.category_id JOIN suppliers s ON p.supplier_id = s.supplier_id
         WHERE p.product_id = ?`,
        [ins.insertId]
      );
    });

    await syncStoreNotifications();
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/products/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM products WHERE product_id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    const b = req.body;
    const newQty = b.quantity !== undefined ? Number(b.quantity) : Number(existing.quantity);
    const newMin = b.min_stock !== undefined ? Number(b.min_stock) : Number(existing.min_stock);
    if (newQty < 0 || newMin < 0) {
      return res.status(400).json({ error: 'Stock quantity and minimum stock cannot be negative.' });
    }

    const nextSku = b.sku ? b.sku.trim().toUpperCase() : existing.sku;
    const dupSku = await db.get('SELECT product_id FROM products WHERE LOWER(sku) = LOWER(?) AND product_id <> ?', [
      nextSku,
      id,
    ]);
    if (dupSku) return res.status(409).json({ error: `Duplicate SKU "${nextSku}" already exists.` });

    const nextBarcode = b.barcode !== undefined ? (b.barcode?.trim() || null) : existing.barcode;
    if (nextBarcode) {
      const dupBar = await db.get('SELECT product_id FROM products WHERE barcode = ? AND product_id <> ?', [
        nextBarcode,
        id,
      ]);
      if (dupBar) return res.status(409).json({ error: `Duplicate barcode "${nextBarcode}" already exists.` });
    }

    const status = computeProductStatus(newQty, newMin, b.status === 'Discontinued' ? 'Discontinued' : 'In Stock');

    const updated = await db.transaction(async (tx) => {
      await tx.run(
        `UPDATE products SET
          sku = ?, barcode = ?, product_name = ?, brand = ?, image_url = ?,
          category_id = ?, supplier_id = ?, unit = ?,
          purchase_price = ?, selling_price = ?, mrp = ?, gst_rate = ?,
          quantity = ?, min_stock = ?, manufacturing_date = ?, expiry_date = ?, batch_number = ?,
          status = ?, updated_at = ?
         WHERE product_id = ?`,
        [
          nextSku,
          nextBarcode,
          b.product_name?.trim() ?? existing.product_name,
          b.brand ?? existing.brand,
          b.image_url ?? existing.image_url,
          Number(b.category_id ?? existing.category_id),
          Number(b.supplier_id ?? existing.supplier_id),
          b.unit ?? existing.unit,
          Number(b.purchase_price ?? existing.purchase_price),
          Number(b.selling_price ?? existing.selling_price),
          Number(b.mrp ?? existing.mrp),
          Number(b.gst_rate ?? existing.gst_rate),
          newQty,
          newMin,
          b.manufacturing_date !== undefined ? b.manufacturing_date || null : existing.manufacturing_date,
          b.expiry_date !== undefined ? b.expiry_date || null : existing.expiry_date,
          b.batch_number ?? existing.batch_number,
          status,
          getISTDateTime(),
          id,
        ]
      );

      const diff = Number((newQty - existing.quantity).toFixed(3));
      if (diff !== 0) {
        await tx.run(
          `INSERT INTO inventory_movements (product_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
           VALUES (?, 'STOCK_ADJUSTED', ?, ?, ?, ?, ?)`,
          [id, diff, newQty, `EDIT-${nextSku}`, req.user.user_id, 'Updated via product edit']
        );
      }

      return await tx.get(
        `SELECT p.*, c.category_name, s.supplier_name
         FROM products p JOIN categories c ON p.category_id = c.category_id JOIN suppliers s ON p.supplier_id = s.supplier_id
         WHERE p.product_id = ?`,
        [id]
      );
    });

    await syncStoreNotifications();
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/products/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const inSale = await db.get('SELECT sale_item_id FROM sale_items WHERE product_id = ? LIMIT 1', [id]);
    const inPurchase = await db.get('SELECT purchase_item_id FROM purchase_items WHERE product_id = ? LIMIT 1', [id]);
    if (inSale || inPurchase) {
      return res.status(400).json({
        error: 'Cannot delete a product that appears in sales or purchase history. Mark it Discontinued instead.',
      });
    }
    await db.run('DELETE FROM products WHERE product_id = ?', [id]);
    await syncStoreNotifications();
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/products/import', requireAuth, requireAdmin, async (req, res) => {
  try {
    const rows = Array.isArray(req.body.products) ? req.body.products : [];
    if (rows.length === 0) return res.status(400).json({ error: 'No product rows provided.' });

    const categories = await db.query('SELECT * FROM categories');
    const suppliers = await db.query('SELECT * FROM suppliers');
    const defaultCatId = categories[0]?.category_id || 1;
    const defaultSupId = suppliers[0]?.supplier_id || 1;

    let imported = 0;
    const errors = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      try {
        if (!r.sku || !r.product_name) throw new Error('Missing SKU or Product Name');
        const cat = categories.find(
          (c) => c.category_name.toLowerCase() === String(r.category_name || '').trim().toLowerCase()
        );
        const sup = suppliers.find(
          (s) => s.supplier_name.toLowerCase() === String(r.supplier_name || '').trim().toLowerCase()
        );
        const qty = Math.max(0, Number(r.quantity || 0));
        const minStock = Math.max(0, Number(r.min_stock || 10));
        const status = computeProductStatus(qty, minStock, 'In Stock');
        const now = getISTDateTime();

        const ins = await db.run(
          `INSERT INTO products (
            sku, barcode, product_name, brand, category_id, supplier_id, unit,
            purchase_price, selling_price, mrp, gst_rate, quantity, min_stock,
            expiry_date, batch_number, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            String(r.sku).trim().toUpperCase(),
            r.barcode ? String(r.barcode).trim() : null,
            String(r.product_name).trim(),
            r.brand || '',
            cat?.category_id || defaultCatId,
            sup?.supplier_id || defaultSupId,
            r.unit || 'pcs',
            Math.max(0, Number(r.purchase_price || 0)),
            Math.max(0, Number(r.selling_price || 0)),
            Math.max(0, Number(r.mrp || r.selling_price || 0)),
            Math.max(0, Number(r.gst_rate ?? cat?.default_gst_rate ?? 0)),
            qty,
            minStock,
            r.expiry_date || null,
            r.batch_number || `IMP-${i + 1}`,
            status,
            now,
            now,
          ]
        );
        if (qty > 0) {
          await db.run(
            `INSERT INTO inventory_movements (product_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
             VALUES (?, 'STOCK_ADDED', ?, ?, ?, ?, 'CSV Import')`,
            [ins.insertId, qty, qty, `IMP-${String(r.sku).trim().toUpperCase()}`, req.user.user_id]
          );
        }
        imported++;
      } catch (rowErr) {
        errors.push(`Row ${i + 1} (${r.sku || 'unknown'}): ${rowErr.message}`);
      }
    }

    await syncStoreNotifications();
    res.json({ imported, skipped: errors.length, errors });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 6. INVENTORY & EXPIRY
// -----------------------------------------------------------------------------

app.get('/api/inventory/overview', requireAuth, async (req, res) => {
  try {
    const today = getISTDate();
    const settings = await db.get('SELECT expiry_alert_days FROM store_settings WHERE setting_id = 1');
    const expiryAlertDays = Number(settings?.expiry_alert_days ?? 30);

    const products = await db.query(
      `SELECT p.*, c.category_name, s.supplier_name
       FROM products p
       JOIN categories c ON p.category_id = c.category_id
       JOIN suppliers s ON p.supplier_id = s.supplier_id
       ORDER BY p.product_name ASC`
    );

    let totalUnits = 0;
    let totalCostValuation = 0;
    let totalRetailValuation = 0;
    let availableCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;

    const enriched = products.map((p) => {
      const qty = Number(p.quantity);
      const daysRemaining = p.expiry_date ? daysBetweenDates(p.expiry_date, today) : null;
      const isExpired = daysRemaining !== null && daysRemaining < 0 && qty > 0;
      const isExpiringSoon = daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= expiryAlertDays && qty > 0;

      totalUnits += qty;
      totalCostValuation += qty * Number(p.purchase_price);
      totalRetailValuation += qty * Number(p.selling_price);
      if (qty > 0 && !isExpired) availableCount++;
      if (qty === 0) outOfStockCount++;
      else if (qty <= Number(p.min_stock)) lowStockCount++;
      if (isExpired) expiredCount++;
      if (isExpiringSoon) expiringSoonCount++;

      return {
        ...p,
        days_remaining: daysRemaining,
        is_expired: isExpired,
        is_expiring_soon: isExpiringSoon,
        stock_value: Number((qty * Number(p.purchase_price)).toFixed(2)),
      };
    });

    const movements = await db.query(
      `SELECT m.*, p.product_name, p.sku, u.full_name AS user_name
       FROM inventory_movements m
       JOIN products p ON m.product_id = p.product_id
       LEFT JOIN users u ON m.user_id = u.user_id
       ORDER BY m.movement_id DESC
       LIMIT 100`
    );

    const batches = await db.query(
      `SELECT b.*, p.product_name, p.sku, p.unit, c.category_name
       FROM stock_batches b
       JOIN products p ON b.product_id = p.product_id
       JOIN categories c ON p.category_id = c.category_id
       WHERE b.quantity_remaining > 0
       ORDER BY CASE WHEN b.expiry_date IS NULL THEN 1 ELSE 0 END, b.expiry_date ASC`
    );

    res.json({
      summary: {
        total_skus: products.length,
        total_units: Number(totalUnits.toFixed(2)),
        total_cost_value: Number(totalCostValuation.toFixed(2)),
        total_retail_value: Number(totalRetailValuation.toFixed(2)),
        available_products: availableCount,
        low_stock_products: lowStockCount,
        out_of_stock_products: outOfStockCount,
        expiring_products: expiringSoonCount,
        expired_products: expiredCount,
      },
      products: enriched,
      movements,
      batches: batches.map((b) => ({
        ...b,
        days_remaining: b.expiry_date ? daysBetweenDates(b.expiry_date, today) : null,
        stock_value: Number((Number(b.quantity_remaining) * Number(b.purchase_price)).toFixed(2)),
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory/adjust', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { product_id, movement_type, quantity_changed, notes, batch_id } = req.body;
    const qtyDelta = Number(quantity_changed);
    if (!product_id || !movement_type || Number.isNaN(qtyDelta) || qtyDelta === 0) {
      return res.status(400).json({ error: 'Product, movement type, and non-zero quantity are required.' });
    }
    const allowedTypes = ['STOCK_ADDED', 'STOCK_ADJUSTED', 'STOCK_DAMAGED', 'STOCK_EXPIRED', 'STOCK_RETURNED'];
    if (!allowedTypes.includes(movement_type)) {
      return res.status(400).json({ error: 'Invalid stock movement type.' });
    }

    const updated = await db.transaction(async (tx) => {
      const prod = await tx.get('SELECT * FROM products WHERE product_id = ?', [Number(product_id)]);
      if (!prod) throw new Error('Product not found.');

      const signedDelta =
        movement_type === 'STOCK_DAMAGED' || movement_type === 'STOCK_EXPIRED'
          ? -Math.abs(qtyDelta)
          : movement_type === 'STOCK_ADDED' || movement_type === 'STOCK_RETURNED'
          ? Math.abs(qtyDelta)
          : qtyDelta;

      const newBalance = Number((Number(prod.quantity) + signedDelta).toFixed(3));
      if (newBalance < 0) {
        throw new Error(
          `Negative stock prevented: "${prod.product_name}" only has ${prod.quantity} ${prod.unit} in stock.`
        );
      }

      const nextStatus = computeProductStatus(newBalance, prod.min_stock, prod.status);
      await tx.run('UPDATE products SET quantity = ?, status = ?, updated_at = ? WHERE product_id = ?', [
        newBalance,
        nextStatus,
        getISTDateTime(),
        prod.product_id,
      ]);

      if (batch_id) {
        const batch = await tx.get('SELECT * FROM stock_batches WHERE batch_id = ?', [Number(batch_id)]);
        if (batch) {
          const nextBatchQty = Math.max(0, Number((Number(batch.quantity_remaining) + signedDelta).toFixed(3)));
          await tx.run('UPDATE stock_batches SET quantity_remaining = ? WHERE batch_id = ?', [
            nextBatchQty,
            batch.batch_id,
          ]);
        }
      }

      await tx.run(
        `INSERT INTO inventory_movements (product_id, batch_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prod.product_id,
          batch_id || null,
          movement_type,
          signedDelta,
          newBalance,
          `ADJ-${Date.now().toString().slice(-5)}`,
          req.user.user_id,
          notes || movement_type,
        ]
      );

      return await tx.get('SELECT * FROM products WHERE product_id = ?', [prod.product_id]);
    });

    await syncStoreNotifications();
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 7. PURCHASES
// -----------------------------------------------------------------------------

app.get('/api/purchases', requireAuth, requireAdmin, async (req, res) => {
  try {
    const purchases = await db.query(
      `SELECT p.*, s.supplier_name, u.full_name AS user_name
       FROM purchases p
       JOIN suppliers s ON p.supplier_id = s.supplier_id
       JOIN users u ON p.user_id = u.user_id
       ORDER BY p.purchase_id DESC`
    );
    const items = await db.query(
      `SELECT pi.*, pr.product_name, pr.sku, pr.unit
       FROM purchase_items pi
       JOIN products pr ON pi.product_id = pr.product_id`
    );
    const itemsByPurchase = new Map();
    for (const it of items) {
      if (!itemsByPurchase.has(it.purchase_id)) itemsByPurchase.set(it.purchase_id, []);
      itemsByPurchase.get(it.purchase_id).push(it);
    }
    res.json(purchases.map((p) => ({ ...p, items: itemsByPurchase.get(p.purchase_id) || [] })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/purchases', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { supplier_id, items, amount_paid, payment_method, received_status, notes } = req.body;
    if (!supplier_id || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Supplier and at least one purchase item are required.' });
    }

    const created = await db.transaction(async (tx) => {
      const sup = await tx.get('SELECT * FROM suppliers WHERE supplier_id = ?', [Number(supplier_id)]);
      if (!sup) throw new Error('Supplier not found.');

      let subtotal = 0;
      let taxTotal = 0;
      const resolvedItems = [];

      for (const item of items) {
        const qty = Number(item.quantity);
        const unitCost = Number(item.unit_cost);
        const gstRate = Number(item.gst_rate ?? 0);
        if (qty <= 0 || unitCost < 0) throw new Error('Item quantity must be positive and unit cost non-negative.');

        const prod = await tx.get('SELECT * FROM products WHERE product_id = ?', [Number(item.product_id)]);
        if (!prod) throw new Error(`Product ID ${item.product_id} not found.`);

        const lineSub = Number((qty * unitCost).toFixed(2));
        const lineTax = Number(((lineSub * gstRate) / 100).toFixed(2));
        const lineTotal = Number((lineSub + lineTax).toFixed(2));
        subtotal += lineSub;
        taxTotal += lineTax;

        resolvedItems.push({
          prod,
          quantity: qty,
          unit_cost: unitCost,
          gst_rate: gstRate,
          tax_amount: lineTax,
          total_cost: lineTotal,
          batch_number: item.batch_number?.trim() || `B-${Date.now().toString().slice(-4)}`,
          manufacturing_date: item.manufacturing_date || null,
          expiry_date: item.expiry_date || prod.expiry_date || null,
        });
      }

      const totalAmount = Number((subtotal + taxTotal).toFixed(2));
      const paid = amount_paid !== undefined ? Math.min(totalAmount, Math.max(0, Number(amount_paid))) : totalAmount;
      const paymentStatus = paid >= totalAmount - 0.01 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';
      const recStatus = received_status === 'Pending' ? 'Pending' : 'Received';
      const now = getISTDateTime();

      const countRow = await tx.get('SELECT COUNT(*) AS cnt FROM purchases');
      const poNo = `PO-${getISTDate().replace(/-/g, '')}-${String((countRow?.cnt || 0) + 1).padStart(4, '0')}`;

      const poRes = await tx.run(
        `INSERT INTO purchases (
          purchase_invoice_no, supplier_id, user_id, purchase_date, subtotal, tax_amount,
          total_amount, amount_paid, payment_status, received_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [poNo, sup.supplier_id, req.user.user_id, now, subtotal, taxTotal, totalAmount, paid, paymentStatus, recStatus, notes || '']
      );

      for (const line of resolvedItems) {
        await tx.run(
          `INSERT INTO purchase_items (
            purchase_id, product_id, quantity, unit_cost, gst_rate, tax_amount, total_cost,
            batch_number, manufacturing_date, expiry_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            poRes.insertId,
            line.prod.product_id,
            line.quantity,
            line.unit_cost,
            line.gst_rate,
            line.tax_amount,
            line.total_cost,
            line.batch_number,
            line.manufacturing_date,
            line.expiry_date,
          ]
        );

        if (recStatus === 'Received') {
          const nextQty = Number((Number(line.prod.quantity) + line.quantity).toFixed(3));
          const nextStatus = computeProductStatus(nextQty, line.prod.min_stock, line.prod.status);
          await tx.run(
            `UPDATE products SET
              quantity = ?, purchase_price = ?, batch_number = ?, expiry_date = ?,
              manufacturing_date = COALESCE(?, manufacturing_date), status = ?, updated_at = ?
             WHERE product_id = ?`,
            [
              nextQty,
              line.unit_cost,
              line.batch_number,
              line.expiry_date,
              line.manufacturing_date,
              nextStatus,
              now,
              line.prod.product_id,
            ]
          );

          const batchIns = await tx.run(
            `INSERT INTO stock_batches (product_id, batch_number, purchase_id, quantity_received, quantity_remaining, purchase_price, manufacturing_date, expiry_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              line.prod.product_id,
              line.batch_number,
              poRes.insertId,
              line.quantity,
              line.quantity,
              line.unit_cost,
              line.manufacturing_date,
              line.expiry_date,
            ]
          );

          await tx.run(
            `INSERT INTO inventory_movements (product_id, batch_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
             VALUES (?, ?, 'STOCK_ADDED', ?, ?, ?, ?, ?)`,
            [
              line.prod.product_id,
              batchIns.insertId,
              line.quantity,
              nextQty,
              poNo,
              req.user.user_id,
              `Purchase from ${sup.supplier_name}`,
            ]
          );
        }
      }

      const due = Number((totalAmount - paid).toFixed(2));
      if (due > 0) {
        await tx.run('UPDATE suppliers SET outstanding_balance = outstanding_balance + ? WHERE supplier_id = ?', [
          due,
          sup.supplier_id,
        ]);
      }

      if (paid > 0) {
        await tx.run(
          `INSERT INTO payments (reference_type, reference_id, purchase_id, supplier_id, payment_method, amount_paid, payment_date, payment_reference, notes, status)
           VALUES ('PURCHASE', ?, ?, ?, ?, ?, ?, ?, ?, 'Success')`,
          [poNo, poRes.insertId, sup.supplier_id, payment_method || 'Bank Transfer', paid, now, poNo, notes || 'Purchase payment']
        );
      }

      return await tx.get('SELECT * FROM purchases WHERE purchase_id = ?', [poRes.insertId]);
    });

    await syncStoreNotifications();
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/purchases/:id/receive', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const updated = await db.transaction(async (tx) => {
      const po = await tx.get('SELECT * FROM purchases WHERE purchase_id = ?', [id]);
      if (!po) throw new Error('Purchase order not found.');
      if (po.received_status === 'Received') throw new Error('Purchase order is already received.');

      const items = await tx.query('SELECT * FROM purchase_items WHERE purchase_id = ?', [id]);
      const now = getISTDateTime();

      for (const line of items) {
        const prod = await tx.get('SELECT * FROM products WHERE product_id = ?', [line.product_id]);
        const nextQty = Number((Number(prod.quantity) + Number(line.quantity)).toFixed(3));
        const nextStatus = computeProductStatus(nextQty, prod.min_stock, prod.status);

        await tx.run(
          `UPDATE products SET quantity = ?, purchase_price = ?, batch_number = ?, expiry_date = ?, status = ?, updated_at = ?
           WHERE product_id = ?`,
          [nextQty, line.unit_cost, line.batch_number, line.expiry_date || prod.expiry_date, nextStatus, now, prod.product_id]
        );

        const batchIns = await tx.run(
          `INSERT INTO stock_batches (product_id, batch_number, purchase_id, quantity_received, quantity_remaining, purchase_price, manufacturing_date, expiry_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [prod.product_id, line.batch_number, id, line.quantity, line.quantity, line.unit_cost, line.manufacturing_date, line.expiry_date]
        );

        await tx.run(
          `INSERT INTO inventory_movements (product_id, batch_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
           VALUES (?, ?, 'STOCK_ADDED', ?, ?, ?, ?, 'Received pending purchase order')`,
          [prod.product_id, batchIns.insertId, line.quantity, nextQty, po.purchase_invoice_no, req.user.user_id]
        );
      }

      await tx.run("UPDATE purchases SET received_status = 'Received' WHERE purchase_id = ?", [id]);
      return await tx.get('SELECT * FROM purchases WHERE purchase_id = ?', [id]);
    });

    await syncStoreNotifications();
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 8. CUSTOMERS & UDHAAR (CREDIT)
// -----------------------------------------------------------------------------

app.get('/api/customers', requireAuth, async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT c.*, COUNT(s.sale_id) AS order_count
       FROM customers c
       LEFT JOIN sales s ON s.customer_id = c.customer_id AND s.status = 'COMPLETED'
       GROUP BY c.customer_id
       ORDER BY c.customer_id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/customers/:id/history', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const customer = await db.get('SELECT * FROM customers WHERE customer_id = ?', [id]);
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });

    const sales = await db.query('SELECT * FROM sales WHERE customer_id = ? ORDER BY sale_id DESC', [id]);
    const credits = await db.query('SELECT * FROM customer_credits WHERE customer_id = ? ORDER BY credit_id DESC', [id]);
    const payments = await db.query('SELECT * FROM payments WHERE customer_id = ? ORDER BY payment_id DESC', [id]);
    res.json({ customer, sales, credits, payments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customers', requireAuth, async (req, res) => {
  try {
    const { customer_name, mobile, email, address } = req.body;
    if (!customer_name?.trim() || !mobile?.trim()) {
      return res.status(400).json({ error: 'Customer name and mobile number are required.' });
    }
    const ins = await db.run(
      `INSERT INTO customers (customer_name, mobile, email, address, registered_at)
       VALUES (?, ?, ?, ?, ?)`,
      [customer_name.trim(), mobile.trim(), email?.trim() || '', address?.trim() || '', getISTDateTime()]
    );
    const created = await db.get('SELECT * FROM customers WHERE customer_id = ?', [ins.insertId]);
    res.status(201).json({ ...created, order_count: 0 });
  } catch (err) {
    res.status(400).json({ error: err.message.includes('UNIQUE') ? 'Mobile number already registered.' : err.message });
  }
});

app.put('/api/customers/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM customers WHERE customer_id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Customer not found.' });
    const { customer_name, mobile, email, address } = req.body;
    await db.run(
      'UPDATE customers SET customer_name = ?, mobile = ?, email = ?, address = ? WHERE customer_id = ?',
      [customer_name ?? existing.customer_name, mobile ?? existing.mobile, email ?? existing.email, address ?? existing.address, id]
    );
    const updated = await db.get('SELECT * FROM customers WHERE customer_id = ?', [id]);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/customers/:id/credit-payment', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const amount = Number(req.body.amount || 0);
    const paymentMethod = req.body.payment_method || 'Cash';
    if (amount <= 0) return res.status(400).json({ error: 'Payment amount must be greater than zero.' });

    const result = await db.transaction(async (tx) => {
      const cust = await tx.get('SELECT * FROM customers WHERE customer_id = ?', [id]);
      if (!cust) throw new Error('Customer not found.');
      if (Number(cust.outstanding_balance) <= 0) {
        throw new Error('Customer has no outstanding Udhaar balance.');
      }

      const applied = Math.min(amount, Number(cust.outstanding_balance));
      const newBalance = Number((Number(cust.outstanding_balance) - applied).toFixed(2));
      const newTotalPayments = Number((Number(cust.total_payments) + applied).toFixed(2));
      const now = getISTDateTime();

      await tx.run(
        'UPDATE customers SET outstanding_balance = ?, total_payments = ? WHERE customer_id = ?',
        [newBalance, newTotalPayments, id]
      );

      await tx.run(
        `INSERT INTO customer_credits (customer_id, transaction_type, amount, balance_after, payment_method, notes, created_at)
         VALUES (?, 'PAYMENT_RECEIVED', ?, ?, ?, ?, ?)`,
        [id, applied, newBalance, paymentMethod, req.body.notes || 'Udhaar payment received', now]
      );

      await tx.run(
        `INSERT INTO payments (reference_type, reference_id, customer_id, payment_method, amount_paid, payment_date, payment_reference, notes, status)
         VALUES ('CREDIT_COLLECTION', ?, ?, ?, ?, ?, ?, ?, 'Success')`,
        [
          `UDHAAR-${id}`,
          id,
          paymentMethod,
          applied,
          now,
          req.body.payment_reference || `CR-${Date.now().toString().slice(-6)}`,
          req.body.notes || 'Udhaar collection',
        ]
      );

      // Update unpaid/partial sales FIFO
      let remaining = applied;
      const openSales = await tx.query(
        "SELECT * FROM sales WHERE customer_id = ? AND balance_due > 0 AND status = 'COMPLETED' ORDER BY sale_id ASC",
        [id]
      );
      for (const s of openSales) {
        if (remaining <= 0) break;
        const payOnSale = Math.min(remaining, Number(s.balance_due));
        const nextPaid = Number((Number(s.amount_paid) + payOnSale).toFixed(2));
        const nextDue = Number((Number(s.balance_due) - payOnSale).toFixed(2));
        const nextPayStatus = nextDue <= 0.01 ? 'Paid' : 'Partial';
        await tx.run('UPDATE sales SET amount_paid = ?, balance_due = ?, payment_status = ? WHERE sale_id = ?', [
          nextPaid,
          nextDue,
          nextPayStatus,
          s.sale_id,
        ]);
        remaining = Number((remaining - payOnSale).toFixed(2));
      }

      return await tx.get('SELECT * FROM customers WHERE customer_id = ?', [id]);
    });

    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 9. SALES & BILLING POS (TRANSACTION-SAFE, GST, EXPIRY GUARD, UDHAAR)
// -----------------------------------------------------------------------------

app.get('/api/sales', requireAuth, async (req, res) => {
  try {
    const sales = await db.query(
      `SELECT s.*, COALESCE(c.customer_name, 'Walk-in Customer') AS customer_name, c.mobile AS customer_mobile,
              u.full_name AS user_name
       FROM sales s
       LEFT JOIN customers c ON s.customer_id = c.customer_id
       JOIN users u ON s.user_id = u.user_id
       ORDER BY s.sale_id DESC`
    );
    const items = await db.query(
      `SELECT si.*, p.sku, p.unit
       FROM sale_items si
       JOIN products p ON si.product_id = p.product_id`
    );
    const payments = await db.query("SELECT * FROM payments WHERE reference_type = 'SALE'");

    const itemsMap = new Map();
    for (const it of items) {
      if (!itemsMap.has(it.sale_id)) itemsMap.set(it.sale_id, []);
      itemsMap.get(it.sale_id).push(it);
    }
    const payMap = new Map();
    for (const p of payments) {
      if (p.sale_id) payMap.set(p.sale_id, p);
    }

    res.json(
      sales.map((s) => ({
        ...s,
        items: itemsMap.get(s.sale_id) || [],
        payment: payMap.get(s.sale_id) || null,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales/checkout', requireAuth, async (req, res) => {
  try {
    const {
      customer_id,
      items,
      discount_type,
      discount_value,
      discount_code,
      payment_method,
      amount_paid,
      payment_reference,
      notes,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cannot complete an empty bill. Add at least one product.' });
    }

    const allowedPayments = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar'];
    if (!allowedPayments.includes(payment_method)) {
      return res.status(400).json({ error: 'Invalid payment method selected.' });
    }

    const today = getISTDate();
    const now = getISTDateTime();

    const completedSale = await db.transaction(async (tx) => {
      const settings = await tx.get('SELECT * FROM store_settings WHERE setting_id = 1');
      const gstEnabled = Boolean(settings?.gst_enabled);
      const prefix = settings?.invoice_prefix || 'AP';

      let subtotal = 0;
      let totalTax = 0;
      const resolvedLines = [];

      // 1. Validate every item (aggregate duplicate product_ids so stock limits cannot be bypassed)
      const requestedQtyMap = new Map();
      const prodCache = new Map();
      for (const reqItem of items) {
        const qty = Number(reqItem.quantity);
        if (Number.isNaN(qty) || qty <= 0) {
          throw new Error('All item quantities must be greater than zero.');
        }

        const pid = Number(reqItem.product_id);
        let prod = prodCache.get(pid);
        if (!prod) {
          prod = await tx.get('SELECT * FROM products WHERE product_id = ?', [pid]);
          if (!prod) {
            throw new Error(`Product ID ${reqItem.product_id} was not found.`);
          }
          prodCache.set(pid, prod);
        }

        const cumulativeQty = Number(((requestedQtyMap.get(pid) || 0) + qty).toFixed(3));
        requestedQtyMap.set(pid, cumulativeQty);

        if (prod.status === 'Discontinued') {
          throw new Error(`"${prod.product_name}" is discontinued and cannot be sold.`);
        }
        if (prod.expiry_date && daysBetweenDates(prod.expiry_date, today) < 0) {
          throw new Error(
            `Expired product blocked: "${prod.product_name}" expired on ${prod.expiry_date}. Remove it from the bill and adjust expired stock.`
          );
        }
        if (Number(prod.quantity) < cumulativeQty) {
          throw new Error(
            `Insufficient stock for "${prod.product_name}". Available: ${prod.quantity} ${prod.unit}, Requested: ${cumulativeQty}.`
          );
        }

        const unitPrice = Number(prod.selling_price);
        const gstRate = gstEnabled ? Number(prod.gst_rate || 0) : 0;
        const lineBase = Number((qty * unitPrice).toFixed(2));
        subtotal += lineBase;

        resolvedLines.push({
          prod,
          quantity: qty,
          unit_price: unitPrice,
          mrp: Number(prod.mrp || unitPrice),
          gst_rate: gstRate,
          line_base: lineBase,
          cost_price: Number(prod.purchase_price),
        });
      }

      // 2. Discount calculation
      let discountAmount = 0;
      const dVal = Number(discount_value || 0);
      if (dVal > 0) {
        if (discount_type === 'Percentage') {
          discountAmount = Number(((subtotal * Math.min(100, dVal)) / 100).toFixed(2));
        } else {
          discountAmount = Number(Math.min(subtotal, dVal).toFixed(2));
        }
      }

      // Distribute discount proportionally across items so item-wise GST stays exact
      const discountRatio = subtotal > 0 ? (subtotal - discountAmount) / subtotal : 1;
      for (const line of resolvedLines) {
        const lineDiscount = Number((line.line_base * (1 - discountRatio)).toFixed(2));
        const taxable = Math.max(0, Number((line.line_base - lineDiscount).toFixed(2)));
        const lineTax = Number(((taxable * line.gst_rate) / 100).toFixed(2));
        line.discount_amount = lineDiscount;
        line.tax_amount = lineTax;
        line.total_price = Number((taxable + lineTax).toFixed(2));
        totalTax += lineTax;
      }

      const grandTotal = Number((Math.max(0, subtotal - discountAmount) + totalTax).toFixed(2));

      // 3. Payment & Udhaar validation
      let paidAmount =
        payment_method === 'Credit / Udhaar'
          ? Number(amount_paid ?? 0)
          : amount_paid !== undefined
          ? Number(amount_paid)
          : grandTotal;

      if (Number.isNaN(paidAmount) || paidAmount < 0) {
        throw new Error('Paid amount cannot be negative.');
      }
      if (paidAmount > grandTotal) {
        paidAmount = grandTotal;
      }
      const balanceDue = Number((grandTotal - paidAmount).toFixed(2));

      if (balanceDue > 0 && !customer_id) {
        throw new Error('A registered customer must be selected for Credit / Udhaar or partial payments.');
      }

      let customer = null;
      if (customer_id) {
        customer = await tx.get('SELECT * FROM customers WHERE customer_id = ?', [Number(customer_id)]);
        if (!customer) throw new Error('Selected customer does not exist.');
      }

      const paymentStatus = balanceDue <= 0.01 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Unpaid';

      // 4. Unique sequential invoice number (collision-safe even after deletions)
      const dayPrefix = `${prefix}-${today.replace(/-/g, '')}-`;
      const existingInvoices = await tx.query('SELECT invoice_no FROM sales WHERE invoice_no LIKE ?', [`${dayPrefix}%`]);
      const maxSeq = existingInvoices.reduce((mx, row) => {
        const suffix = Number(String(row.invoice_no || '').slice(dayPrefix.length));
        return Number.isFinite(suffix) && suffix > mx ? suffix : mx;
      }, 0);
      const invoiceNo = `${dayPrefix}${String(maxSeq + 1).padStart(4, '0')}`;

      const saleIns = await tx.run(
        `INSERT INTO sales (
          invoice_no, customer_id, user_id, sale_date, subtotal, discount_amount, discount_code,
          tax_amount, total_amount, amount_paid, balance_due, payment_method, payment_status, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?)`,
        [
          invoiceNo,
          customer ? customer.customer_id : null,
          req.user.user_id,
          now,
          Number(subtotal.toFixed(2)),
          discountAmount,
          discount_code || '',
          Number(totalTax.toFixed(2)),
          grandTotal,
          Number(paidAmount.toFixed(2)),
          balanceDue,
          payment_method,
          paymentStatus,
          notes || '',
        ]
      );

      // 5. Deduct product & batch stock (FEFO) and record sale_items + inventory_movements
      for (const line of resolvedLines) {
        let toDeduct = line.quantity;
        let primaryBatchId = null;

        const batches = await tx.query(
          `SELECT * FROM stock_batches
           WHERE product_id = ? AND quantity_remaining > 0
           ORDER BY CASE WHEN expiry_date IS NULL THEN 1 ELSE 0 END, expiry_date ASC, batch_id ASC`,
          [line.prod.product_id]
        );

        for (const b of batches) {
          if (toDeduct <= 0) break;
          if (!primaryBatchId) primaryBatchId = b.batch_id;
          const take = Math.min(toDeduct, Number(b.quantity_remaining));
          await tx.run('UPDATE stock_batches SET quantity_remaining = quantity_remaining - ? WHERE batch_id = ?', [
            take,
            b.batch_id,
          ]);
          toDeduct = Number((toDeduct - take).toFixed(3));
        }

        await tx.run(
          `INSERT INTO sale_items (
            sale_id, product_id, batch_id, product_name, quantity, unit_price, mrp,
            gst_rate, tax_amount, discount_amount, total_price, cost_price
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            saleIns.insertId,
            line.prod.product_id,
            primaryBatchId,
            line.prod.product_name,
            line.quantity,
            line.unit_price,
            line.mrp,
            line.gst_rate,
            line.tax_amount,
            line.discount_amount,
            line.total_price,
            line.cost_price,
          ]
        );

        const nextQty = Number((Number(line.prod.quantity) - line.quantity).toFixed(3));
        line.prod.quantity = nextQty;
        const nextStatus = computeProductStatus(nextQty, line.prod.min_stock, line.prod.status);
        await tx.run('UPDATE products SET quantity = ?, status = ?, updated_at = ? WHERE product_id = ?', [
          nextQty,
          nextStatus,
          now,
          line.prod.product_id,
        ]);

        await tx.run(
          `INSERT INTO inventory_movements (product_id, batch_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
           VALUES (?, ?, 'STOCK_SOLD', ?, ?, ?, ?, ?)`,
          [
            line.prod.product_id,
            primaryBatchId,
            -line.quantity,
            nextQty,
            invoiceNo,
            req.user.user_id,
            `POS Bill ${invoiceNo}`,
          ]
        );
      }

      // 6. Customer totals & Udhaar credit tracking
      if (customer) {
        const nextTotalPurchases = Number((Number(customer.total_purchases) + grandTotal).toFixed(2));
        const nextTotalPayments = Number((Number(customer.total_payments) + paidAmount).toFixed(2));
        const nextBalance = Number((Number(customer.outstanding_balance) + balanceDue).toFixed(2));
        const addedPoints = Math.floor(grandTotal / 100);

        await tx.run(
          `UPDATE customers SET total_purchases = ?, total_payments = ?, outstanding_balance = ?, loyalty_points = loyalty_points + ?
           WHERE customer_id = ?`,
          [nextTotalPurchases, nextTotalPayments, nextBalance, addedPoints, customer.customer_id]
        );

        if (balanceDue > 0) {
          await tx.run(
            `INSERT INTO customer_credits (customer_id, sale_id, transaction_type, amount, balance_after, payment_method, notes, created_at)
             VALUES (?, ?, 'CREDIT_GIVEN', ?, ?, ?, ?, ?)`,
            [customer.customer_id, saleIns.insertId, balanceDue, nextBalance, payment_method, `Udhaar on ${invoiceNo}`, now]
          );
        }
      }

      // 7. Payment record
      let paymentRecord = null;
      if (paidAmount > 0 || payment_method === 'Credit / Udhaar') {
        const payRef = payment_reference || `${payment_method.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;
        const payIns = await tx.run(
          `INSERT INTO payments (reference_type, reference_id, sale_id, customer_id, payment_method, amount_paid, payment_date, payment_reference, notes, status)
           VALUES ('SALE', ?, ?, ?, ?, ?, ?, ?, ?, 'Success')`,
          [invoiceNo, saleIns.insertId, customer?.customer_id || null, payment_method, paidAmount, now, payRef, notes || 'POS payment']
        );
        paymentRecord = await tx.get('SELECT * FROM payments WHERE payment_id = ?', [payIns.insertId]);
      }

      const saleRow = await tx.get(
        `SELECT s.*, COALESCE(c.customer_name, 'Walk-in Customer') AS customer_name, c.mobile AS customer_mobile, u.full_name AS user_name
         FROM sales s LEFT JOIN customers c ON s.customer_id = c.customer_id JOIN users u ON s.user_id = u.user_id
         WHERE s.sale_id = ?`,
        [saleIns.insertId]
      );
      const saleItemsRows = await tx.query(
        `SELECT si.*, p.sku, p.unit FROM sale_items si JOIN products p ON si.product_id = p.product_id WHERE si.sale_id = ?`,
        [saleIns.insertId]
      );

      return { ...saleRow, items: saleItemsRows, payment: paymentRecord };
    });

    await syncStoreNotifications();
    res.status(201).json(completedSale);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/sales/:id/refund', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const updated = await db.transaction(async (tx) => {
      const sale = await tx.get('SELECT * FROM sales WHERE sale_id = ?', [id]);
      if (!sale) throw new Error('Sale not found.');
      if (sale.status === 'REFUNDED') throw new Error('This bill has already been refunded.');

      const items = await tx.query('SELECT * FROM sale_items WHERE sale_id = ?', [id]);
      const now = getISTDateTime();

      for (const item of items) {
        const prod = await tx.get('SELECT * FROM products WHERE product_id = ?', [item.product_id]);
        if (prod) {
          const nextQty = Number((Number(prod.quantity) + Number(item.quantity)).toFixed(3));
          const nextStatus = computeProductStatus(nextQty, prod.min_stock, prod.status);
          await tx.run('UPDATE products SET quantity = ?, status = ?, updated_at = ? WHERE product_id = ?', [
            nextQty,
            nextStatus,
            now,
            prod.product_id,
          ]);
          await tx.run(
            `INSERT INTO inventory_movements (product_id, batch_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes)
             VALUES (?, ?, 'STOCK_RETURNED', ?, ?, ?, ?, ?)`,
            [prod.product_id, item.batch_id, item.quantity, nextQty, sale.invoice_no, req.user.user_id, `Refund of ${sale.invoice_no}`]
          );
        }
      }

      if (sale.customer_id) {
        await tx.run(
          `UPDATE customers SET
            total_purchases = MAX(0, total_purchases - ?),
            total_payments = MAX(0, total_payments - ?),
            outstanding_balance = MAX(0, outstanding_balance - ?)
           WHERE customer_id = ?`,
          [sale.total_amount, sale.amount_paid, sale.balance_due, sale.customer_id]
        );
      }

      await tx.run("UPDATE sales SET status = 'REFUNDED' WHERE sale_id = ?", [id]);
      await tx.run("UPDATE payments SET status = 'Refunded' WHERE sale_id = ?", [id]);
      return await tx.get('SELECT * FROM sales WHERE sale_id = ?', [id]);
    });

    await syncStoreNotifications();
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 10. EXPENSES
// -----------------------------------------------------------------------------

app.get('/api/expenses', requireAuth, requireAdmin, async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT e.*, u.full_name AS user_name
       FROM expenses e
       LEFT JOIN users u ON e.user_id = u.user_id
       ORDER BY e.expense_date DESC, e.expense_id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/expenses', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { category, amount, expense_date, payment_method, description } = req.body;
    const amt = Number(amount);
    if (!category?.trim() || Number.isNaN(amt) || amt <= 0) {
      return res.status(400).json({ error: 'Expense category and positive amount are required.' });
    }
    const ins = await db.run(
      `INSERT INTO expenses (category, amount, expense_date, payment_method, description, user_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [category.trim(), amt, expense_date || getISTDate(), payment_method || 'Cash', description || '', req.user.user_id, getISTDateTime()]
    );
    const created = await db.get('SELECT * FROM expenses WHERE expense_id = ?', [ins.insertId]);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/expenses/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM expenses WHERE expense_id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Expense not found.' });
    const { category, amount, expense_date, payment_method, description } = req.body;
    const amt = Number(amount ?? existing.amount);
    if (amt <= 0) return res.status(400).json({ error: 'Amount must be positive.' });
    await db.run(
      'UPDATE expenses SET category = ?, amount = ?, expense_date = ?, payment_method = ?, description = ? WHERE expense_id = ?',
      [category ?? existing.category, amt, expense_date ?? existing.expense_date, payment_method ?? existing.payment_method, description ?? existing.description, id]
    );
    const updated = await db.get('SELECT * FROM expenses WHERE expense_id = ?', [id]);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/expenses/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.run('DELETE FROM expenses WHERE expense_id = ?', [Number(req.params.id)]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 11. DASHBOARD ANALYTICS & 12 REPORTS
// -----------------------------------------------------------------------------

app.get('/api/dashboard', requireAuth, async (req, res) => {
  try {
    const today = getISTDate();
    const yesterday = getISTDate(new Date(Date.now() - 86400000));
    const settings = await db.get('SELECT expiry_alert_days FROM store_settings WHERE setting_id = 1');
    const expiryAlertDays = Number(settings?.expiry_alert_days ?? 30);

    const completedSales = await db.query(
      `SELECT s.*, COALESCE(c.customer_name, 'Walk-in Customer') AS customer_name
       FROM sales s LEFT JOIN customers c ON s.customer_id = c.customer_id
       WHERE s.status = 'COMPLETED'
       ORDER BY s.sale_id DESC`
    );
    const allSaleItems = await db.query('SELECT * FROM sale_items');
    const itemsBySale = new Map();
    for (const it of allSaleItems) {
      if (!itemsBySale.has(it.sale_id)) itemsBySale.set(it.sale_id, []);
      itemsBySale.get(it.sale_id).push(it);
    }

    const todaySalesRows = completedSales.filter((s) => s.sale_date.slice(0, 10) === today);
    const yesterdaySalesRows = completedSales.filter((s) => s.sale_date.slice(0, 10) === yesterday);

    const todaySalesTotal = todaySalesRows.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const todayTaxTotal = todaySalesRows.reduce((sum, s) => sum + Number(s.tax_amount || 0), 0);
    const yesterdaySalesTotal = yesterdaySalesRows.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const yesterdayTaxTotal = yesterdaySalesRows.reduce((sum, s) => sum + Number(s.tax_amount || 0), 0);

    const sumByMethod = (rows, method) =>
      rows.filter((s) => s.payment_method === method).reduce((sum, s) => sum + Number(s.total_amount), 0);

    const todayCOGS = todaySalesRows.reduce((sum, s) => {
      const lines = itemsBySale.get(s.sale_id) || [];
      return sum + lines.reduce((ls, l) => ls + Number(l.cost_price) * Number(l.quantity), 0);
    }, 0);
    const yesterdayCOGS = yesterdaySalesRows.reduce((sum, s) => {
      const lines = itemsBySale.get(s.sale_id) || [];
      return sum + lines.reduce((ls, l) => ls + Number(l.cost_price) * Number(l.quantity), 0);
    }, 0);

    const todayExpenses = (await db.query('SELECT amount FROM expenses WHERE expense_date = ?', [today])).reduce(
      (sum, e) => sum + Number(e.amount),
      0
    );
    const yesterdayExpenses = (await db.query('SELECT amount FROM expenses WHERE expense_date = ?', [yesterday])).reduce(
      (sum, e) => sum + Number(e.amount),
      0
    );

    const todayNetProfit = (todaySalesTotal - todayTaxTotal) - todayCOGS - todayExpenses;
    const yesterdayNetProfit = (yesterdaySalesTotal - yesterdayTaxTotal) - yesterdayCOGS - yesterdayExpenses;

    const products = await db.query(
      `SELECT p.*, c.category_name, s.supplier_name
       FROM products p
       JOIN categories c ON p.category_id = c.category_id
       JOIN suppliers s ON p.supplier_id = s.supplier_id`
    );

    const inventoryValue = products.reduce((sum, p) => sum + Number(p.quantity) * Number(p.purchase_price), 0);
    const lowStockAlerts = products
      .filter((p) => Number(p.quantity) <= Number(p.min_stock) && p.status !== 'Discontinued')
      .map((p) => ({
        product_id: p.product_id,
        sku: p.sku,
        product_name: p.product_name,
        category_name: p.category_name,
        supplier_name: p.supplier_name,
        quantity: Number(p.quantity),
        min_stock: Number(p.min_stock),
        unit: p.unit,
      }))
      .sort((a, b) => a.quantity - b.quantity);

    const expiryAlerts = products
      .filter((p) => p.expiry_date && Number(p.quantity) > 0)
      .map((p) => {
        const daysRemaining = daysBetweenDates(p.expiry_date, today);
        return {
          product_id: p.product_id,
          sku: p.sku,
          product_name: p.product_name,
          category_name: p.category_name,
          batch_number: p.batch_number || 'N/A',
          expiry_date: p.expiry_date,
          days_remaining: daysRemaining,
          quantity: Number(p.quantity),
          stock_value: Number((Number(p.quantity) * Number(p.purchase_price)).toFixed(2)),
        };
      })
      .filter((p) => p.days_remaining <= expiryAlertDays)
      .sort((a, b) => a.days_remaining - b.days_remaining);

    const custCountRow = await db.get('SELECT COUNT(*) AS cnt FROM customers');
    const purSumRow = await db.get('SELECT COALESCE(SUM(total_amount), 0) AS total_purchases FROM purchases');

    const totalRevenueAll = completedSales.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const totalTaxAll = completedSales.reduce((sum, s) => sum + Number(s.tax_amount || 0), 0);
    const totalCOGSAll = completedSales.reduce((sum, s) => {
      const lines = itemsBySale.get(s.sale_id) || [];
      return sum + lines.reduce((ls, l) => ls + Number(l.cost_price) * Number(l.quantity), 0);
    }, 0);
    const totalExpensesAll = (await db.query('SELECT amount FROM expenses')).reduce((sum, e) => sum + Number(e.amount), 0);
    const grossProfitAll = (totalRevenueAll - totalTaxAll) - totalCOGSAll;
    const netProfitAll = grossProfitAll - totalExpensesAll;

    // Sales growth %
    const salesGrowthPct =
      yesterdaySalesTotal > 0
        ? Number((((todaySalesTotal - yesterdaySalesTotal) / yesterdaySalesTotal) * 100).toFixed(1))
        : null;

    // Charts: Daily (last 7 days), Weekly (last 4 weeks), Monthly (last 6 months), Yearly (last 3 years)
    const dailyChart = [];
    for (let i = 6; i >= 0; i--) {
      const d = getISTDate(new Date(Date.now() - i * 86400000));
      const amt = completedSales
        .filter((s) => s.sale_date.slice(0, 10) === d)
        .reduce((sum, s) => sum + Number(s.total_amount), 0);
      const label = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }).format(
        new Date(`${d}T12:00:00Z`)
      );
      dailyChart.push({ label, date: d, amount: Number(amt.toFixed(2)), isCurrent: d === today });
    }

    const weeklyChart = [];
    for (let w = 3; w >= 0; w--) {
      const startD = getISTDate(new Date(Date.now() - (w * 7 + 6) * 86400000));
      const endD = getISTDate(new Date(Date.now() - w * 7 * 86400000));
      const amt = completedSales
        .filter((s) => s.sale_date.slice(0, 10) >= startD && s.sale_date.slice(0, 10) <= endD)
        .reduce((sum, s) => sum + Number(s.total_amount), 0);
      weeklyChart.push({ label: w === 0 ? 'This Week' : `Week -${w}`, date: `${startD}..${endD}`, amount: Number(amt.toFixed(2)), isCurrent: w === 0 });
    }

    const monthlyMap = new Map();
    for (const s of completedSales) {
      const ym = s.sale_date.slice(0, 7);
      monthlyMap.set(ym, (monthlyMap.get(ym) || 0) + Number(s.total_amount));
    }
    const currentYM = today.slice(0, 7);
    if (!monthlyMap.has(currentYM)) monthlyMap.set(currentYM, 0);
    const monthlyChart = Array.from(monthlyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([ym, amt]) => ({ label: ym, date: ym, amount: Number(amt.toFixed(2)), isCurrent: ym === currentYM }));

    const yearlyMap = new Map();
    for (const s of completedSales) {
      const y = s.sale_date.slice(0, 4);
      yearlyMap.set(y, (yearlyMap.get(y) || 0) + Number(s.total_amount));
    }
    const currentY = today.slice(0, 4);
    if (!yearlyMap.has(currentY)) yearlyMap.set(currentY, 0);
    const yearlyChart = Array.from(yearlyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([y, amt]) => ({ label: y, date: y, amount: Number(amt.toFixed(2)), isCurrent: y === currentY }));

    // Top-selling products (real sale_items)
    const prodAgg = new Map();
    for (const s of completedSales) {
      const lines = itemsBySale.get(s.sale_id) || [];
      for (const l of lines) {
        if (!prodAgg.has(l.product_id)) {
          prodAgg.set(l.product_id, {
            product_id: l.product_id,
            product_name: l.product_name,
            quantity_sold: 0,
            revenue: 0,
            profit: 0,
          });
        }
        const entry = prodAgg.get(l.product_id);
        entry.quantity_sold += Number(l.quantity);
        entry.revenue += Number(l.total_price);
        entry.profit += Number(l.total_price) - Number(l.cost_price) * Number(l.quantity);
      }
    }
    const topProducts = Array.from(prodAgg.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
      .map((p) => ({
        ...p,
        revenue: Number(p.revenue.toFixed(2)),
        profit: Number(p.profit.toFixed(2)),
      }));

    // Recent transactions (all statuses)
    const recentSales = await db.query(
      `SELECT s.*, COALESCE(c.customer_name, 'Walk-in Customer') AS customer_name
       FROM sales s LEFT JOIN customers c ON s.customer_id = c.customer_id
       ORDER BY s.sale_id DESC LIMIT 10`
    );

    res.json({
      cards: {
        today_sales: Number(todaySalesTotal.toFixed(2)),
        yesterday_sales: Number(yesterdaySalesTotal.toFixed(2)),
        today_orders: todaySalesRows.length,
        yesterday_orders: yesterdaySalesRows.length,
        total_products: products.length,
        total_inventory_value: Number(inventoryValue.toFixed(2)),
        low_stock_count: lowStockAlerts.length,
        expiring_count: expiryAlerts.length,
        today_profit: Number(todayNetProfit.toFixed(2)),
        yesterday_profit: Number(yesterdayNetProfit.toFixed(2)),
        total_customers: Number(custCountRow?.cnt || 0),
        total_orders: completedSales.length,
        total_purchases: Number((purSumRow?.total_purchases || 0).toFixed(2)),
        gross_profit: Number(grossProfitAll.toFixed(2)),
        net_profit: Number(netProfitAll.toFixed(2)),
      },
      today_overview: {
        total_sales: Number(todaySalesTotal.toFixed(2)),
        cash_sales: Number(sumByMethod(todaySalesRows, 'Cash').toFixed(2)),
        upi_sales: Number(sumByMethod(todaySalesRows, 'UPI').toFixed(2)),
        card_sales: Number(sumByMethod(todaySalesRows, 'Card').toFixed(2)),
        bank_sales: Number(sumByMethod(todaySalesRows, 'Bank Transfer').toFixed(2)),
        credit_sales: Number(sumByMethod(todaySalesRows, 'Credit / Udhaar').toFixed(2)),
        sales_growth_pct: salesGrowthPct,
      },
      charts: {
        daily: dailyChart,
        weekly: weeklyChart,
        monthly: monthlyChart,
        yearly: yearlyChart,
      },
      low_stock_alerts: lowStockAlerts,
      expiry_alerts: expiryAlerts,
      recent_transactions: recentSales,
      top_products: topProducts,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reports', requireAuth, requireAdmin, async (req, res) => {
  try {
    const today = getISTDate();
    const from = req.query.from || '1970-01-01';
    const to = req.query.to || '2999-12-31';

    const sales = await db.query(
      `SELECT s.*, COALESCE(c.customer_name, 'Walk-in Customer') AS customer_name
       FROM sales s LEFT JOIN customers c ON s.customer_id = c.customer_id
       WHERE s.status = 'COMPLETED' AND substr(s.sale_date, 1, 10) >= ? AND substr(s.sale_date, 1, 10) <= ?
       ORDER BY s.sale_id DESC`,
      [from, to]
    );
    const saleItems = await db.query(
      `SELECT si.*, s.sale_date, p.category_id, c.category_name
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.sale_id
       JOIN products p ON si.product_id = p.product_id
       JOIN categories c ON p.category_id = c.category_id
       WHERE s.status = 'COMPLETED' AND substr(s.sale_date, 1, 10) >= ? AND substr(s.sale_date, 1, 10) <= ?`,
      [from, to]
    );
    const purchases = await db.query(
      `SELECT p.*, s.supplier_name
       FROM purchases p JOIN suppliers s ON p.supplier_id = s.supplier_id
       WHERE substr(p.purchase_date, 1, 10) >= ? AND substr(p.purchase_date, 1, 10) <= ?
       ORDER BY p.purchase_id DESC`,
      [from, to]
    );
    const expenses = await db.query(
      `SELECT * FROM expenses WHERE expense_date >= ? AND expense_date <= ? ORDER BY expense_date DESC`,
      [from, to]
    );
    const products = await db.query(
      `SELECT p.*, c.category_name, s.supplier_name
       FROM products p JOIN categories c ON p.category_id = c.category_id JOIN suppliers s ON p.supplier_id = s.supplier_id`
    );
    const customers = await db.query('SELECT * FROM customers ORDER BY outstanding_balance DESC');

    // Profit & Loss (exclude GST collected from gross profit so pass-through tax is not counted as profit)
    const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
    const totalTaxCollected = sales.reduce((sum, s) => sum + Number(s.tax_amount), 0);
    const totalDiscounts = sales.reduce((sum, s) => sum + Number(s.discount_amount), 0);
    const totalCOGS = saleItems.reduce((sum, l) => sum + Number(l.cost_price) * Number(l.quantity), 0);
    const grossProfit = (totalRevenue - totalTaxCollected) - totalCOGS;
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const netProfit = grossProfit - totalExpenses;
    const totalPurchasesAmount = purchases.reduce((sum, p) => sum + Number(p.total_amount), 0);

    // Product Sales Report
    const prodSalesMap = new Map();
    for (const l of saleItems) {
      if (!prodSalesMap.has(l.product_id)) {
        prodSalesMap.set(l.product_id, {
          product_id: l.product_id,
          product_name: l.product_name,
          category_name: l.category_name,
          units_sold: 0,
          revenue: 0,
          tax: 0,
          cogs: 0,
          gross_profit: 0,
        });
      }
      const row = prodSalesMap.get(l.product_id);
      row.units_sold += Number(l.quantity);
      row.revenue += Number(l.total_price);
      row.tax += Number(l.tax_amount || 0);
      row.cogs += Number(l.cost_price) * Number(l.quantity);
      row.gross_profit = (row.revenue - row.tax) - row.cogs;
    }

    // Payment Method Report
    const paymentMethodsMap = new Map();
    for (const m of ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar']) {
      paymentMethodsMap.set(m, { payment_method: m, bills_count: 0, total_billed: 0, amount_collected: 0, balance_due: 0 });
    }
    for (const s of sales) {
      const pm = paymentMethodsMap.get(s.payment_method) || {
        payment_method: s.payment_method,
        bills_count: 0,
        total_billed: 0,
        amount_collected: 0,
        balance_due: 0,
      };
      pm.bills_count += 1;
      pm.total_billed += Number(s.total_amount);
      pm.amount_collected += Number(s.amount_paid);
      pm.balance_due += Number(s.balance_due);
      paymentMethodsMap.set(s.payment_method, pm);
    }

    // Expiry Report buckets
    const expiryReport = products
      .filter((p) => p.expiry_date)
      .map((p) => {
        const daysRemaining = daysBetweenDates(p.expiry_date, today);
        const bucket =
          daysRemaining < 0
            ? 'Expired'
            : daysRemaining <= 7
            ? 'Expiring <= 7 Days'
            : daysRemaining <= 15
            ? 'Expiring <= 15 Days'
            : daysRemaining <= 30
            ? 'Expiring <= 30 Days'
            : 'Safe Shelf Life';
        return {
          product_id: p.product_id,
          sku: p.sku,
          product_name: p.product_name,
          batch_number: p.batch_number,
          quantity: Number(p.quantity),
          expiry_date: p.expiry_date,
          days_remaining: daysRemaining,
          bucket,
          stock_value: Number((Number(p.quantity) * Number(p.purchase_price)).toFixed(2)),
        };
      })
      .sort((a, b) => a.days_remaining - b.days_remaining);

    // Low Stock Report
    const lowStockReport = products
      .filter((p) => Number(p.quantity) <= Number(p.min_stock) && p.status !== 'Discontinued')
      .map((p) => ({
        ...p,
        reorder_deficit: Math.max(0, Number(p.min_stock) - Number(p.quantity)),
      }));

    // Daily, Weekly, Monthly, Yearly aggregations
    const groupByKey = (rows, keyFn) => {
      const m = new Map();
      for (const r of rows) {
        const k = keyFn(r);
        if (!m.has(k)) m.set(k, { period: k, orders: 0, revenue: 0, tax: 0, discount: 0 });
        const entry = m.get(k);
        entry.orders += 1;
        entry.revenue += Number(r.total_amount);
        entry.tax += Number(r.tax_amount);
        entry.discount += Number(r.discount_amount);
      }
      return Array.from(m.values()).sort((a, b) => b.period.localeCompare(a.period));
    };

    const dailyReport = groupByKey(sales, (s) => s.sale_date.slice(0, 10));
    const monthlyReport = groupByKey(sales, (s) => s.sale_date.slice(0, 7));
    const yearlyReport = groupByKey(sales, (s) => s.sale_date.slice(0, 4));
    const weeklyReport = groupByKey(sales, (s) => {
      const d = new Date(`${s.sale_date.slice(0, 10)}T00:00:00Z`);
      const day = d.getUTCDay();
      const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
      const mon = new Date(d.setUTCDate(diff)).toISOString().slice(0, 10);
      return `Week of ${mon}`;
    });

    res.json({
      profit_and_loss: {
        total_revenue: Number(totalRevenue.toFixed(2)),
        total_cogs: Number(totalCOGS.toFixed(2)),
        gross_profit: Number(grossProfit.toFixed(2)),
        total_expenses: Number(totalExpenses.toFixed(2)),
        net_profit: Number(netProfit.toFixed(2)),
        total_tax_collected: Number(totalTaxCollected.toFixed(2)),
        total_discounts: Number(totalDiscounts.toFixed(2)),
        total_purchases: Number(totalPurchasesAmount.toFixed(2)),
        profit_margin_pct: totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(1)) : 0,
      },
      sales_by_period: {
        daily: dailyReport,
        weekly: weeklyReport,
        monthly: monthlyReport,
        yearly: yearlyReport,
      },
      sales_list: sales,
      product_sales: Array.from(prodSalesMap.values()).sort((a, b) => b.revenue - a.revenue),
      purchases,
      expenses,
      inventory: products.map((p) => ({
        ...p,
        cost_value: Number((Number(p.quantity) * Number(p.purchase_price)).toFixed(2)),
        retail_value: Number((Number(p.quantity) * Number(p.selling_price)).toFixed(2)),
      })),
      low_stock: lowStockReport,
      expiry: expiryReport,
      customer_credits: customers,
      payment_methods: Array.from(paymentMethodsMap.values()),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 12. NOTIFICATIONS
// -----------------------------------------------------------------------------

app.get('/api/notifications', requireAuth, async (req, res) => {
  try {
    const rows = await db.query('SELECT * FROM notifications ORDER BY is_read ASC, notification_id DESC LIMIT 50');
    res.json(rows.map((n) => ({ ...n, is_read: Boolean(n.is_read) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notifications/:id/read', requireAuth, async (req, res) => {
  try {
    await db.run('UPDATE notifications SET is_read = 1 WHERE notification_id = ?', [Number(req.params.id)]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notifications/read-all', requireAuth, async (req, res) => {
  try {
    await db.run('UPDATE notifications SET is_read = 1');
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve built frontend in production if dist/ exists
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// Error handler
app.use((err, req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function startServer() {
  await initDatabase();
  await syncStoreNotifications();
  app.listen(PORT, () => {
    console.log('======================================================');
    console.log('  ADITYA PROVISIONS – Smart Store Management API');
    console.log(`  Port: ${PORT} | Engine: ${db.getEngine().toUpperCase()}`);
    console.log(`  Health: http://localhost:${PORT}/api/health`);
    console.log('======================================================');
  });
}

startServer().catch((err) => {
  console.error('Failed to start Aditya Provisions server:', err);
  process.exit(1);
});

export default app;
