/**
 * Standalone Browser Relational Store (IndexedDB) for Static Deployments (e.g. GitHub Pages)
 * Activated ONLY when no Express/MySQL/SQLite backend API server is reachable.
 * Never stores or embeds plaintext passwords (verifies against bcrypt hashes via bcryptjs).
 */

import bcrypt from 'bcryptjs';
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
import { getTodayIST } from '../utils/format';

const IDB_NAME = 'aditya_provisions_standalone_v1';
const IDB_STORE = 'store_state';
const IDB_KEY = 'relational_db';
const INITIAL_ADMIN_BCRYPT_HASH = '$2b$10$J2RzDysiVefMsJS.r2d.AupRn1iIZ39DQsaIzvj5KlQmVYf0EUtby';

interface UserRow extends User {
  password_hash: string;
}

interface StandaloneState {
  users: UserRow[];
  settings: StoreSettings & { demo_initialized: boolean };
  categories: (Category & { is_demo?: number })[];
  suppliers: (Supplier & { is_demo?: number })[];
  products: (Product & { is_demo?: number })[];
  batches: (StockBatch & { is_demo?: number })[];
  customers: (Customer & { is_demo?: number })[];
  purchases: (Purchase & { is_demo?: number })[];
  sales: (Sale & { is_demo?: number })[];
  movements: (InventoryMovement & { is_demo?: number })[];
  expenses: (Expense & { is_demo?: number })[];
  credits: (CustomerCredit & { is_demo?: number })[];
  notifications: (StoreNotification & { is_demo?: number })[];
}

function getISTDateTime(date = new Date()): string {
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

function addDaysIST(days: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + days * 86400000));
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.ceil((a - b) / 86400000);
}

function computeStatus(qty: number, minStock: number, current?: Product['status']): Product['status'] {
  if (current === 'Discontinued') return 'Discontinued';
  if (qty <= 0) return 'Out of Stock';
  if (qty <= minStock) return 'Low Stock';
  return 'In Stock';
}

