/**
 * Aditya Provisions – Realistic Indian Grocery Demo Data Seeder & Manager
 * All seeded records carry is_demo = 1 so Demo Data Management never deletes genuine records.
 */

export const DEMO_SUPPLIERS = [
  ['Maharashtra Wholesale Traders', 'Prakash Kulkarni', '90011 00001', 'orders@maharashtrawt.example', 'APMC Market Yard', 'Pune', '', 2],
  ['Shree Ganesh Distributors', 'Suresh Agarwal', '90011 00002', 'sales@shreeganesh.example', 'Grain Mandi Road', 'Nagpur', '', 2],
  ['Om Sai Foods & Beverages', 'Mahesh Deshmukh', '90011 00003', 'supply@omsaifoods.example', 'MIDC Distribution Hub', 'Nashik', '', 3],
  ['Fresh Dairy Suppliers', 'Ramesh Yadav', '90011 00004', 'milk@freshdairy.example', 'Cooperative Dairy Lane', 'Amravati', '', 1],
  ['Vidarbha General Suppliers', 'Nitin Joshi', '90011 00005', 'billing@vidarbhagen.example', 'Central Bazaar', 'Nagpur', '', 3],
];

export const DEMO_CUSTOMERS = [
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

// [sku, barcode, name, brand, categoryName, supplierName, unit, buy, sell, mrp, gst, qty, minStock, expDays]
export function getDemoProductsSpec() {
  return [
    // A. Rice & Grains
    ['AP-101', '890105810101', 'Basmati Rice (1 kg)', 'India Gate', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'kg', 110, 130, 145, 0, 50, 15, 300],
    ['AP-102', '890105810102', 'Kolam Rice (1 kg)', 'Local Brand', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'kg', 48, 55, 62, 0, 80, 20, 280],
    ['AP-103', '890105810103', 'Toor Dal (1 kg)', 'Tata Sampann', 'Pulses & Dals', 'Maharashtra Wholesale Traders', 'kg', 145, 165, 180, 0, 40, 15, 250],
    ['AP-104', '890105810104', 'Chana Dal (1 kg)', 'Local Brand', 'Pulses & Dals', 'Maharashtra Wholesale Traders', 'kg', 65, 78, 85, 0, 35, 12, 240],
    ['AP-105', '890105810105', 'Wheat Flour (5 kg)', 'Aashirvaad', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'packet', 210, 245, 265, 0, 30, 10, 180],
    ['AP-106', '890105810106', 'Poha (1 kg)', 'Local Brand', 'Rice & Grains', 'Maharashtra Wholesale Traders', 'kg', 45, 55, 60, 0, 40, 15, 190],

    // B. Edible Oils
    ['AP-107', '890105810107', 'Sunflower Oil (1 L)', 'Fortune', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 135, 155, 170, 5, 40, 12, 270],
    ['AP-108', '890105810108', 'Soybean Oil (1 L)', 'Saffola', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 125, 145, 160, 5, 35, 12, 270],
    ['AP-109', '890105810109', 'Mustard Oil (1 L)', 'Fortune', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 145, 165, 180, 5, 25, 10, 260],
    ['AP-110', '890105810110', 'Groundnut Oil (1 L)', 'Local Brand', 'Edible Oils', 'Shree Ganesh Distributors', 'L', 165, 190, 210, 5, 20, 10, 240],

    // C. Dairy Products (Includes Expiry <= 7d, <= 15d, <= 30d alerts)
    ['AP-111', '890105810111', 'Milk (500 ml)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 26, 28, 28, 5, 30, 15, 4],
    ['AP-112', '890105810112', 'Butter (100 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 52, 58, 60, 5, 20, 10, 22],
    ['AP-113', '890105810113', 'Cheese (200 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 90, 105, 115, 5, 15, 8, 26],
    ['AP-114', '890105810114', 'Ghee (1 L)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'bottle', 550, 610, 640, 12, 12, 5, 180],
    ['AP-115', '890105810115', 'Paneer (200 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'packet', 75, 85, 92, 5, 15, 8, 11],

    // D. Biscuits & Snacks
    ['AP-116', '890105810116', 'Parle-G (100 g)', 'Parle', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 9, 10, 10, 12, 100, 25, 150],
    ['AP-117', '890105810117', 'Good Day (120 g)', 'Britannia', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 27, 30, 32, 12, 70, 20, 140],
    ['AP-118', '890105810118', 'Marie Gold (120 g)', 'Britannia', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 25, 30, 30, 12, 60, 20, 140],
    ['AP-119', '890105810119', 'Hide & Seek (100 g)', 'Parle', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 25, 30, 30, 12, 45, 15, 130],
    ['AP-120', '890105810120', 'Kurkure (90 g)', 'PepsiCo', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 18, 20, 20, 12, 80, 25, 90],
    ['AP-121', '890105810121', 'Lays Chips (50 g)', 'PepsiCo', 'Biscuits & Snacks', 'Om Sai Foods & Beverages', 'packet', 18, 20, 20, 12, 90, 25, 90],

    // E. Spices & Masalas
    ['AP-122', '890105810122', 'Turmeric Powder (100 g)', 'Everest', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 30, 35, 38, 5, 40, 15, 300],
    ['AP-123', '890105810123', 'Red Chilli Powder (100 g)', 'Everest', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 35, 42, 45, 5, 35, 15, 300],
    ['AP-124', '890105810124', 'Garam Masala (100 g)', 'MDH', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 75, 85, 92, 5, 25, 10, 280],
    ['AP-125', '890105810125', 'Coriander Powder (100 g)', 'Everest', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 32, 38, 42, 5, 30, 10, 280],
    ['AP-126', '890105810126', 'Cumin Seeds (100 g)', 'Local Brand', 'Spices & Masalas', 'Shree Ganesh Distributors', 'packet', 35, 42, 48, 5, 30, 10, 260],

    // F. Beverages
    ['AP-127', '890105810127', 'Coca-Cola (750 ml)', 'Coca-Cola', 'Beverages', 'Om Sai Foods & Beverages', 'bottle', 35, 40, 40, 12, 40, 15, 120],
    ['AP-128', '890105810128', 'Sprite (750 ml)', 'Coca-Cola', 'Beverages', 'Om Sai Foods & Beverages', 'bottle', 35, 40, 40, 12, 35, 15, 120],
    ['AP-129', '890105810129', 'Real Juice (1 L)', 'Dabur', 'Beverages', 'Om Sai Foods & Beverages', 'packet', 90, 105, 120, 12, 20, 10, 150],
    ['AP-130', '890105810130', 'Tea Powder (500 g)', 'Tata Tea', 'Beverages', 'Om Sai Foods & Beverages', 'packet', 210, 235, 255, 5, 25, 10, 240],
    ['AP-131', '890105810131', 'Coffee (100 g)', 'Nescafe', 'Beverages', 'Om Sai Foods & Beverages', 'bottle', 130, 150, 165, 12, 20, 8, 280],

    // G. Personal Care
    ['AP-132', '890105810132', 'Bathing Soap (100 g)', 'Lux', 'Personal Care', 'Vidarbha General Suppliers', 'pcs', 30, 35, 38, 18, 50, 15, 360],
    ['AP-133', '890105810133', 'Shampoo (180 ml)', 'Clinic Plus', 'Personal Care', 'Vidarbha General Suppliers', 'bottle', 95, 110, 125, 18, 25, 10, 360],
    ['AP-134', '890105810134', 'Toothpaste (150 g)', 'Colgate', 'Personal Care', 'Vidarbha General Suppliers', 'pcs', 90, 105, 115, 18, 35, 12, 360],
    ['AP-135', '890105810135', 'Hair Oil (200 ml)', 'Parachute', 'Personal Care', 'Vidarbha General Suppliers', 'bottle', 90, 105, 118, 18, 25, 10, 360],
    ['AP-136', '890105810136', 'Handwash (200 ml)', 'Dettol', 'Personal Care', 'Vidarbha General Suppliers', 'bottle', 75, 90, 99, 18, 20, 8, 360],

    // H. Household Products
    ['AP-137', '890105810137', 'Detergent Powder (1 kg)', 'Surf Excel', 'Household Products', 'Vidarbha General Suppliers', 'packet', 110, 130, 145, 18, 35, 12, 360],
    ['AP-138', '890105810138', 'Dishwash Bar (200 g)', 'Vim', 'Household Products', 'Vidarbha General Suppliers', 'pcs', 18, 22, 24, 18, 50, 15, 360],
    ['AP-139', '890105810139', 'Floor Cleaner (500 ml)', 'Lizol', 'Household Products', 'Vidarbha General Suppliers', 'bottle', 95, 110, 125, 18, 20, 8, 360],
    ['AP-140', '890105810140', 'Toilet Cleaner (500 ml)', 'Harpic', 'Household Products', 'Vidarbha General Suppliers', 'bottle', 90, 105, 118, 18, 20, 8, 360],
    ['AP-141', '890105810141', 'Garbage Bags (Pack)', 'Local Brand', 'Household Products', 'Vidarbha General Suppliers', 'packet', 35, 45, 50, 18, 30, 10, 360],

    // Extra Condition Demo Items (Low stock, Out of stock, Expiring 7d/15d/30d)
    ['AP-142', '890105810142', 'Moong Dal (1 kg)', 'Tata Sampann', 'Pulses & Dals', 'Maharashtra Wholesale Traders', 'kg', 128, 150, 165, 0, 4, 15, 220],
    ['AP-143', '890105810143', 'Iodized Salt (1 kg)', 'Tata', 'Sugar & Salt', 'Vidarbha General Suppliers', 'packet', 21, 28, 28, 0, 6, 20, 360],
    ['AP-144', '890105810144', 'Sugar (1 kg)', 'Local Brand', 'Sugar & Salt', 'Maharashtra Wholesale Traders', 'kg', 40, 46, 50, 5, 5, 20, 300],
    ['AP-145', '890105810145', 'Maggi Masala Noodles (4-Pack)', 'Nestle', 'Packaged Foods', 'Om Sai Foods & Beverages', 'packet', 48, 56, 60, 12, 0, 12, 180],
    ['AP-146', '890105810146', 'Whole Cashews / Kaju (250 g)', 'Local Brand', 'Dry Fruits', 'Maharashtra Wholesale Traders', 'packet', 210, 260, 290, 12, 0, 10, 200],
    ['AP-147', '890105810147', 'Fresh Curd / Dahi (400 g)', 'Amul', 'Dairy Products', 'Fresh Dairy Suppliers', 'pcs', 30, 36, 38, 5, 18, 10, 6],
  ];
}

export async function seedDemoDataset(db, getISTDate, getISTDateTime, addDaysIST) {
  const adminUser = await db.get("SELECT user_id FROM users WHERE role = 'Admin' ORDER BY user_id ASC LIMIT 1");
  const actorId = adminUser?.user_id || 1;
  const today = getISTDate();
  const now = getISTDateTime();

  // 1. Ensure Demo Suppliers
  const supMap = {};
  for (const s of DEMO_SUPPLIERS) {
    let existing = await db.get('SELECT supplier_id FROM suppliers WHERE supplier_name = ?', [s[0]]);
    if (!existing) {
      const ins = await db.run(
        `INSERT INTO suppliers (supplier_name, contact_person, phone, email, address, city, gstin, outstanding_balance, lead_time_days, status, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'Active', 1)`,
        s
      );
      supMap[s[0]] = ins.insertId;
    } else {
      supMap[s[0]] = existing.supplier_id;
    }
  }

  // 2. Ensure Categories Map
  const catRows = await db.query('SELECT category_id, category_name FROM categories');
  const catMap = Object.fromEntries(catRows.map((c) => [c.category_name, c.category_id]));
  const defaultCatId = catRows[0]?.category_id || 1;
  const defaultSupId = Object.values(supMap)[0] || 1;

  // 3. Plan 25 Demo Sales first so we can pre-credit sold qty in opening stock batches,
  //    ending with exact table shelf quantities & mathematically balanced inventory!
  const demoSpecs = getDemoProductsSpec();
  const soldQtyBySku = new Map();

  // 25 realistic demo sales across today (dayOffset=0), yesterday (1), this week (2..6), this month (8..26)
  const demoBillsPlan = [
    // Today (6 bills)
    { dayOffset: 0, time: '09:15:00', custIdx: 0, method: 'UPI', items: [['AP-101', 2], ['AP-107', 1], ['AP-111', 2]] },
    { dayOffset: 0, time: '10:30:00', custIdx: 1, method: 'Cash', items: [['AP-105', 1], ['AP-116', 4], ['AP-122', 2]] },
    { dayOffset: 0, time: '11:45:00', custIdx: null, method: 'UPI', items: [['AP-127', 2], ['AP-120', 3], ['AP-121', 2]] },
    { dayOffset: 0, time: '13:20:00', custIdx: 2, method: 'Card', items: [['AP-114', 1], ['AP-130', 1], ['AP-137', 1]] },
    { dayOffset: 0, time: '16:10:00', custIdx: 3, method: 'Credit / Udhaar', paidRatio: 0, items: [['AP-103', 2], ['AP-109', 1], ['AP-124', 1]] },
    { dayOffset: 0, time: '18:40:00', custIdx: 4, method: 'UPI', items: [['AP-115', 2], ['AP-112', 1], ['AP-134', 1]] },

    // Yesterday (4 bills)
    { dayOffset: 1, time: '09:50:00', custIdx: 5, method: 'Cash', items: [['AP-102', 4], ['AP-104', 2], ['AP-123', 1]] },
    { dayOffset: 1, time: '12:15:00', custIdx: 6, method: 'UPI', items: [['AP-108', 2], ['AP-117', 2], ['AP-129', 1]] },
    { dayOffset: 1, time: '15:30:00', custIdx: null, method: 'Card', items: [['AP-133', 1], ['AP-135', 1], ['AP-138', 3]] },
    { dayOffset: 1, time: '19:15:00', custIdx: 7, method: 'Credit / Udhaar', paidRatio: 0.5, items: [['AP-101', 3], ['AP-110', 1]] },

    // Earlier this week (2..6 days ago: 7 bills)
    { dayOffset: 2, time: '11:00:00', custIdx: 8, method: 'UPI', items: [['AP-105', 2], ['AP-107', 2], ['AP-132', 4]] },
    { dayOffset: 2, time: '17:25:00', custIdx: null, method: 'Cash', items: [['AP-128', 2], ['AP-118', 2], ['AP-119', 2]] },
    { dayOffset: 3, time: '10:15:00', custIdx: 9, method: 'Card', items: [['AP-114', 1], ['AP-131', 1], ['AP-139', 1]] },
    { dayOffset: 4, time: '14:05:00', custIdx: 0, method: 'UPI', items: [['AP-106', 3], ['AP-125', 2], ['AP-126', 2]] },
    { dayOffset: 4, time: '18:50:00', custIdx: 2, method: 'Credit / Udhaar', paidRatio: 0, items: [['AP-103', 3], ['AP-130', 1]] },
    { dayOffset: 5, time: '12:40:00', custIdx: 3, method: 'Cash', items: [['AP-113', 2], ['AP-140', 1], ['AP-141', 2]] },
    { dayOffset: 6, time: '16:20:00', custIdx: 1, method: 'UPI', items: [['AP-102', 5], ['AP-136', 2], ['AP-147', 2]] },

    // Earlier this month / past 35 days (8 bills for monthly & yearly trends)
    { dayOffset: 9, time: '11:30:00', custIdx: 4, method: 'Cash', items: [['AP-101', 4], ['AP-107', 2]] },
    { dayOffset: 12, time: '15:10:00', custIdx: 5, method: 'UPI', items: [['AP-105', 2], ['AP-137', 2], ['AP-134', 2]] },
    { dayOffset: 15, time: '18:00:00', custIdx: 6, method: 'Card', items: [['AP-114', 2], ['AP-129', 2]] },
    { dayOffset: 18, time: '10:45:00', custIdx: 7, method: 'UPI', items: [['AP-108', 3], ['AP-122', 3], ['AP-123', 2]] },
    { dayOffset: 22, time: '13:15:00', custIdx: 8, method: 'Cash', items: [['AP-116', 10], ['AP-117', 5], ['AP-120', 5]] },
    { dayOffset: 26, time: '17:35:00', custIdx: 9, method: 'UPI', items: [['AP-109', 2], ['AP-124', 2], ['AP-131', 1]] },
    { dayOffset: 31, time: '11:20:00', custIdx: 0, method: 'Card', items: [['AP-101', 3], ['AP-103', 2], ['AP-132', 5]] },
    { dayOffset: 34, time: '16:50:00', custIdx: 1, method: 'Cash', items: [['AP-110', 2], ['AP-139', 2], ['AP-140', 2]] },
  ];

  for (const bill of demoBillsPlan) {
    for (const [sku, q] of bill.items) {
      soldQtyBySku.set(sku, (soldQtyBySku.get(sku) || 0) + q);
    }
  }

  // 4. Insert 47 Demo Products (opening quantity = target shelf qty + demo sold qty, then demo sales deduct it cleanly!)
  const prodBySku = {};
  for (const spec of demoSpecs) {
    const [sku, barcode, name, brand, catName, supName, unit, buy, sell, mrp, gst, targetQty, minStock, expDays] = spec;
    let existing = await db.get('SELECT * FROM products WHERE sku = ?', [sku]);
    if (!existing) {
      const openingQty = targetQty + (soldQtyBySku.get(sku) || 0);
      const batchNo = `B-${sku.replace('AP-', '')}`;
      const expDate = addDaysIST(expDays);
      const status = targetQty === 0 ? 'Out of Stock' : targetQty <= minStock ? 'Low Stock' : 'In Stock';

      const ins = await db.run(
        `INSERT INTO products (
          sku, barcode, product_name, brand, image_url, category_id, supplier_id, unit,
          purchase_price, selling_price, mrp, gst_rate, quantity, min_stock,
          manufacturing_date, expiry_date, batch_number, status, is_demo, created_at, updated_at
        ) VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          sku,
          barcode,
          name,
          brand,
          catMap[catName] || defaultCatId,
          supMap[supName] || defaultSupId,
          unit,
          buy,
          sell,
          mrp,
          gst,
          openingQty,
          minStock,
          today,
          expDate,
          batchNo,
          status,
          now,
          now,
        ]
      );
      const batchIns = await db.run(
        `INSERT INTO stock_batches (product_id, batch_number, quantity_received, quantity_remaining, purchase_price, manufacturing_date, expiry_date, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [ins.insertId, batchNo, openingQty, openingQty, buy, today, expDate]
      );
      await db.run(
        `INSERT INTO inventory_movements (product_id, batch_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes, is_demo)
         VALUES (?, ?, 'STOCK_ADDED', ?, ?, ?, ?, 'Opening demo stock', 1)`,
        [ins.insertId, batchIns.insertId, openingQty, openingQty, `OPEN-${sku}`, actorId]
      );
      existing = await db.get('SELECT * FROM products WHERE product_id = ?', [ins.insertId]);
    }
    prodBySku[sku] = existing;
  }

  // 5. Insert 10 Demo Customers
  const custIds = [];
  for (const [name, mobile, email, addr] of DEMO_CUSTOMERS) {
    let existing = await db.get('SELECT customer_id FROM customers WHERE mobile = ?', [mobile]);
    if (!existing) {
      const ins = await db.run(
        `INSERT INTO customers (customer_name, mobile, email, address, is_demo, registered_at)
         VALUES (?, ?, ?, ?, 1, ?)`,
        [name, mobile, email, addr, now]
      );
      custIds.push(ins.insertId);
    } else {
      custIds.push(existing.customer_id);
    }
  }

  // 6. Insert 5 Demo Purchases (1 per supplier)
  const existingDemoPo = await db.get('SELECT purchase_id FROM purchases WHERE is_demo = 1 LIMIT 1');
  if (!existingDemoPo) {
    const supPurchaseSamples = [
      ['Maharashtra Wholesale Traders', [['AP-101', 20], ['AP-103', 15], ['AP-105', 10]], 'Paid', 5],
      ['Shree Ganesh Distributors', [['AP-107', 20], ['AP-108', 15], ['AP-122', 20]], 'Paid', 4],
      ['Om Sai Foods & Beverages', [['AP-116', 50], ['AP-127', 20], ['AP-130', 10]], 'Partial', 3],
      ['Fresh Dairy Suppliers', [['AP-111', 30], ['AP-114', 6], ['AP-115', 10]], 'Paid', 2],
      ['Vidarbha General Suppliers', [['AP-132', 25], ['AP-137', 15], ['AP-134', 15]], 'Paid', 1],
    ];
    for (let i = 0; i < supPurchaseSamples.length; i++) {
      const [supName, lines, payStatus, daysAgo] = supPurchaseSamples[i];
      const poNo = `PO-2026-${String(i + 1).padStart(4, '0')}`;
      const dupPo = await db.get('SELECT purchase_id FROM purchases WHERE purchase_invoice_no = ?', [poNo]);
      if (dupPo) continue;

      let subtotal = 0;
      let tax = 0;
      const resolved = [];
      for (const [sku, q] of lines) {
        const p = prodBySku[sku];
        if (!p) continue;
        const base = Number((q * p.purchase_price).toFixed(2));
        const t = Number(((base * p.gst_rate) / 100).toFixed(2));
        subtotal += base;
        tax += t;
        resolved.push({ p, q, base, t, total: Number((base + t).toFixed(2)) });
      }
      const totalAmt = Number((subtotal + tax).toFixed(2));
      const paidAmt = payStatus === 'Paid' ? totalAmt : Number((totalAmt * 0.6).toFixed(2));
      const poDate = `${addDaysIST(-daysAgo)} 10:30:00`;

      const poIns = await db.run(
        `INSERT INTO purchases (
          purchase_invoice_no, supplier_id, user_id, purchase_date, subtotal, tax_amount,
          total_amount, amount_paid, payment_status, received_status, notes, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Received', 'Demo wholesale restock', 1)`,
        [poNo, supMap[supName], actorId, poDate, subtotal, tax, totalAmt, paidAmt, payStatus]
      );

      for (const r of resolved) {
        await db.run(
          `INSERT INTO purchase_items (
            purchase_id, product_id, quantity, unit_cost, gst_rate, tax_amount, total_cost,
            batch_number, manufacturing_date, expiry_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [poIns.insertId, r.p.product_id, r.q, r.p.purchase_price, r.p.gst_rate, r.t, r.total, r.p.batch_number, today, r.p.expiry_date]
        );
      }

      if (totalAmt - paidAmt > 0) {
        await db.run('UPDATE suppliers SET outstanding_balance = outstanding_balance + ? WHERE supplier_id = ?', [
          Number((totalAmt - paidAmt).toFixed(2)),
          supMap[supName],
        ]);
      }
      await db.run(
        `INSERT INTO payments (reference_type, reference_id, purchase_id, supplier_id, payment_method, amount_paid, payment_date, payment_reference, notes, status, is_demo)
         VALUES ('PURCHASE', ?, ?, ?, 'Bank Transfer', ?, ?, ?, 'Demo supplier payment', 'Success', 1)`,
        [poNo, poIns.insertId, supMap[supName], paidAmt, poDate, poNo]
      );
    }
  }

  // 7. Insert 25 Demo Sales Transactions (AP-2026-0001 .. AP-2026-0025)
  const existingDemoSale = await db.get('SELECT sale_id FROM sales WHERE is_demo = 1 LIMIT 1');
  if (!existingDemoSale) {
    for (let idx = 0; idx < demoBillsPlan.length; idx++) {
      const plan = demoBillsPlan[idx];
      const invNo = `AP-2026-${String(idx + 1).padStart(4, '0')}`;
      const dupInv = await db.get('SELECT sale_id FROM sales WHERE invoice_no = ?', [invNo]);
      if (dupInv) continue;

      const saleDate = `${addDaysIST(-plan.dayOffset)} ${plan.time}`;
      const customerId = plan.custIdx !== null ? custIds[plan.custIdx] : null;

      let subtotal = 0;
      let totalTax = 0;
      const lines = [];
      for (const [sku, qty] of plan.items) {
        const p = prodBySku[sku];
        if (!p) continue;
        const base = Number((qty * p.selling_price).toFixed(2));
        const tax = Number(((base * p.gst_rate) / 100).toFixed(2));
        subtotal += base;
        totalTax += tax;
        lines.push({ p, qty, base, tax, total: Number((base + tax).toFixed(2)) });
      }
      const totalAmt = Number((subtotal + totalTax).toFixed(2));
      const paidAmt =
        plan.method === 'Credit / Udhaar'
          ? Number((totalAmt * (plan.paidRatio ?? 0)).toFixed(2))
          : totalAmt;
      const balanceDue = Number((totalAmt - paidAmt).toFixed(2));
      const payStatus = balanceDue <= 0.01 ? 'Paid' : paidAmt > 0 ? 'Partial' : 'Unpaid';

      const saleIns = await db.run(
        `INSERT INTO sales (
          invoice_no, customer_id, user_id, sale_date, subtotal, discount_amount, discount_code,
          tax_amount, total_amount, amount_paid, balance_due, payment_method, payment_status, status, notes, is_demo
        ) VALUES (?, ?, ?, ?, ?, 0, '', ?, ?, ?, ?, ?, ?, 'COMPLETED', 'Demo transaction', 1)`,
        [invNo, customerId, actorId, saleDate, subtotal, totalTax, totalAmt, paidAmt, balanceDue, plan.method, payStatus]
      );

      for (const l of lines) {
        const prodFresh = await db.get('SELECT * FROM products WHERE product_id = ?', [l.p.product_id]);
        const nextQty = Math.max(0, Number((Number(prodFresh.quantity) - l.qty).toFixed(3)));
        const nextStatus = nextQty === 0 ? 'Out of Stock' : nextQty <= prodFresh.min_stock ? 'Low Stock' : 'In Stock';

        await db.run(
          `INSERT INTO sale_items (
            sale_id, product_id, product_name, quantity, unit_price, mrp, gst_rate, tax_amount, discount_amount, total_price, cost_price
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
          [saleIns.insertId, l.p.product_id, l.p.product_name, l.qty, l.p.selling_price, l.p.mrp, l.p.gst_rate, l.tax, l.total, l.p.purchase_price]
        );

        await db.run('UPDATE products SET quantity = ?, status = ? WHERE product_id = ?', [
          nextQty,
          nextStatus,
          l.p.product_id,
        ]);

        await db.run('UPDATE stock_batches SET quantity_remaining = MAX(0, quantity_remaining - ?) WHERE product_id = ? AND is_demo = 1', [
          l.qty,
          l.p.product_id,
        ]);

        await db.run(
          `INSERT INTO inventory_movements (product_id, movement_type, quantity_changed, balance_quantity, reference_id, user_id, notes, is_demo, created_at)
           VALUES (?, 'STOCK_SOLD', ?, ?, ?, ?, ?, 1, ?)`,
          [l.p.product_id, -l.qty, nextQty, invNo, actorId, `Demo bill ${invNo}`, saleDate]
        );
      }

      if (customerId) {
        await db.run(
          `UPDATE customers SET total_purchases = total_purchases + ?, total_payments = total_payments + ?,
            outstanding_balance = outstanding_balance + ?, loyalty_points = loyalty_points + ?
           WHERE customer_id = ?`,
          [totalAmt, paidAmt, balanceDue, Math.floor(totalAmt / 100), customerId]
        );

        if (balanceDue > 0) {
          const cRow = await db.get('SELECT outstanding_balance FROM customers WHERE customer_id = ?', [customerId]);
          await db.run(
            `INSERT INTO customer_credits (customer_id, sale_id, transaction_type, amount, balance_after, payment_method, notes, is_demo, created_at)
             VALUES (?, ?, 'CREDIT_GIVEN', ?, ?, ?, ?, 1, ?)`,
            [customerId, saleIns.insertId, balanceDue, cRow.outstanding_balance, plan.method, `Udhaar on ${invNo}`, saleDate]
          );
        }
      }

      await db.run(
        `INSERT INTO payments (reference_type, reference_id, sale_id, customer_id, payment_method, amount_paid, payment_date, payment_reference, notes, status, is_demo)
         VALUES ('SALE', ?, ?, ?, ?, ?, ?, ?, 'Demo bill payment', 'Success', 1)`,
        [invNo, saleIns.insertId, customerId, plan.method, paidAmt, saleDate, invNo]
      );
    }
  }

  // 8. Insert 3 Demo Expenses
  const existingDemoExp = await db.get('SELECT expense_id FROM expenses WHERE is_demo = 1 LIMIT 1');
  if (!existingDemoExp) {
    const demoExps = [
      ['Electricity Bill', 1850, addDaysIST(-5), 'UPI', 'Monthly shop meter bill (demo)'],
      ['Packaging', 420, addDaysIST(-2), 'Cash', 'Carry bags & packing rolls (demo)'],
      ['Transportation', 350, today, 'Cash', 'Morning market tempo freight (demo)'],
    ];
    for (const [cat, amt, dt, pm, desc] of demoExps) {
      await db.run(
        `INSERT INTO expenses (category, amount, expense_date, payment_method, description, user_id, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [cat, amt, dt, pm, desc, actorId]
      );
    }
  }
}

export async function getDemoStatus(db) {
  const settings = await db.get('SELECT demo_initialized FROM store_settings WHERE setting_id = 1');
  const countPair = async (table) => {
    const demo = await db.get(`SELECT COUNT(*) AS cnt FROM ${table} WHERE is_demo = 1`);
    const genuine = await db.get(`SELECT COUNT(*) AS cnt FROM ${table} WHERE is_demo = 0`);
    return { demo: Number(demo?.cnt || 0), genuine: Number(genuine?.cnt || 0) };
  };
  return {
    demo_initialized: Boolean(settings?.demo_initialized),
    counts: {
      products: await countPair('products'),
      customers: await countPair('customers'),
      suppliers: await countPair('suppliers'),
      purchases: await countPair('purchases'),
      sales: await countPair('sales'),
      expenses: await countPair('expenses'),
    },
  };
}

export async function clearDemoTransactionsOnly(db) {
  await db.transaction(async (tx) => {
    await tx.run('DELETE FROM customer_credits WHERE is_demo = 1');
    await tx.run('DELETE FROM payments WHERE is_demo = 1');
    await tx.run('DELETE FROM inventory_movements WHERE is_demo = 1');
    await tx.run('DELETE FROM sale_items WHERE sale_id IN (SELECT sale_id FROM sales WHERE is_demo = 1)');
    await tx.run('DELETE FROM sales WHERE is_demo = 1');
    await tx.run('DELETE FROM purchase_items WHERE purchase_id IN (SELECT purchase_id FROM purchases WHERE is_demo = 1)');
    await tx.run('DELETE FROM purchases WHERE is_demo = 1');
    await tx.run('DELETE FROM expenses WHERE is_demo = 1');

    // Reset demo customers' aggregate balances based solely on any remaining genuine sales
    const demoCustomers = await tx.query('SELECT customer_id FROM customers WHERE is_demo = 1');
    for (const c of demoCustomers) {
      const genuineTotals = await tx.get(
        `SELECT COALESCE(SUM(total_amount), 0) AS tp, COALESCE(SUM(amount_paid), 0) AS tpay, COALESCE(SUM(balance_due), 0) AS ob
         FROM sales WHERE customer_id = ? AND status = 'COMPLETED'`,
        [c.customer_id]
      );
      await tx.run(
        'UPDATE customers SET total_purchases = ?, total_payments = ?, outstanding_balance = ? WHERE customer_id = ?',
        [genuineTotals.tp, genuineTotals.tpay, genuineTotals.ob, c.customer_id]
      );
    }

    // Reset demo suppliers' payable balance based on any remaining genuine purchases
    const demoSups = await tx.query('SELECT supplier_id FROM suppliers WHERE is_demo = 1');
    for (const s of demoSups) {
      const genuinePo = await tx.get(
        'SELECT COALESCE(SUM(total_amount - amount_paid), 0) AS due FROM purchases WHERE supplier_id = ?',
        [s.supplier_id]
      );
      await tx.run('UPDATE suppliers SET outstanding_balance = ? WHERE supplier_id = ?', [
        genuinePo.due,
        s.supplier_id,
      ]);
    }
  });
}

export async function resetDemoDataSafely(db, getISTDate, getISTDateTime, addDaysIST) {
  await db.transaction(async (tx) => {
    await tx.run('DELETE FROM notifications WHERE is_demo = 1');
    await tx.run('DELETE FROM customer_credits WHERE is_demo = 1');
    await tx.run('DELETE FROM payments WHERE is_demo = 1');
    await tx.run('DELETE FROM inventory_movements WHERE is_demo = 1');
    await tx.run('DELETE FROM sale_items WHERE sale_id IN (SELECT sale_id FROM sales WHERE is_demo = 1)');
    await tx.run('DELETE FROM sales WHERE is_demo = 1');
    await tx.run('DELETE FROM purchase_items WHERE purchase_id IN (SELECT purchase_id FROM purchases WHERE is_demo = 1)');
    await tx.run('DELETE FROM purchases WHERE is_demo = 1');
    await tx.run('DELETE FROM expenses WHERE is_demo = 1');
    await tx.run('DELETE FROM stock_batches WHERE is_demo = 1');

    // Only delete demo products/customers/suppliers NOT referenced by genuine store records!
    await tx.run(
      `DELETE FROM products WHERE is_demo = 1
       AND product_id NOT IN (SELECT DISTINCT product_id FROM sale_items)
       AND product_id NOT IN (SELECT DISTINCT product_id FROM purchase_items)`
    );
    await tx.run(
      `DELETE FROM customers WHERE is_demo = 1
       AND customer_id NOT IN (SELECT DISTINCT customer_id FROM sales WHERE customer_id IS NOT NULL)`
    );
    await tx.run(
      `DELETE FROM suppliers WHERE is_demo = 1
       AND supplier_id NOT IN (SELECT DISTINCT supplier_id FROM products)
       AND supplier_id NOT IN (SELECT DISTINCT supplier_id FROM purchases)`
    );
  });

  await seedDemoDataset(db, getISTDate, getISTDateTime, addDaysIST);
  await db.run('UPDATE store_settings SET demo_initialized = 1 WHERE setting_id = 1');
}