function nextId<T extends Record<string, any>>(arr: T[], key: keyof T): number {
  return arr.length > 0 ? Math.max(...arr.map((x) => Number(x[key] || 0))) + 1 : 1;
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readStateFromIDB(): Promise<StandaloneState | null> {
  try {
    const db = await openIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as StandaloneState) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeStateToIDB(state: StandaloneState): Promise<void> {
  try {
    const db = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('IndexedDB write failed:', err);
  }
}

function createBaseState(): StandaloneState {
  const now = getISTDateTime();
  const categoriesData: [string, string, number, string, string][] = [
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

  return {
    users: [
      {
        user_id: 1,
        username: 'Anand Mohod',
        email: 'admin@adityaprovisions.local',
        password_hash: INITIAL_ADMIN_BCRYPT_HASH,
        full_name: 'Anand Mohod',
        role: 'Admin',
        phone: '',
        status: 'Active',
        created_at: now,
      },
    ],
    settings: {
      setting_id: 1,
      store_name: 'ADITYA PROVISIONS',
      application_name: 'Aditya Provisions – Store Management',
      store_type: 'Grocery & Provision Store',
      store_logo: '',
      address: '',
      phone: '',
      email: '',
      gstin: '',
      opening_time: '08:00 AM',
      closing_time: '10:00 PM',
      country: 'India',
      currency: 'INR',
      currency_symbol: '₹',
      language: 'English',
      timezone: 'Asia/Kolkata',
      date_format: 'DD-MM-YYYY',
      time_format: '12-hour',
      invoice_prefix: 'AP',
      invoice_footer: 'Thank you for shopping at Aditya Provisions! Visit again.',
      gst_enabled: true,
      default_gst_rate: 5,
      enabled_payment_methods: ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar'],
      low_stock_threshold: 10,
      expiry_alert_days: 30,
      demo_initialized: false,
      updated_at: now,
    },
    categories: categoriesData.map(([name, description, gst, icon, color], idx) => ({
      category_id: idx + 1,
      category_name: name,
      description,
      default_gst_rate: gst,
      icon_name: icon,
      color_code: color,
      status: 'Active',
      is_demo: 0,
      created_at: now,
    })),
    suppliers: [],
    products: [],
    batches: [],
    customers: [],
    purchases: [],
    sales: [],
    movements: [],
    expenses: [],
    credits: [],
    notifications: [],
  };
}

function populateDemoIntoState(state: StandaloneState): void {
  const today = getTodayIST();
  const now = getISTDateTime();

  const demoSuppliers: [string, string, string, string, string, string, number][] = [
    ['Maharashtra Wholesale Traders', 'Prakash Kulkarni', '90011 00001', 'orders@maharashtrawt.example', 'APMC Market Yard', 'Pune', 2],
    ['Shree Ganesh Distributors', 'Suresh Agarwal', '90011 00002', 'sales@shreeganesh.example', 'Grain Mandi Road', 'Nagpur', 2],
    ['Om Sai Foods & Beverages', 'Mahesh Deshmukh', '90011 00003', 'supply@omsaifoods.example', 'MIDC Distribution Hub', 'Nashik', 3],
    ['Fresh Dairy Suppliers', 'Ramesh Yadav', '90011 00004', 'milk@freshdairy.example', 'Cooperative Dairy Lane', 'Amravati', 1],
    ['Vidarbha General Suppliers', 'Nitin Joshi', '90011 00005', 'billing@vidarbhagen.example', 'Central Bazaar', 'Nagpur', 3],
  ];

  const supMap: Record<string, number> = {};
  for (const [name, contact, phone, email, addr, city, lead] of demoSuppliers) {
    let found = state.suppliers.find((s) => s.supplier_name === name);
    if (!found) {
      found = {
        supplier_id: nextId(state.suppliers, 'supplier_id'),
        supplier_name: name,
        contact_person: contact,
        phone,
        email,
        address: addr,
        city,
        gstin: '',
        outstanding_balance: 0,
        lead_time_days: lead,
        status: 'Active',
        is_demo: 1,
        created_at: now,
      };
      state.suppliers.push(found);
    }
    supMap[name] = found.supplier_id;
  }

  const catMap = Object.fromEntries(state.categories.map((c) => [c.category_name, c.category_id]));

  const demoProductsSpec: [string, string, string, string, string, string, string, number, number, number, number, number, number, number][] = [
    ['AP-101', '890105810101', 'Basmati Rice (1 kg)', 'India Gate', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'kg', 110, 130, 145, 0, 50, 15, 300],
    ['AP-102', '890105810102', 'Kolam Rice (1 kg)', 'Local Brand', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'kg', 48, 55, 62, 0, 80, 20, 280],
    ['AP-103', '890105810103', 'Toor Dal (1 kg)', 'Tata Sampann', 'Pulses & Dals', 'Maharashtra Wholesale Traders', 'kg', 145, 165, 180, 0, 40, 15, 250],
    ['AP-104', '890105810104', 'Chana Dal (1 kg)', 'Local Brand', 'Pulses & Dals', 'Maharashtra Wholesale Traders', 'kg', 65, 78, 85, 0, 35, 12, 240],
    ['AP-105', '890105810105', 'Wheat Flour (5 kg)', 'Aashirvaad', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'packet', 210, 245, 265, 0, 30, 10, 180],
    ['AP-106', '890105810106', 'Poha (1 kg)', 'Local Brand', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'kg', 45, 55, 60, 0, 40, 15, 190],
    ['AP-107', '890105810107', 'Sunflower Oil (1 L)', 'Fortune', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 135, 155, 170, 5, 40, 12, 270],
    ['AP-108', '890105810108', 'Soybean Oil (1 L)', 'Saffola', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 125, 145, 160, 5, 35, 12, 270],
    ['AP-109', '890105810109', 'Mustard Oil (1 L)', 'Fortune', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 145, 165, 180, 5, 25, 10, 260],
    ['AP-110', '890105810110', 'Groundnut Oil (1 L)', 'Local Brand', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 165, 190, 210, 5, 20, 10, 240],
    ['AP-111', '890105810111', 'Milk (500 ml)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 26, 28, 28, 5, 30, 15, 4],
    ['AP-112', '890105810112', 'Butter (100 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 52, 58, 60, 5, 20, 10, 22],
    ['AP-113', '890105810113', 'Cheese (200 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 90, 105, 115, 5, 15, 8, 26],
    ['AP-114', '890105810114', 'Ghee (1 L)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'bottle', 550, 610, 640, 12, 12, 5, 180],
    ['AP-115', '890105810115', 'Paneer (200 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 75, 85, 92, 5, 15, 8, 11],
    ['AP-116', '890105810116', 'Parle-G (100 g)', 'Parle', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 9, 10, 10, 12, 100, 25, 150],
    ['AP-117', '890105810117', 'Good Day (120 g)', 'Britannia', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 27, 30, 32, 12, 70, 20, 140],
    ['AP-118', '890105810118', 'Marie Gold (120 g)', 'Britannia', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 25, 30, 30, 12, 60, 20, 140],
    ['AP-119', '890105810119', 'Hide & Seek (100 g)', 'Parle', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 25, 30, 30, 12, 45, 15, 130],
    ['AP-120', '890105810120', 'Kurkure (90 g)', 'PepsiCo', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 18, 20, 20, 12, 80, 25, 90],
    ['AP-121', '890105810121', 'Lays Chips (50 g)', 'PepsiCo', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 18, 20, 20, 12, 90, 25, 90],
    ['AP-122', '890105810122', 'Turmeric Powder (100 g)', 'Everest', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 30, 35, 38, 5, 40, 15, 300],
    ['AP-123', '890105810123', 'Red Chilli Powder (100 g)', 'Everest', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 35, 42, 45, 5, 35, 15, 300],
    ['AP-124', '890105810124', 'Garam Masala (100 g)', 'MDH', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 75, 85, 92, 5, 25, 10, 280],
    ['AP-125', '890105810125', 'Coriander Powder (100 g)', 'Everest', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 32, 38, 42, 5, 30, 10, 280],
    ['AP-126', '890105810126', 'Cumin Seeds (100 g)', 'Local Brand', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 35, 42, 48, 5, 30, 10, 260],
    ['AP-127', '890105810127', 'Coca-Cola (750 ml)', 'Coca-Cola', 'Beverages', 'Om Sai Foods & Beverages', 'bottle', 35, 40, 40, 12, 40, 15, 120],
    ['AP-128', '890105810128', 'Sprite (750 ml)', 'Coca-Cola', 'Beverages', 'Om Sai Foods & Beverages', 'bottle', 35, 40, 40, 12, 35, 15, 120],
    ['AP-129', '890105810129', 'Real Juice (1 L)', 'Dabur', 'Beverages', 'Om Sai Foods & Beverages', 'packet', 90, 105, 120, 12, 20, 10, 150],
    ['AP-130', '890105810130', 'Tea Powder (500 g)', 'Tata Tea', 'Beverages', 'Om Sai Foods & Beverages', 'packet', 210, 235, 255, 5, 25, 10, 240],
    ['AP-131', '890105810131', 'Coffee (100 g)', 'Nescafe', 'Beverages', 'Om Sai Foods & Beverages', 'bottle', 130, 150, 165, 12, 20, 8, 280],
    ['AP-132', '890105810132', 'Bathing Soap (100 g)', 'Lux', 'Personal Care', 'Vidarbha General Suppliers', 'pcs', 30, 35, 38, 18, 50, 15, 360],
    ['AP-133', '890105810133', 'Shampoo (180 ml)', 'Clinic Plus', 'Personal Care', 'Vidarbha General Suppliers', 'bottle', 95, 110, 125, 18, 25, 10, 360],
    ['AP-134', '890105810134', 'Toothpaste (150 g)', 'Colgate', 'Personal Care', 'Vidarbha General Suppliers', 'pcs', 90, 105, 115, 18, 35, 12, 360],
    ['AP-135', '890105810135', 'Hair Oil (200 ml)', 'Parachute', 'Personal Care', 'Vidarbha General Suppliers', 'bottle', 90, 105, 118, 18, 25, 10, 360],
    ['AP-136', '890105810136', 'Handwash (200 ml)', 'Dettol', 'Personal Care', 'Vidarbha General Suppliers', 'bottle', 75, 90, 99, 18, 20, 8, 360],
    ['AP-137', '890105810137', 'Detergent Powder (1 kg)', 'Surf Excel', 'Household Products', 'Vidarbha General Suppliers', 'packet', 110, 130, 145, 18, 35, 12, 360],
    ['AP-138', '890105810138', 'Dishwash Bar (200 g)', 'Vim', 'Household Products', 'Vidarbha General Suppliers', 'pcs', 18, 22, 24, 18, 50, 15, 360],
    ['AP-139', '890105810139', 'Floor Cleaner (500 ml)', 'Lizol', 'Household Products', 'Vidarbha General Suppliers', 'bottle', 95, 110, 125, 18, 20, 8, 360],
    ['AP-140', '890105810140', 'Toilet Cleaner (500 ml)', 'Harpic', 'Household Products', 'Vidarbha General Suppliers', 'bottle', 90, 105, 118, 18, 20, 8, 360],
    ['AP-141', '890105810141', 'Garbage Bags (Pack)', 'Local Brand', 'Household Products', 'Vidarbha General Suppliers', 'packet', 35, 45, 50, 18, 30, 10, 360],
    ['AP-142', '890105810142', 'Moong Dal (1 kg)', 'Tata Sampann', 'Pulses & Dals', 'Maharashtra Wholesale Traders', 'kg', 128, 150, 165, 0, 4, 15, 220],
    ['AP-143', '890105810143', 'Iodized Salt (1 kg)', 'Tata', 'Sugar & Salt', 'Vidarbha General Suppliers', 'packet', 21, 28, 28, 0, 6, 20, 360],
    ['AP-144', '890105810144', 'Sugar (1 kg)', 'Local Brand', 'Sugar & Salt', 'Maharashtra Wholesale Traders', 'kg', 40, 46, 50, 5, 5, 20, 300],
    ['AP-145', '890105810145', 'Maggi Masala Noodles (4-Pack)', 'Nestle', 'Packaged Foods', 'Om Sai Foods & Beverages', 'packet', 48, 56, 60, 12, 0, 12, 180],
    ['AP-146', '890105810146', 'Whole Cashews / Kaju (250 g)', 'Local Brand', 'Dry Fruits', 'Maharashtra Wholesale Traders', 'packet', 210, 260, 290, 12, 0, 10, 200],
    ['AP-147', '890105810147', 'Fresh Curd / Dahi (400 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'pcs', 30, 36, 38, 5, 18, 10, 6],
  ];

  const demoBillsPlan: { dayOffset: number; time: string; custIdx: number | null; method: PaymentMethod; paidRatio?: number; items: [string, number][] }[] = [
    { dayOffset: 0, time: '09:15:00', custIdx: 0, method: 'UPI', items: [['AP-101', 2], ['AP-107', 1], ['AP-111', 2]] },
    { dayOffset: 0, time: '10:30:00', custIdx: 1, method: 'Cash', items: [['AP-105', 1], ['AP-116', 4], ['AP-122', 2]] },
    { dayOffset: 0, time: '11:45:00', custIdx: null, method: 'UPI', items: [['AP-127', 2], ['AP-120', 3], ['AP-121', 2]] },
    { dayOffset: 0, time: '13:20:00', custIdx: 2, method: 'Card', items: [['AP-114', 1], ['AP-130', 1], ['AP-137', 1]] },
    { dayOffset: 0, time: '16:10:00', custIdx: 3, method: 'Credit / Udhaar', paidRatio: 0, items: [['AP-103', 2], ['AP-109', 1], ['AP-124', 1]] },
    { dayOffset: 0, time: '18:40:00', custIdx: 4, method: 'UPI', items: [['AP-115', 2], ['AP-112', 1], ['AP-134', 1]] },
    { dayOffset: 1, time: '09:50:00', custIdx: 5, method: 'Cash', items: [['AP-102', 4], ['AP-104', 2], ['AP-123', 1]] },
    { dayOffset: 1, time: '12:15:00', custIdx: 6, method: 'UPI', items: [['AP-108', 2], ['AP-117', 2], ['AP-129', 1]] },
    { dayOffset: 1, time: '15:30:00', custIdx: null, method: 'Card', items: [['AP-133', 1], ['AP-135', 1], ['AP-138', 3]] },
    { dayOffset: 1, time: '19:15:00', custIdx: 7, method: 'Credit / Udhaar', paidRatio: 0.5, items: [['AP-101', 3], ['AP-110', 1]] },
    { dayOffset: 2, time: '11:00:00', custIdx: 8, method: 'UPI', items: [['AP-105', 2], ['AP-107', 2], ['AP-132', 4]] },
    { dayOffset: 2, time: '17:25:00', custIdx: null, method: 'Cash', items: [['AP-128', 2], ['AP-118', 2], ['AP-119', 2]] },
    { dayOffset: 3, time: '10:15:00', custIdx: 9, method: 'Card', items: [['AP-114', 1], ['AP-131', 1], ['AP-139', 1]] },
    { dayOffset: 4, time: '14:05:00', custIdx: 0, method: 'UPI', items: [['AP-106', 3], ['AP-125', 2], ['AP-126', 2]] },
    { dayOffset: 4, time: '18:50:00', custIdx: 2, method: 'Credit / Udhaar', paidRatio: 0, items: [['AP-103', 3], ['AP-130', 1]] },
    { dayOffset: 5, time: '12:40:00', custIdx: 3, method: 'Cash', items: [['AP-113', 2], ['AP-140', 1], ['AP-141', 2]] },
    { dayOffset: 6, time: '16:20:00', custIdx: 1, method: 'UPI', items: [['AP-102', 5], ['AP-136', 2], ['AP-147', 2]] },
    { dayOffset: 9, time: '11:30:00', custIdx: 4, method: 'Cash', items: [['AP-101', 4], ['AP-107', 2]] },
    { dayOffset: 12, time: '15:10:00', custIdx: 5, method: 'UPI', items: [['AP-105', 2], ['AP-137', 2], ['AP-134', 2]] },
    { dayOffset: 15, time: '18:00:00', custIdx: 6, method: 'Card', items: [['AP-114', 2], ['AP-129', 2]] },
    { dayOffset: 18, time: '10:45:00', custIdx: 7, method: 'UPI', items: [['AP-108', 3], ['AP-122', 3], ['AP-123', 2]] },
    { dayOffset: 22, time: '13:15:00', custIdx: 8, method: 'Cash', items: [['AP-116', 10], ['AP-117', 5], ['AP-120', 5]] },
    { dayOffset: 26, time: '17:35:00', custIdx: 9, method: 'UPI', items: [['AP-109', 2], ['AP-124', 2], ['AP-131', 1]] },
    { dayOffset: 31, time: '11:20:00', custIdx: 0, method: 'Card', items: [['AP-101', 3], ['AP-103', 2], ['AP-132', 5]] },
    { dayOffset: 34, time: '16:50:00', custIdx: 1, method: 'Cash', items: [['AP-110', 2], ['AP-139', 2], ['AP-140', 2]] },
  ];

  const soldBySku = new Map<string, number>();
  for (const b of demoBillsPlan) {
    for (const [sku, q] of b.items) {
      soldBySku.set(sku, (soldBySku.get(sku) || 0) + q);
    }
  }

  const prodBySku: Record<string, Product & { is_demo?: number }> = {};
  for (const [sku, barcode, name, brand, catName, supName, unit, buy, sell, mrp, gst, targetQty, minStock, expDays] of demoProductsSpec) {
    let p = state.products.find((x) => x.sku === sku);
    if (!p) {
      const openingQty = targetQty + (soldBySku.get(sku) || 0);
      const batchNo = `B-${sku.replace('AP-', '')}`;
      const expDate = addDaysIST(expDays);
      p = {
        product_id: nextId(state.products, 'product_id'),
        sku,
        barcode,
        product_name: name,
        brand,
        image_url: '',
        category_id: catMap[catName] || 1,
        supplier_id: supMap[supName] || 1,
        category_name: catName,
        supplier_name: supName,
        unit,
        purchase_price: buy,
        selling_price: sell,
        mrp,
        gst_rate: gst,
        quantity: openingQty,
        min_stock: minStock,
        manufacturing_date: today,
        expiry_date: expDate,
        batch_number: batchNo,
        status: computeStatus(targetQty, minStock),
        is_demo: 1,
        created_at: now,
        updated_at: now,
      };
      state.products.push(p);
      const batch: StockBatch & { is_demo?: number } = {
        batch_id: nextId(state.batches, 'batch_id'),
        product_id: p.product_id,
        product_name: p.product_name,
        sku: p.sku,
        unit: p.unit,
        category_name: p.category_name,
        batch_number: batchNo,
        quantity_received: openingQty,
        quantity_remaining: openingQty,
        purchase_price: buy,
        manufacturing_date: today,
        expiry_date: expDate,
        is_demo: 1,
      };
      state.batches.push(batch);
      state.movements.unshift({
        movement_id: nextId(state.movements, 'movement_id'),
        product_id: p.product_id,
        batch_id: batch.batch_id,
        product_name: p.product_name,
        sku: p.sku,
        movement_type: 'STOCK_ADDED',
        quantity_changed: openingQty,
        balance_quantity: openingQty,
        reference_id: `OPEN-${sku}`,
        user_id: 1,
        user_name: 'Anand Mohod',
        notes: 'Opening demo stock',
        is_demo: 1,
        created_at: now,
      });
    }
    prodBySku[sku] = p;
  }

  const demoCustomers: [string, string, string, string][] = [
    ['Rahul Sharma', '90000 00001', 'rahul.sharma@example.test', 'Gandhi Nagar'],
    ['Amit Patil', '90000 00002', 'amit.patil@example.test', 'Shivaji Colony'],
    ['Priya Deshmukh', '90000 00003', 'priya.d@example.test', 'Tilak Road'],
    ['Sneha Kulkarni', '90000 00004', 'sneha.k@example.test', 'Station Road'],
    ['Rohit Thakare', '90000 00005', 'rohit.t@example.test', 'Ramdaspeth'],
    ['Akash Wankhede', '90000 00006', 'akash.w@example.test', 'Camp Area'],
    ['Pooja Joshi', '90000 00007', 'pooja.j@example.test', 'Nehru Nagar'],
    ['Sagar Patil', '90000 00008', 'sagar.p@example.test', 'Civil Lines'],
    ['Neha Sharma', '90000 00009', 'neha.s@example.test', 'Shastri Nagar'],
    ['Kunal Deshmukh', '90000 00010', 'kunal.d@example.test', 'Patel Chowk'],
  ];

  const custIds: number[] = [];
  for (const [name, mobile, email, addr] of demoCustomers) {
    let c = state.customers.find((x) => x.mobile === mobile);
    if (!c) {
      c = {
        customer_id: nextId(state.customers, 'customer_id'),
        customer_name: name,
        mobile,
        email,
        address: addr,
        total_purchases: 0,
        total_payments: 0,
        outstanding_balance: 0,
        loyalty_points: 0,
        is_demo: 1,
        registered_at: now,
      };
      state.customers.push(c);
    }
    custIds.push(c.customer_id);
  }

  if (!state.purchases.some((p) => p.is_demo === 1)) {
    const supPurchaseSamples: [string, [string, number][], 'Paid' | 'Partial', number][] = [
      ['Maharashtra Wholesale Traders', [['AP-101', 20], ['AP-103', 15], ['AP-105', 10]], 'Paid', 5],
      ['Shree Ganesh Distributors', [['AP-107', 20], ['AP-108', 15], ['AP-122', 20]], 'Paid', 4],
      ['Om Sai Foods & Beverages', [['AP-116', 50], ['AP-127', 20], ['AP-130', 10]], 'Partial', 3],
      ['Fresh Dairy Suppliers', [['AP-111', 30], ['AP-114', 6], ['AP-115', 10]], 'Paid', 2],
      ['Vidarbha General Suppliers', [['AP-132', 25], ['AP-137', 15], ['AP-134', 15]], 'Paid', 1],
    ];
    for (let i = 0; i < supPurchaseSamples.length; i++) {
      const [supName, lines, payStatus, daysAgo] = supPurchaseSamples[i];
      const poNo = `PO-2026-${String(i + 1).padStart(4, '0')}`;
      if (state.purchases.some((x) => x.purchase_invoice_no === poNo)) continue;
      let subtotal = 0;
      let tax = 0;
      const items = lines.map(([sku, q]) => {
        const p = prodBySku[sku];
        const base = Number((q * p.purchase_price).toFixed(2));
        const t = Number(((base * p.gst_rate) / 100).toFixed(2));
        subtotal += base;
        tax += t;
        return {
          product_id: p.product_id,
          product_name: p.product_name,
          sku: p.sku,
          unit: p.unit,
          quantity: q,
          unit_cost: p.purchase_price,
          gst_rate: p.gst_rate,
          tax_amount: t,
          total_cost: Number((base + t).toFixed(2)),
          batch_number: p.batch_number,
          expiry_date: p.expiry_date,
        };
      });
      const totalAmt = Number((subtotal + tax).toFixed(2));
      const paidAmt = payStatus === 'Paid' ? totalAmt : Number((totalAmt * 0.6).toFixed(2));
      const supObj = state.suppliers.find((s) => s.supplier_id === supMap[supName]);
      if (supObj && totalAmt - paidAmt > 0) {
        supObj.outstanding_balance = Number((supObj.outstanding_balance + (totalAmt - paidAmt)).toFixed(2));
      }
      state.purchases.unshift({
        purchase_id: nextId(state.purchases, 'purchase_id'),
        purchase_invoice_no: poNo,
        supplier_id: supMap[supName],
        supplier_name: supName,
        user_id: 1,
        user_name: 'Anand Mohod',
        purchase_date: `${addDaysIST(-daysAgo)} 10:30:00`,
        subtotal: Number(subtotal.toFixed(2)),
        tax_amount: Number(tax.toFixed(2)),
        total_amount: totalAmt,
        amount_paid: paidAmt,
        payment_status: payStatus,
        received_status: 'Received',
        notes: 'Demo wholesale restock',
        is_demo: 1,
        items,
      });
    }
  }

  if (!state.sales.some((s) => s.is_demo === 1)) {
    for (let idx = 0; idx < demoBillsPlan.length; idx++) {
      const plan = demoBillsPlan[idx];
      const invNo = `AP-2026-${String(idx + 1).padStart(4, '0')}`;
      if (state.sales.some((x) => x.invoice_no === invNo)) continue;
      const saleDate = `${addDaysIST(-plan.dayOffset)} ${plan.time}`;
      const custId = plan.custIdx !== null ? custIds[plan.custIdx] : null;
      const cust = custId ? state.customers.find((c) => c.customer_id === custId) || null : null;

      let subtotal = 0;
      let totalTax = 0;
      const saleItems = plan.items.map(([sku, qty]) => {
        const p = prodBySku[sku];
        const base = Number((qty * p.selling_price).toFixed(2));
        const t = Number(((base * p.gst_rate) / 100).toFixed(2));
        subtotal += base;
        totalTax += t;

        p.quantity = Math.max(0, Number((p.quantity - qty).toFixed(3)));
        p.status = computeStatus(p.quantity, p.min_stock, p.status);
        const batch = state.batches.find((b) => b.product_id === p.product_id && b.is_demo === 1);
        if (batch) batch.quantity_remaining = Math.max(0, Number((batch.quantity_remaining - qty).toFixed(3)));

        state.movements.unshift({
          movement_id: nextId(state.movements, 'movement_id'),
          product_id: p.product_id,
          product_name: p.product_name,
          sku: p.sku,
          movement_type: 'STOCK_SOLD',
          quantity_changed: -qty,
          balance_quantity: p.quantity,
          reference_id: invNo,
          user_id: 1,
          user_name: 'Anand Mohod',
          notes: `Demo bill ${invNo}`,
          is_demo: 1,
          created_at: saleDate,
        });

        return {
          product_id: p.product_id,
          product_name: p.product_name,
          sku: p.sku,
          unit: p.unit,
          quantity: qty,
          unit_price: p.selling_price,
          mrp: p.mrp,
          gst_rate: p.gst_rate,
          tax_amount: t,
          discount_amount: 0,
          total_price: Number((base + t).toFixed(2)),
          cost_price: p.purchase_price,
        };
      });

      const totalAmt = Number((subtotal + totalTax).toFixed(2));
      const paidAmt = plan.method === 'Credit / Udhaar' ? Number((totalAmt * (plan.paidRatio ?? 0)).toFixed(2)) : totalAmt;
      const balanceDue = Number((totalAmt - paidAmt).toFixed(2));
      const payStatus = balanceDue <= 0.01 ? 'Paid' : paidAmt > 0 ? 'Partial' : 'Unpaid';

      const saleId = nextId(state.sales, 'sale_id');
      state.sales.unshift({
        sale_id: saleId,
        invoice_no: invNo,
        customer_id: cust?.customer_id || null,
        customer_name: cust?.customer_name || 'Walk-in Customer',
        customer_mobile: cust?.mobile,
        user_id: 1,
        user_name: 'Anand Mohod',
        sale_date: saleDate,
        subtotal: Number(subtotal.toFixed(2)),
        discount_amount: 0,
        discount_code: '',
        tax_amount: Number(totalTax.toFixed(2)),
        total_amount: totalAmt,
        amount_paid: paidAmt,
        balance_due: balanceDue,
        payment_method: plan.method,
        payment_status: payStatus,
        status: 'COMPLETED',
        notes: 'Demo transaction',
        is_demo: 1,
        items: saleItems,
        payment: {
          payment_id: saleId,
          reference_type: 'SALE',
          reference_id: invNo,
          sale_id: saleId,
          customer_id: cust?.customer_id || null,
          payment_method: plan.method,
          amount_paid: paidAmt,
          payment_date: saleDate,
          payment_reference: invNo,
          status: 'Success',
        },
      });

      if (cust) {
        cust.total_purchases = Number((cust.total_purchases + totalAmt).toFixed(2));
        cust.total_payments = Number((cust.total_payments + paidAmt).toFixed(2));
        cust.outstanding_balance = Number((cust.outstanding_balance + balanceDue).toFixed(2));
        cust.loyalty_points += Math.floor(totalAmt / 100);
        if (balanceDue > 0) {
          state.credits.unshift({
            credit_id: nextId(state.credits, 'credit_id'),
            customer_id: cust.customer_id,
            sale_id: saleId,
            transaction_type: 'CREDIT_GIVEN',
            amount: balanceDue,
            balance_after: cust.outstanding_balance,
            payment_method: plan.method,
            notes: `Udhaar on ${invNo}`,
            is_demo: 1,
            created_at: saleDate,
          });
        }
      }
    }
  }

  if (!state.expenses.some((e) => e.is_demo === 1)) {
    const exps: [string, number, string, Expense['payment_method'], string][] = [
      ['Electricity Bill', 1850, addDaysIST(-5), 'UPI', 'Monthly shop meter bill (demo)'],
      ['Packaging', 420, addDaysIST(-2), 'Cash', 'Carry bags & packing rolls (demo)'],
      ['Transportation', 350, today, 'Cash', 'Morning market tempo freight (demo)'],
    ];
    for (const [category, amount, expense_date, payment_method, description] of exps) {
      state.expenses.unshift({
        expense_id: nextId(state.expenses, 'expense_id'),
        category,
        amount,
        expense_date,
        payment_method,
        description,
        user_id: 1,
        user_name: 'Anand Mohod',
        is_demo: 1,
        created_at: now,
      });
    }
  }

  state.settings.demo_initialized = true;
}

function syncNotificationsInState(state: StandaloneState): void {
  const today = getTodayIST();
  const expiryDays = Number(state.settings.expiry_alert_days || 30);
  const readMap = new Map(state.notifications.map((n) => [`${n.type}:${n.related_id}`, n.is_read]));
  state.notifications = state.notifications.filter((n) => !['LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRY'].includes(n.type));

  for (const p of state.products) {
    if (p.status === 'Discontinued') continue;
    if (p.quantity <= 0) {
      state.notifications.push({
        notification_id: nextId(state.notifications, 'notification_id'),
        type: 'OUT_OF_STOCK',
        severity: 'critical',
        title: `Out of Stock: ${p.product_name}`,
        message: `${p.product_name} has 0 stock remaining.`,
        related_entity: 'product',
        related_id: p.product_id,
        is_read: readMap.get(`OUT_OF_STOCK:${p.product_id}`) || false,
        created_at: getISTDateTime(),
      });
    } else if (p.quantity <= p.min_stock) {
      state.notifications.push({
        notification_id: nextId(state.notifications, 'notification_id'),
        type: 'LOW_STOCK',
        severity: 'warning',
        title: `Low Stock: ${p.product_name}`,
        message: `${p.product_name} is at ${p.quantity} (min ${p.min_stock}).`,
        related_entity: 'product',
        related_id: p.product_id,
        is_read: readMap.get(`LOW_STOCK:${p.product_id}`) || false,
        created_at: getISTDateTime(),
      });
    }
    if (p.expiry_date && p.quantity > 0) {
      const daysLeft = daysBetween(p.expiry_date, today);
      if (daysLeft <= expiryDays) {
        state.notifications.push({
          notification_id: nextId(state.notifications, 'notification_id'),
          type: 'EXPIRY',
          severity: daysLeft <= 7 ? 'critical' : 'warning',
          title: daysLeft < 0 ? `Expired: ${p.product_name}` : `Expiring Soon: ${p.product_name}`,
          message:
            daysLeft < 0
              ? `${p.product_name} expired ${Math.abs(daysLeft)} day(s) ago (${p.expiry_date}).`
              : `${p.product_name} expires in ${daysLeft} day(s) (${p.expiry_date}).`,
          related_entity: 'product',
          related_id: p.product_id,
          is_read: readMap.get(`EXPIRY:${p.product_id}`) || false,
          created_at: getISTDateTime(),
        });
      }
    }
  }
}

let cachedState: StandaloneState | null = null;
let currentUserId = 1;

async function getState(): Promise<StandaloneState> {
  if (cachedState) return cachedState;
  let state = await readStateFromIDB();
  if (!state) {
    state = createBaseState();
    populateDemoIntoState(state);
    syncNotificationsInState(state);
    await writeStateToIDB(state);
  }
  cachedState = state;
  return state;
}

async function saveState(state: StandaloneState): Promise<void> {
  syncNotificationsInState(state);
  cachedState = state;
  await writeStateToIDB(state);
}

function getSafeUser(u: UserRow): User {
  const { password_hash: _ph, ...safe } = u;
  return safe;
}

function ensureAdmin(state: StandaloneState): void {
  const actor = state.users.find((u) => u.user_id === currentUserId);
  if (!actor || actor.role !== 'Admin') {
    throw new Error('Admin permission required for this action.');
  }
}

export const standaloneApi = {
  async getHealth() {
    await getState();
    return { status: 'online', store: 'ADITYA PROVISIONS', engine: 'indexeddb', ist_date: getTodayIST() };
  },

  async login(username: string, password: string) {
    const state = await getState();
    const user = state.users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() || u.email.toLowerCase() === username.trim().toLowerCase()
    );
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      throw new Error('Invalid username or password.');
    }
    if (user.status !== 'Active') throw new Error('Account is inactive.');
    currentUserId = user.user_id;
    const token = btoa(JSON.stringify({ user_id: user.user_id, role: user.role, standalone: true }));
    return { token, user: getSafeUser(user) };
  },

  async getMe(token: string) {
    const state = await getState();
    const parsed = JSON.parse(atob(token));
    const user = state.users.find((u) => u.user_id === parsed.user_id);
    if (!user || user.status !== 'Active') throw new Error('Session expired.');
    currentUserId = user.user_id;
    return { user: getSafeUser(user) };
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const state = await getState();
    const user = state.users.find((u) => u.user_id === currentUserId);
    if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) {
      throw new Error('Current password is incorrect.');
    }
    if (newPassword.length < 6) throw new Error('New password must be at least 6 characters.');
    user.password_hash = bcrypt.hashSync(newPassword, 10);
    await saveState(state);
    return { message: 'Password updated successfully.' };
  },

  async getUsers() {
    const state = await getState();
    ensureAdmin(state);
    return state.users.map(getSafeUser);
  },

  async createUser(data: { username: string; email: string; password: string; full_name: string; role: 'Admin' | 'Staff'; phone?: string }) {
    const state = await getState();
    ensureAdmin(state);
    if (state.users.some((u) => u.username.toLowerCase() === data.username.trim().toLowerCase())) {
      throw new Error('Username already exists.');
    }
    const newUser: UserRow = {
      user_id: nextId(state.users, 'user_id'),
      username: data.username.trim(),
      email: data.email.trim(),
      password_hash: bcrypt.hashSync(data.password, 10),
      full_name: data.full_name.trim(),
      role: data.role,
      phone: data.phone || '',
      status: 'Active',
      created_at: getISTDateTime(),
    };
    state.users.push(newUser);
    await saveState(state);
    return getSafeUser(newUser);
  },

  async updateUser(id: number, data: Partial<User> & { password?: string }) {
    const state = await getState();
    ensureAdmin(state);
    const u = state.users.find((x) => x.user_id === id);
    if (!u) throw new Error('User not found.');
    if (data.full_name) u.full_name = data.full_name;
    if (data.email) u.email = data.email;
    if (data.role) u.role = data.role;
    if (data.status) u.status = data.status;
    if (data.password && data.password.length >= 6) u.password_hash = bcrypt.hashSync(data.password, 10);
    await saveState(state);
    return getSafeUser(u);
  },

  async getSettings() {
    const state = await getState();
    return state.settings;
  },

  async updateSettings(data: Partial<StoreSettings>) {
    const state = await getState();
    ensureAdmin(state);
    state.settings = { ...state.settings, ...data, updated_at: getISTDateTime() };
    await saveState(state);
    return state.settings;
  },

  async exportBackup() {
    const state = await getState();
    ensureAdmin(state);
    const { users: _u, ...rest } = state;
    return { exported_at: getISTDateTime(), store: 'ADITYA PROVISIONS', data: rest };
  },

  async clearStoreData() {
    const state = await getState();
    ensureAdmin(state);
    state.suppliers = [];
    state.products = [];
    state.batches = [];
    state.customers = [];
    state.purchases = [];
    state.sales = [];
    state.movements = [];
    state.expenses = [];
    state.credits = [];
    state.notifications = [];
    await saveState(state);
    return { message: 'Store data cleared.' };
  },

  async getDemoStatus() {
    const state = await getState();
    ensureAdmin(state);
    const count = <T extends { is_demo?: number }>(arr: T[]) => ({
      demo: arr.filter((x) => x.is_demo === 1).length,
      genuine: arr.filter((x) => !x.is_demo).length,
    });
    return {
      demo_initialized: state.settings.demo_initialized,
      counts: {
        products: count(state.products),
        customers: count(state.customers),
        suppliers: count(state.suppliers),
        purchases: count(state.purchases),
        sales: count(state.sales),
        expenses: count(state.expenses),
      },
    };
  },

  async loadDemoData() {
    const state = await getState();
    ensureAdmin(state);
    populateDemoIntoState(state);
    await saveState(state);
    return { message: 'Demo grocery data loaded.', status: await this.getDemoStatus() };
  },

  async resetDemoData() {
    const state = await getState();
    ensureAdmin(state);
    const usedProdIds = new Set<number>();
    for (const s of state.sales.filter((x) => !x.is_demo)) {
      s.items.forEach((i) => usedProdIds.add(i.product_id));
    }
    for (const p of state.purchases.filter((x) => !x.is_demo)) {
      p.items.forEach((i) => usedProdIds.add(i.product_id));
    }
    const usedCustIds = new Set(state.sales.filter((x) => !x.is_demo && x.customer_id).map((x) => x.customer_id!));
    state.sales = state.sales.filter((x) => !x.is_demo);
    state.purchases = state.purchases.filter((x) => !x.is_demo);
    state.expenses = state.expenses.filter((x) => !x.is_demo);
    state.credits = state.credits.filter((x) => !x.is_demo);
    state.movements = state.movements.filter((x) => !x.is_demo);
    state.batches = state.batches.filter((x) => !x.is_demo);
    state.products = state.products.filter((x) => !x.is_demo || usedProdIds.has(x.product_id));
    state.customers = state.customers.filter((x) => !x.is_demo || usedCustIds.has(x.customer_id));
    const usedSupIds = new Set([
      ...state.products.map((x) => x.supplier_id),
      ...state.purchases.map((x) => x.supplier_id),
    ]);
    state.suppliers = state.suppliers.filter((x) => !x.is_demo || usedSupIds.has(x.supplier_id));
    populateDemoIntoState(state);
    await saveState(state);
    return { message: 'Demo data reset cleanly (genuine records preserved).', status: await this.getDemoStatus() };
  },

  async clearDemoTransactions() {
    const state = await getState();
    ensureAdmin(state);
    state.sales = state.sales.filter((x) => !x.is_demo);
    state.purchases = state.purchases.filter((x) => !x.is_demo);
    state.expenses = state.expenses.filter((x) => !x.is_demo);
    state.credits = state.credits.filter((x) => !x.is_demo);
    state.movements = state.movements.filter((x) => !x.is_demo);
    for (const c of state.customers.filter((x) => x.is_demo === 1)) {
      const custSales = state.sales.filter((s) => s.customer_id === c.customer_id && s.status === 'COMPLETED');
      c.total_purchases = custSales.reduce((sum, s) => sum + s.total_amount, 0);
      c.total_payments = custSales.reduce((sum, s) => sum + s.amount_paid, 0);
      c.outstanding_balance = custSales.reduce((sum, s) => sum + s.balance_due, 0);
    }
    await saveState(state);
    return { message: 'Demo transactions cleared (catalog & genuine records preserved).', status: await this.getDemoStatus() };
  },

  async getCategories() {
    const state = await getState();
    return state.categories.map((c) => ({
      ...c,
      product_count: state.products.filter((p) => p.category_id === c.category_id).length,
    }));
  },

  async createCategory(data: Partial<Category>) {
    const state = await getState();
    ensureAdmin(state);
    if (!data.category_name?.trim()) throw new Error('Category name is required.');
    const cat: Category & { is_demo?: number } = {
      category_id: nextId(state.categories, 'category_id'),
      category_name: data.category_name.trim(),
      description: data.description || '',
      default_gst_rate: Number(data.default_gst_rate ?? 5),
      icon_name: data.icon_name || 'Layers',
      color_code: data.color_code || '#15803D',
      status: data.status || 'Active',
      is_demo: 0,
      created_at: getISTDateTime(),
    };
    state.categories.push(cat);
    await saveState(state);
    return { ...cat, product_count: 0 };
  },

  async updateCategory(id: number, data: Partial<Category>) {
    const state = await getState();
    ensureAdmin(state);
    const cat = state.categories.find((c) => c.category_id === id);
    if (!cat) throw new Error('Category not found.');
    Object.assign(cat, data);
    await saveState(state);
    return cat;
  },

  async deleteCategory(id: number) {
    const state = await getState();
    ensureAdmin(state);
    if (state.products.some((p) => p.category_id === id)) {
      throw new Error('Cannot delete category with assigned products.');
    }
    state.categories = state.categories.filter((c) => c.category_id !== id);
    await saveState(state);
    return { deleted: true };
  },

  async getSuppliers() {
    const state = await getState();
    return state.suppliers.map((s) => {
      const supPos = state.purchases.filter((p) => p.supplier_id === s.supplier_id);
      return {
        ...s,
        total_purchases_amount: supPos.reduce((sum, p) => sum + p.total_amount, 0),
        purchase_count: supPos.length,
      };
    });
  },

  async createSupplier(data: Partial<Supplier>) {
    const state = await getState();
    ensureAdmin(state);
    if (!data.supplier_name?.trim() || !data.phone?.trim()) throw new Error('Supplier name and phone are required.');
    const sup: Supplier & { is_demo?: number } = {
      supplier_id: nextId(state.suppliers, 'supplier_id'),
      supplier_name: data.supplier_name.trim(),
      contact_person: data.contact_person || '',
      phone: data.phone.trim(),
      email: data.email || '',
      address: data.address || '',
      city: data.city || '',
      gstin: data.gstin || '',
      outstanding_balance: 0,
      lead_time_days: Number(data.lead_time_days || 2),
      status: data.status || 'Active',
      is_demo: 0,
      created_at: getISTDateTime(),
    };
    state.suppliers.unshift(sup);
    await saveState(state);
    return { ...sup, total_purchases_amount: 0, purchase_count: 0 };
  },

  async updateSupplier(id: number, data: Partial<Supplier>) {
    const state = await getState();
    ensureAdmin(state);
    const s = state.suppliers.find((x) => x.supplier_id === id);
    if (!s) throw new Error('Supplier not found.');
    Object.assign(s, data);
    await saveState(state);
    return s;
  },

  async deleteSupplier(id: number) {
    const state = await getState();
    ensureAdmin(state);
    if (state.products.some((p) => p.supplier_id === id) || state.purchases.some((p) => p.supplier_id === id)) {
      throw new Error('Cannot delete supplier linked to products or purchases.');
    }
    state.suppliers = state.suppliers.filter((x) => x.supplier_id !== id);
    await saveState(state);
    return { deleted: true };
  },

  async paySupplier(id: number, data: { amount: number }) {
    const state = await getState();
    ensureAdmin(state);
    const s = state.suppliers.find((x) => x.supplier_id === id);
    if (!s) throw new Error('Supplier not found.');
    const amt = Math.min(Number(data.amount || 0), s.outstanding_balance);
    s.outstanding_balance = Number((s.outstanding_balance - amt).toFixed(2));
    let rem = amt;
    for (const po of state.purchases.filter((p) => p.supplier_id === id && p.payment_status !== 'Paid')) {
      if (rem <= 0) break;
      const due = po.total_amount - po.amount_paid;
      const apply = Math.min(rem, due);
      po.amount_paid = Number((po.amount_paid + apply).toFixed(2));
      po.payment_status = po.amount_paid >= po.total_amount - 0.01 ? 'Paid' : 'Partial';
      rem -= apply;
    }
    await saveState(state);
    return s;
  },

  async getProducts() {
    const state = await getState();
    const today = getTodayIST();
    return state.products.map((p) => {
      const cat = state.categories.find((c) => c.category_id === p.category_id);
      const sup = state.suppliers.find((s) => s.supplier_id === p.supplier_id);
      const daysRemaining = p.expiry_date ? daysBetween(p.expiry_date, today) : null;
      return {
        ...p,
        category_name: cat?.category_name || 'General',
        supplier_name: sup?.supplier_name || 'Unknown',
        days_remaining: daysRemaining,
        is_expired: daysRemaining !== null && daysRemaining < 0,
      };
    });
  },

  async createProduct(data: Partial<Product>) {
    const state = await getState();
    ensureAdmin(state);
    const sku = (data.sku || '').trim().toUpperCase();
    if (!sku || !data.product_name?.trim()) throw new Error('SKU and Product Name are required.');
    if (state.products.some((p) => p.sku.toUpperCase() === sku)) throw new Error(`Duplicate SKU "${sku}" exists.`);
    if (data.barcode && state.products.some((p) => p.barcode === data.barcode)) throw new Error(`Duplicate barcode exists.`);
    const qty = Number(data.quantity ?? 0);
    const minStock = Number(data.min_stock ?? 10);
    const prod: Product & { is_demo?: number } = {
      product_id: nextId(state.products, 'product_id'),
      sku,
      barcode: data.barcode?.trim() || null,
      product_name: data.product_name.trim(),
      brand: data.brand || '',
      image_url: data.image_url || '',
      category_id: Number(data.category_id),
      supplier_id: Number(data.supplier_id),
      unit: data.unit || 'pcs',
      purchase_price: Number(data.purchase_price || 0),
      selling_price: Number(data.selling_price || 0),
      mrp: Number(data.mrp ?? data.selling_price ?? 0),
      gst_rate: Number(data.gst_rate ?? 0),
      quantity: qty,
      min_stock: minStock,
      manufacturing_date: data.manufacturing_date || null,
      expiry_date: data.expiry_date || null,
      batch_number: data.batch_number || `B-${Date.now().toString().slice(-4)}`,
      status: computeStatus(qty, minStock, data.status),
      is_demo: 0,
      created_at: getISTDateTime(),
      updated_at: getISTDateTime(),
    };
    state.products.unshift(prod);
    if (qty > 0) {
      state.batches.push({
        batch_id: nextId(state.batches, 'batch_id'),
        product_id: prod.product_id,
        product_name: prod.product_name,
        sku: prod.sku,
        unit: prod.unit,
        batch_number: prod.batch_number || 'B-1',
        quantity_received: qty,
        quantity_remaining: qty,
        purchase_price: prod.purchase_price,
        manufacturing_date: prod.manufacturing_date,
        expiry_date: prod.expiry_date,
        is_demo: 0,
      });
      state.movements.unshift({
        movement_id: nextId(state.movements, 'movement_id'),
        product_id: prod.product_id,
        product_name: prod.product_name,
        sku: prod.sku,
        movement_type: 'STOCK_ADDED',
        quantity_changed: qty,
        balance_quantity: qty,
        reference_id: `INIT-${sku}`,
        notes: 'Opening product stock',
        is_demo: 0,
        created_at: getISTDateTime(),
      });
    }
    await saveState(state);
    return prod;
  },

  async updateProduct(id: number, data: Partial<Product>) {
    const state = await getState();
    ensureAdmin(state);
    const p = state.products.find((x) => x.product_id === id);
    if (!p) throw new Error('Product not found.');
    const prevQty = p.quantity;
    Object.assign(p, data);
    p.status = computeStatus(p.quantity, p.min_stock, data.status);
    p.updated_at = getISTDateTime();
    if (data.quantity !== undefined && data.quantity !== prevQty) {
      state.movements.unshift({
        movement_id: nextId(state.movements, 'movement_id'),
        product_id: p.product_id,
        product_name: p.product_name,
        sku: p.sku,
        movement_type: 'STOCK_ADJUSTED',
        quantity_changed: Number((p.quantity - prevQty).toFixed(3)),
        balance_quantity: p.quantity,
        reference_id: `EDIT-${p.sku}`,
        notes: 'Updated via product edit',
        is_demo: 0,
        created_at: getISTDateTime(),
      });
    }
    await saveState(state);
    return p;
  },

  async deleteProduct(id: number) {
    const state = await getState();
    ensureAdmin(state);
    if (state.sales.some((s) => s.items.some((i) => i.product_id === id))) {
      throw new Error('Cannot delete product referenced in sales history.');
    }
    state.products = state.products.filter((x) => x.product_id !== id);
    await saveState(state);
    return { deleted: true };
  },

  async importProducts(rows: any[]) {
    let imported = 0;
    const errors: string[] = [];
    const state = await getState();
    ensureAdmin(state);
    for (let i = 0; i < rows.length; i++) {
      try {
        const r = rows[i];
        const cat = state.categories.find((c) => c.category_name.toLowerCase() === String(r.category_name || '').toLowerCase());
        const sup = state.suppliers.find((s) => s.supplier_name.toLowerCase() === String(r.supplier_name || '').toLowerCase());
        await this.createProduct({
          ...r,
          category_id: cat?.category_id || state.categories[0]?.category_id || 1,
          supplier_id: sup?.supplier_id || state.suppliers[0]?.supplier_id || 1,
        });
        imported++;
      } catch (e: any) {
        errors.push(`Row ${i + 1}: ${e.message}`);
      }
    }
    return { imported, skipped: errors.length, errors };
  },

  async getInventoryOverview() {
    const state = await getState();
    const today = getTodayIST();
    const prods = await this.getProducts();
    const expiryAlertDays = state.settings.expiry_alert_days || 30;

    let totalUnits = 0;
    let costVal = 0;
    let retailVal = 0;
    let available = 0;
    let low = 0;
    let out = 0;
    let expiring = 0;
    let expired = 0;

    const enriched = prods.map((p) => {
      const isExp = Boolean(p.is_expired) && p.quantity > 0;
      const isSoon = p.days_remaining !== null && p.days_remaining !== undefined && p.days_remaining >= 0 && p.days_remaining <= expiryAlertDays && p.quantity > 0;
      totalUnits += p.quantity;
      costVal += p.quantity * p.purchase_price;
      retailVal += p.quantity * p.selling_price;
      if (p.quantity > 0 && !isExp) available++;
      if (p.quantity <= 0) out++;
      else if (p.quantity <= p.min_stock) low++;
      if (isExp) expired++;
      if (isSoon) expiring++;
      return { ...p, is_expiring_soon: isSoon, stock_value: Number((p.quantity * p.purchase_price).toFixed(2)) };
    });

    return {
      summary: {
        total_skus: prods.length,
        total_units: Number(totalUnits.toFixed(2)),
        total_cost_value: Number(costVal.toFixed(2)),
        total_retail_value: Number(retailVal.toFixed(2)),
        available_products: available,
        low_stock_products: low,
        out_of_stock_products: out,
        expiring_products: expiring,
        expired_products: expired,
      },
      products: enriched,
      movements: state.movements.slice(0, 100),
      batches: state.batches
        .filter((b) => b.quantity_remaining > 0)
        .map((b) => {
          const prod = prods.find((p) => p.product_id === b.product_id);
          return {
            ...b,
            product_name: prod?.product_name || b.product_name,
            category_name: prod?.category_name || b.category_name,
            unit: prod?.unit || b.unit,
            days_remaining: b.expiry_date ? daysBetween(b.expiry_date, today) : null,
            stock_value: Number((b.quantity_remaining * b.purchase_price).toFixed(2)),
          };
        }),
    };
  },

  async adjustStock(data: { product_id: number; movement_type: InventoryMovement['movement_type']; quantity_changed: number; notes?: string; batch_id?: number | null }) {
    const state = await getState();
    ensureAdmin(state);
    const p = state.products.find((x) => x.product_id === data.product_id);
    if (!p) throw new Error('Product not found.');
    const delta =
      data.movement_type === 'STOCK_DAMAGED' || data.movement_type === 'STOCK_EXPIRED'
        ? -Math.abs(data.quantity_changed)
        : data.movement_type === 'STOCK_ADDED' || data.movement_type === 'STOCK_RETURNED'
        ? Math.abs(data.quantity_changed)
        : data.quantity_changed;
    const nextQty = Number((p.quantity + delta).toFixed(3));
    if (nextQty < 0) throw new Error(`Negative stock prevented for "${p.product_name}".`);
    p.quantity = nextQty;
    p.status = computeStatus(nextQty, p.min_stock, p.status);
    if (data.batch_id) {
      const b = state.batches.find((x) => x.batch_id === data.batch_id);
      if (b) b.quantity_remaining = Math.max(0, Number((b.quantity_remaining + delta).toFixed(3)));
    }
    state.movements.unshift({
      movement_id: nextId(state.movements, 'movement_id'),
      product_id: p.product_id,
      batch_id: data.batch_id || null,
      product_name: p.product_name,
      sku: p.sku,
      movement_type: data.movement_type,
      quantity_changed: delta,
      balance_quantity: nextQty,
      reference_id: `ADJ-${Date.now().toString().slice(-5)}`,
      notes: data.notes || data.movement_type,
      is_demo: 0,
      created_at: getISTDateTime(),
    });
    await saveState(state);
    return p;
  },

  async getPurchases() {
    const state = await getState();
    ensureAdmin(state);
    return state.purchases;
  },

  async createPurchase(data: any) {
    const state = await getState();
    ensureAdmin(state);
    const sup = state.suppliers.find((s) => s.supplier_id === data.supplier_id);
    if (!sup) throw new Error('Supplier not found.');
    let subtotal = 0;
    let taxTotal = 0;
    const items = data.items.map((it: any) => {
      const p = state.products.find((x) => x.product_id === it.product_id);
      if (!p) throw new Error('Product not found.');
      const base = Number((it.quantity * it.unit_cost).toFixed(2));
      const t = Number(((base * (it.gst_rate || 0)) / 100).toFixed(2));
      subtotal += base;
      taxTotal += t;
      if (data.received_status !== 'Pending') {
        p.quantity = Number((p.quantity + it.quantity).toFixed(3));
        p.purchase_price = it.unit_cost;
        p.status = computeStatus(p.quantity, p.min_stock, p.status);
        state.batches.push({
          batch_id: nextId(state.batches, 'batch_id'),
          product_id: p.product_id,
          product_name: p.product_name,
          sku: p.sku,
          unit: p.unit,
          batch_number: it.batch_number || `B-${Date.now().toString().slice(-4)}`,
          quantity_received: it.quantity,
          quantity_remaining: it.quantity,
          purchase_price: it.unit_cost,
          expiry_date: it.expiry_date || p.expiry_date,
          is_demo: 0,
        });
      }
      return { ...it, product_name: p.product_name, sku: p.sku, unit: p.unit, tax_amount: t, total_cost: Number((base + t).toFixed(2)) };
    });
    const total = Number((subtotal + taxTotal).toFixed(2));
    const paid = data.amount_paid !== undefined ? Math.min(total, Number(data.amount_paid)) : total;
    if (total - paid > 0) sup.outstanding_balance = Number((sup.outstanding_balance + (total - paid)).toFixed(2));
    const poNo = `PO-${getTodayIST().replace(/-/g, '')}-${String(state.purchases.length + 1).padStart(4, '0')}`;
    const po: Purchase & { is_demo?: number } = {
      purchase_id: nextId(state.purchases, 'purchase_id'),
      purchase_invoice_no: poNo,
      supplier_id: sup.supplier_id,
      supplier_name: sup.supplier_name,
      user_id: currentUserId,
      user_name: 'Anand Mohod',
      purchase_date: getISTDateTime(),
      subtotal,
      tax_amount: taxTotal,
      total_amount: total,
      amount_paid: paid,
      payment_status: paid >= total - 0.01 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending',
      received_status: data.received_status === 'Pending' ? 'Pending' : 'Received',
      notes: data.notes || '',
      is_demo: 0,
      items,
    };
    state.purchases.unshift(po);
    await saveState(state);
    return po;
  },

  async receivePurchase(id: number) {
    const state = await getState();
    ensureAdmin(state);
    const po = state.purchases.find((p) => p.purchase_id === id);
    if (!po) throw new Error('Purchase not found.');
    if (po.received_status === 'Received') throw new Error('Already received.');
    for (const it of po.items) {
      const p = state.products.find((x) => x.product_id === it.product_id);
      if (p) {
        p.quantity = Number((p.quantity + it.quantity).toFixed(3));
        p.status = computeStatus(p.quantity, p.min_stock, p.status);
      }
    }
    po.received_status = 'Received';
    await saveState(state);
    return po;
  },

  async getCustomers() {
    const state = await getState();
    return state.customers.map((c) => ({
      ...c,
      order_count: state.sales.filter((s) => s.customer_id === c.customer_id && s.status === 'COMPLETED').length,
    }));
  },

  async getCustomerHistory(id: number) {
    const state = await getState();
    const customer = state.customers.find((c) => c.customer_id === id);
    if (!customer) throw new Error('Customer not found.');
    return {
      customer,
      sales: state.sales.filter((s) => s.customer_id === id),
      credits: state.credits.filter((cr) => cr.customer_id === id),
      payments: [],
    };
  },

  async createCustomer(data: { customer_name: string; mobile: string; email?: string; address?: string }) {
    const state = await getState();
    if (state.customers.some((c) => c.mobile === data.mobile.trim())) throw new Error('Mobile number already exists.');
    const cust: Customer & { is_demo?: number } = {
      customer_id: nextId(state.customers, 'customer_id'),
      customer_name: data.customer_name.trim(),
      mobile: data.mobile.trim(),
      email: data.email || '',
      address: data.address || '',
      total_purchases: 0,
      total_payments: 0,
      outstanding_balance: 0,
      loyalty_points: 0,
      is_demo: 0,
      registered_at: getISTDateTime(),
    };
    state.customers.unshift(cust);
    await saveState(state);
    return { ...cust, order_count: 0 };
  },

  async updateCustomer(id: number, data: Partial<Customer>) {
    const state = await getState();
    const c = state.customers.find((x) => x.customer_id === id);
    if (!c) throw new Error('Customer not found.');
    Object.assign(c, data);
    await saveState(state);
    return c;
  },

  async collectCreditPayment(id: number, data: { amount: number; payment_method: string; notes?: string }) {
    const state = await getState();
    const c = state.customers.find((x) => x.customer_id === id);
    if (!c) throw new Error('Customer not found.');
    const applied = Math.min(Number(data.amount || 0), c.outstanding_balance);
    if (applied <= 0) throw new Error('No outstanding Udhaar balance.');
    c.outstanding_balance = Number((c.outstanding_balance - applied).toFixed(2));
    c.total_payments = Number((c.total_payments + applied).toFixed(2));
    state.credits.unshift({
      credit_id: nextId(state.credits, 'credit_id'),
      customer_id: id,
      transaction_type: 'PAYMENT_RECEIVED',
      amount: applied,
      balance_after: c.outstanding_balance,
      payment_method: data.payment_method,
      notes: data.notes || 'Udhaar collection',
      is_demo: 0,
      created_at: getISTDateTime(),
    });
    let rem = applied;
    for (const s of state.sales.filter((x) => x.customer_id === id && x.balance_due > 0 && x.status === 'COMPLETED')) {
      if (rem <= 0) break;
      const take = Math.min(rem, s.balance_due);
      s.amount_paid = Number((s.amount_paid + take).toFixed(2));
      s.balance_due = Number((s.balance_due - take).toFixed(2));
      s.payment_status = s.balance_due <= 0.01 ? 'Paid' : 'Partial';
      rem -= take;
    }
    await saveState(state);
    return c;
  },

  async getSales() {
    const state = await getState();
    return state.sales;
  },

  async checkoutSale(data: any) {
    const state = await getState();
    const today = getTodayIST();
    const now = getISTDateTime();
    if (!data.items?.length) throw new Error('Cannot complete an empty bill.');

    let subtotal = 0;
    const lines: any[] = [];
    const requestedQtyMap = new Map<number, number>();
    for (const item of data.items) {
      const qty = Number(item.quantity);
      if (Number.isNaN(qty) || qty <= 0) throw new Error('All item quantities must be greater than zero.');
      const p = state.products.find((x) => x.product_id === item.product_id);
      if (!p) throw new Error('Product not found.');
      if (p.status === 'Discontinued') throw new Error(`"${p.product_name}" is discontinued and cannot be sold.`);
      if (p.expiry_date && daysBetween(p.expiry_date, today) < 0) {
        throw new Error(`Expired product blocked: "${p.product_name}" expired on ${p.expiry_date}.`);
      }
      const cumulativeQty = Number(((requestedQtyMap.get(p.product_id) || 0) + qty).toFixed(3));
      requestedQtyMap.set(p.product_id, cumulativeQty);
      if (p.quantity < cumulativeQty) {
        throw new Error(`Insufficient stock for "${p.product_name}". Available: ${p.quantity}`);
      }
      const base = Number((qty * p.selling_price).toFixed(2));
      subtotal += base;
      lines.push({ p, qty, base });
    }

    const dVal = Number(data.discount_value || 0);
    const discountAmt =
      dVal > 0
        ? data.discount_type === 'Percentage'
          ? Number(((subtotal * Math.min(100, dVal)) / 100).toFixed(2))
          : Number(Math.min(subtotal, dVal).toFixed(2))
        : 0;
    const ratio = subtotal > 0 ? (subtotal - discountAmt) / subtotal : 1;
    let totalTax = 0;

    const saleItems = lines.map(({ p, qty, base }) => {
      const lineDisc = Number((base * (1 - ratio)).toFixed(2));
      const taxable = Math.max(0, Number((base - lineDisc).toFixed(2)));
      const gst = state.settings.gst_enabled ? p.gst_rate : 0;
      const taxAmt = Number(((taxable * gst) / 100).toFixed(2));
      totalTax += taxAmt;
      p.quantity = Number((p.quantity - qty).toFixed(3));
      p.status = computeStatus(p.quantity, p.min_stock, p.status);
      return {
        product_id: p.product_id,
        product_name: p.product_name,
        sku: p.sku,
        unit: p.unit,
        quantity: qty,
        unit_price: p.selling_price,
        mrp: p.mrp,
        gst_rate: gst,
        tax_amount: taxAmt,
        discount_amount: lineDisc,
        total_price: Number((taxable + taxAmt).toFixed(2)),
        cost_price: p.purchase_price,
      };
    });

    const totalAmt = Number((Math.max(0, subtotal - discountAmt) + totalTax).toFixed(2));
    const paid = data.payment_method === 'Credit / Udhaar' ? Number(data.amount_paid ?? 0) : data.amount_paid !== undefined ? Math.min(totalAmt, Number(data.amount_paid)) : totalAmt;
    const due = Number((totalAmt - paid).toFixed(2));
    if (due > 0 && !data.customer_id) throw new Error('Select a customer for Credit / Udhaar or partial payments.');

    const cust = data.customer_id ? state.customers.find((c) => c.customer_id === data.customer_id) : null;
    const dayPrefix = `${state.settings.invoice_prefix || 'AP'}-${today.replace(/-/g, '')}-`;
    const maxSeq = state.sales.reduce((mx, row) => {
      if (!row.invoice_no?.startsWith(dayPrefix)) return mx;
      const suffix = Number(row.invoice_no.slice(dayPrefix.length));
      return Number.isFinite(suffix) && suffix > mx ? suffix : mx;
    }, 0);
    const invNo = `${dayPrefix}${String(maxSeq + 1).padStart(4, '0')}`;
    const saleId = nextId(state.sales, 'sale_id');

    const newSale: Sale & { is_demo?: number } = {
      sale_id: saleId,
      invoice_no: invNo,
      customer_id: cust?.customer_id || null,
      customer_name: cust?.customer_name || 'Walk-in Customer',
      customer_mobile: cust?.mobile,
      user_id: currentUserId,
      user_name: state.users.find((u) => u.user_id === currentUserId)?.full_name || 'Anand Mohod',
      sale_date: now,
      subtotal: Number(subtotal.toFixed(2)),
      discount_amount: discountAmt,
      tax_amount: Number(totalTax.toFixed(2)),
      total_amount: totalAmt,
      amount_paid: paid,
      balance_due: due,
      payment_method: data.payment_method,
      payment_status: due <= 0.01 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid',
      status: 'COMPLETED',
      is_demo: 0,
      items: saleItems,
      payment: {
        payment_id: saleId,
        reference_type: 'SALE',
        reference_id: invNo,
        sale_id: saleId,
        customer_id: cust?.customer_id || null,
        payment_method: data.payment_method,
        amount_paid: paid,
        payment_date: now,
        payment_reference: data.payment_reference || invNo,
        status: 'Success',
      },
    };
    state.sales.unshift(newSale);

    for (const si of saleItems) {
      const prod = state.products.find((x) => x.product_id === si.product_id)!;
      state.movements.unshift({
        movement_id: nextId(state.movements, 'movement_id'),
        product_id: prod.product_id,
        product_name: prod.product_name,
        sku: prod.sku,
        movement_type: 'STOCK_SOLD',
        quantity_changed: -si.quantity,
        balance_quantity: prod.quantity,
        reference_id: invNo,
        notes: `POS Bill ${invNo}`,
        is_demo: 0,
        created_at: now,
      });
    }

    if (cust) {
      cust.total_purchases = Number((cust.total_purchases + totalAmt).toFixed(2));
      cust.total_payments = Number((cust.total_payments + paid).toFixed(2));
      cust.outstanding_balance = Number((cust.outstanding_balance + due).toFixed(2));
      if (due > 0) {
        state.credits.unshift({
          credit_id: nextId(state.credits, 'credit_id'),
          customer_id: cust.customer_id,
          sale_id: saleId,
          transaction_type: 'CREDIT_GIVEN',
          amount: due,
          balance_after: cust.outstanding_balance,
          payment_method: data.payment_method,
          notes: `Udhaar on ${invNo}`,
          is_demo: 0,
          created_at: now,
        });
      }
    }

    await saveState(state);
    return newSale;
  },

  async refundSale(id: number) {
    const state = await getState();
    ensureAdmin(state);
    const sale = state.sales.find((s) => s.sale_id === id);
    if (!sale) throw new Error('Sale not found.');
    if (sale.status === 'REFUNDED') throw new Error('Already refunded.');
    for (const it of sale.items) {
      const p = state.products.find((x) => x.product_id === it.product_id);
      if (p) {
        p.quantity = Number((p.quantity + it.quantity).toFixed(3));
        p.status = computeStatus(p.quantity, p.min_stock, p.status);
      }
    }
    if (sale.customer_id) {
      const c = state.customers.find((x) => x.customer_id === sale.customer_id);
      if (c) {
        c.total_purchases = Math.max(0, Number((c.total_purchases - sale.total_amount).toFixed(2)));
        c.total_payments = Math.max(0, Number((c.total_payments - sale.amount_paid).toFixed(2)));
        c.outstanding_balance = Math.max(0, Number((c.outstanding_balance - sale.balance_due).toFixed(2)));
      }
    }
    sale.status = 'REFUNDED';
    await saveState(state);
    return sale;
  },

  async getExpenses() {
    const state = await getState();
    ensureAdmin(state);
    return state.expenses;
  },

  async createExpense(data: Partial<Expense>) {
    const state = await getState();
    ensureAdmin(state);
    const exp: Expense & { is_demo?: number } = {
      expense_id: nextId(state.expenses, 'expense_id'),
      category: data.category || 'Other Expenses',
      amount: Number(data.amount || 0),
      expense_date: data.expense_date || getTodayIST(),
      payment_method: data.payment_method || 'Cash',
      description: data.description || '',
      user_id: currentUserId,
      is_demo: 0,
      created_at: getISTDateTime(),
    };
    state.expenses.unshift(exp);
    await saveState(state);
    return exp;
  },

  async updateExpense(id: number, data: Partial<Expense>) {
    const state = await getState();
    ensureAdmin(state);
    const e = state.expenses.find((x) => x.expense_id === id);
    if (!e) throw new Error('Expense not found.');
    Object.assign(e, data);
    await saveState(state);
    return e;
  },

  async deleteExpense(id: number) {
    const state = await getState();
    ensureAdmin(state);
    state.expenses = state.expenses.filter((x) => x.expense_id !== id);
    await saveState(state);
    return { deleted: true };
  },

  async getDashboard(): Promise<DashboardData> {
    const state = await getState();
    const today = getTodayIST();
    const yesterday = addDaysIST(-1);
    const completed = state.sales.filter((s) => s.status === 'COMPLETED');
    const todaySales = completed.filter((s) => s.sale_date.slice(0, 10) === today);
    const yestSales = completed.filter((s) => s.sale_date.slice(0, 10) === yesterday);

    const sumTotal = (arr: Sale[]) => arr.reduce((s, x) => s + x.total_amount, 0);
    const sumTax = (arr: Sale[]) => arr.reduce((s, x) => s + (x.tax_amount || 0), 0);
    const sumCost = (arr: Sale[]) => arr.reduce((s, x) => s + x.items.reduce((ls, l) => ls + l.cost_price * l.quantity, 0), 0);
    const sumExp = (d: string) => state.expenses.filter((e) => e.expense_date === d).reduce((s, e) => s + e.amount, 0);

    const todayTotal = sumTotal(todaySales);
    const yestTotal = sumTotal(yestSales);
    const todayProfit = (todayTotal - sumTax(todaySales)) - sumCost(todaySales) - sumExp(today);
    const yestProfit = (yestTotal - sumTax(yestSales)) - sumCost(yestSales) - sumExp(yesterday);
    const allRev = sumTotal(completed);
    const allTax = sumTax(completed);
    const allCogs = sumCost(completed);
    const allExp = state.expenses.reduce((s, e) => s + e.amount, 0);

    const prods = await this.getProducts();
    const lowAlerts = prods
      .filter((p) => p.quantity <= p.min_stock && p.status !== 'Discontinued')
      .map((p) => ({
        product_id: p.product_id,
        sku: p.sku,
        product_name: p.product_name,
        category_name: p.category_name || '',
        supplier_name: p.supplier_name || '',
        quantity: p.quantity,
        min_stock: p.min_stock,
        unit: p.unit,
      }));
    const expAlerts = prods
      .filter((p) => p.expiry_date && p.quantity > 0 && (p.days_remaining ?? 999) <= (state.settings.expiry_alert_days || 30))
      .map((p) => ({
        product_id: p.product_id,
        sku: p.sku,
        product_name: p.product_name,
        category_name: p.category_name || '',
        batch_number: p.batch_number || 'N/A',
        expiry_date: p.expiry_date!,
        days_remaining: p.days_remaining!,
        quantity: p.quantity,
        stock_value: Number((p.quantity * p.purchase_price).toFixed(2)),
      }));

    const dailyChart = Array.from({ length: 7 }, (_, idx) => {
      const d = addDaysIST(idx - 6);
      const amt = sumTotal(completed.filter((s) => s.sale_date.slice(0, 10) === d));
      const label = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(`${d}T12:00:00Z`));
      return { label, date: d, amount: Number(amt.toFixed(2)), isCurrent: d === today };
    });

    const weeklyChart = [3, 2, 1, 0].map((w) => {
      const sD = addDaysIST(-(w * 7 + 6));
      const eD = addDaysIST(-w * 7);
      const amt = sumTotal(completed.filter((s) => s.sale_date.slice(0, 10) >= sD && s.sale_date.slice(0, 10) <= eD));
      return { label: w === 0 ? 'This Week' : `Week -${w}`, date: `${sD}..${eD}`, amount: Number(amt.toFixed(2)), isCurrent: w === 0 };
    });

    const monthlyMap = new Map<string, number>();
    completed.forEach((s) => monthlyMap.set(s.sale_date.slice(0, 7), (monthlyMap.get(s.sale_date.slice(0, 7)) || 0) + s.total_amount));
    if (!monthlyMap.has(today.slice(0, 7))) monthlyMap.set(today.slice(0, 7), 0);
    const monthlyChart = Array.from(monthlyMap.entries()).sort().slice(-6).map(([ym, amt]) => ({ label: ym, date: ym, amount: Number(amt.toFixed(2)), isCurrent: ym === today.slice(0, 7) }));

    const yearlyMap = new Map<string, number>();
    completed.forEach((s) => yearlyMap.set(s.sale_date.slice(0, 4), (yearlyMap.get(s.sale_date.slice(0, 4)) || 0) + s.total_amount));
    if (!yearlyMap.has(today.slice(0, 4))) yearlyMap.set(today.slice(0, 4), 0);
    const yearlyChart = Array.from(yearlyMap.entries()).sort().map(([y, amt]) => ({ label: y, date: y, amount: Number(amt.toFixed(2)), isCurrent: y === today.slice(0, 4) }));

    const topMap = new Map<number, { product_id: number; product_name: string; quantity_sold: number; revenue: number; profit: number }>();
    for (const s of completed) {
      for (const l of s.items) {
        const cur = topMap.get(l.product_id) || { product_id: l.product_id, product_name: l.product_name, quantity_sold: 0, revenue: 0, profit: 0 };
        cur.quantity_sold += l.quantity;
        cur.revenue += l.total_price;
        cur.profit += l.total_price - l.cost_price * l.quantity;
        topMap.set(l.product_id, cur);
      }
    }

    const byM = (m: PaymentMethod) => todaySales.filter((s) => s.payment_method === m).reduce((sum, s) => sum + s.total_amount, 0);

    return {
      cards: {
        today_sales: Number(todayTotal.toFixed(2)),
        yesterday_sales: Number(yestTotal.toFixed(2)),
        today_orders: todaySales.length,
        yesterday_orders: yestSales.length,
        total_products: prods.length,
        total_inventory_value: Number(prods.reduce((s, p) => s + p.quantity * p.purchase_price, 0).toFixed(2)),
        low_stock_count: lowAlerts.length,
        expiring_count: expAlerts.length,
        today_profit: Number(todayProfit.toFixed(2)),
        yesterday_profit: Number(yestProfit.toFixed(2)),
        total_customers: state.customers.length,
        total_orders: completed.length,
        total_purchases: Number(state.purchases.reduce((s, p) => s + p.total_amount, 0).toFixed(2)),
        gross_profit: Number(((allRev - allTax) - allCogs).toFixed(2)),
        net_profit: Number(((allRev - allTax) - allCogs - allExp).toFixed(2)),
      },
      today_overview: {
        total_sales: Number(todayTotal.toFixed(2)),
        cash_sales: Number(byM('Cash').toFixed(2)),
        upi_sales: Number(byM('UPI').toFixed(2)),
        card_sales: Number(byM('Card').toFixed(2)),
        bank_sales: Number(byM('Bank Transfer').toFixed(2)),
        credit_sales: Number(byM('Credit / Udhaar').toFixed(2)),
        sales_growth_pct: yestTotal > 0 ? Number((((todayTotal - yestTotal) / yestTotal) * 100).toFixed(1)) : null,
      },
      charts: { daily: dailyChart, weekly: weeklyChart, monthly: monthlyChart, yearly: yearlyChart },
      low_stock_alerts: lowAlerts,
      expiry_alerts: expAlerts,
      recent_transactions: state.sales.slice(0, 10),
      top_products: Array.from(topMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    };
  },

  async getReports(from?: string, to?: string) {
    const state = await getState();
    ensureAdmin(state);
    const f = from || '1970-01-01';
    const t = to || '2999-12-31';
    const sales = state.sales.filter((s) => s.status === 'COMPLETED' && s.sale_date.slice(0, 10) >= f && s.sale_date.slice(0, 10) <= t);
    const purchases = state.purchases.filter((p) => p.purchase_date.slice(0, 10) >= f && p.purchase_date.slice(0, 10) <= t);
    const expenses = state.expenses.filter((e) => e.expense_date >= f && e.expense_date <= t);
    const prods = await this.getProducts();

    const totalRev = sales.reduce((s, x) => s + x.total_amount, 0);
    const totalTax = sales.reduce((s, x) => s + (x.tax_amount || 0), 0);
    const totalCogs = sales.reduce((s, x) => s + x.items.reduce((ls, l) => ls + l.cost_price * l.quantity, 0), 0);
    const totalExp = expenses.reduce((s, x) => s + x.amount, 0);
    const grossProfit = (totalRev - totalTax) - totalCogs;
    const netProfit = grossProfit - totalExp;

    const groupBy = (keyFn: (s: Sale) => string) => {
      const m = new Map<string, { period: string; orders: number; revenue: number; tax: number; discount: number }>();
      for (const s of sales) {
        const k = keyFn(s);
        const cur = m.get(k) || { period: k, orders: 0, revenue: 0, tax: 0, discount: 0 };
        cur.orders += 1;
        cur.revenue += s.total_amount;
        cur.tax += s.tax_amount;
        cur.discount += s.discount_amount;
        m.set(k, cur);
      }
      return Array.from(m.values()).sort((a, b) => b.period.localeCompare(a.period));
    };

    const prodSales = new Map<number, any>();
    for (const s of sales) {
      for (const l of s.items) {
        const p = prods.find((x) => x.product_id === l.product_id);
        const cur = prodSales.get(l.product_id) || {
          product_id: l.product_id,
          product_name: l.product_name,
          category_name: p?.category_name || 'General',
          units_sold: 0,
          revenue: 0,
          tax: 0,
          cogs: 0,
          gross_profit: 0,
        };
        cur.units_sold += l.quantity;
        cur.revenue += l.total_price;
        cur.tax += l.tax_amount || 0;
        cur.cogs += l.cost_price * l.quantity;
        cur.gross_profit = (cur.revenue - cur.tax) - cur.cogs;
        prodSales.set(l.product_id, cur);
      }
    }

    const pmMap = new Map<string, any>();
    for (const m of ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit / Udhaar']) {
      pmMap.set(m, { payment_method: m, bills_count: 0, total_billed: 0, amount_collected: 0, balance_due: 0 });
    }
    for (const s of sales) {
      const pm = pmMap.get(s.payment_method);
      if (pm) {
        pm.bills_count += 1;
        pm.total_billed += s.total_amount;
        pm.amount_collected += s.amount_paid;
        pm.balance_due += s.balance_due;
      }
    }

    return {
      profit_and_loss: {
        total_revenue: Number(totalRev.toFixed(2)),
        total_cogs: Number(totalCogs.toFixed(2)),
        gross_profit: Number(grossProfit.toFixed(2)),
        total_expenses: Number(totalExp.toFixed(2)),
        net_profit: Number(netProfit.toFixed(2)),
        total_tax_collected: Number(sales.reduce((s, x) => s + x.tax_amount, 0).toFixed(2)),
        total_discounts: Number(sales.reduce((s, x) => s + x.discount_amount, 0).toFixed(2)),
        total_purchases: Number(purchases.reduce((s, x) => s + x.total_amount, 0).toFixed(2)),
        profit_margin_pct: totalRev > 0 ? Number(((netProfit / totalRev) * 100).toFixed(1)) : 0,
      },
      sales_by_period: {
        daily: groupBy((s) => s.sale_date.slice(0, 10)),
        weekly: groupBy((s) => {
          const d = new Date(`${s.sale_date.slice(0, 10)}T00:00:00Z`);
          const diff = d.getUTCDate() - d.getUTCDay() + (d.getUTCDay() === 0 ? -6 : 1);
          return `Week of ${new Date(d.setUTCDate(diff)).toISOString().slice(0, 10)}`;
        }),
        monthly: groupBy((s) => s.sale_date.slice(0, 7)),
        yearly: groupBy((s) => s.sale_date.slice(0, 4)),
      },
      sales_list: sales,
      product_sales: Array.from(prodSales.values()).sort((a, b) => b.revenue - a.revenue),
      purchases,
      expenses,
      inventory: prods.map((p) => ({
        ...p,
        cost_value: Number((p.quantity * p.purchase_price).toFixed(2)),
        retail_value: Number((p.quantity * p.selling_price).toFixed(2)),
      })),
      low_stock: prods
        .filter((p) => p.quantity <= p.min_stock && p.status !== 'Discontinued')
        .map((p) => ({ ...p, reorder_deficit: Math.max(0, p.min_stock - p.quantity) })),
      expiry: prods
        .filter((p) => p.expiry_date)
        .map((p) => {
          const d = p.days_remaining ?? 999;
          const bucket =
            d < 0 ? 'Expired' : d <= 7 ? 'Expiring <= 7 Days' : d <= 15 ? 'Expiring <= 15 Days' : d <= 30 ? 'Expiring <= 30 Days' : 'Safe Shelf Life';
          return {
            product_id: p.product_id,
            sku: p.sku,
            product_name: p.product_name,
            batch_number: p.batch_number,
            quantity: p.quantity,
            expiry_date: p.expiry_date,
            days_remaining: d,
            bucket,
            stock_value: Number((p.quantity * p.purchase_price).toFixed(2)),
          };
        })
        .sort((a, b) => a.days_remaining - b.days_remaining),
      customer_credits: state.customers,
      payment_methods: Array.from(pmMap.values()),
    };
  },

  async getNotifications() {
    const state = await getState();
    return state.notifications;
  },

  async markNotificationRead(id: number) {
    const state = await getState();
    const n = state.notifications.find((x) => x.notification_id === id);
    if (n) n.is_read = true;
    await writeStateToIDB(state);
    return { ok: true };
  },

  async markAllNotificationsRead() {
    const state = await getState();
    state.notifications.forEach((n) => (n.is_read = true));
    await writeStateToIDB(state);
    return { ok: true };
  },
};
