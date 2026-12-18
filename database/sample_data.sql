-- ============================================================================
-- ADITYA PROVISIONS – Initial Store Data (Indian Grocery & Provision Store)
-- Currency: INR (₹) | No invented store address/GSTIN (configurable in Settings)
-- ============================================================================

USE aditya_provisions_db;

INSERT IGNORE INTO store_settings (setting_id, store_name, application_name, store_type, address, phone, email, gstin)
VALUES (1, 'ADITYA PROVISIONS', 'Aditya Provisions – Store Management', 'Grocery & Provision Store', '', '', '', '');

INSERT IGNORE INTO categories (category_id, category_name, description, default_gst_rate, icon_name, color_code) VALUES
(1, 'Rice & Grains', 'Basmati, Sona Masoori, Poha, Wheat & Millets', 0.00, 'Package', '#15803D'),
(2, 'Pulses & Dals', 'Toor Dal, Moong Dal, Chana Dal, Rajma & Kabuli Chana', 0.00, 'Layers', '#16A34A'),
(3, 'Edible Oils', 'Mustard Oil, Groundnut Oil, Sunflower Oil & Ghee', 5.00, 'Droplets', '#D97706'),
(4, 'Spices & Masalas', 'Turmeric, Chilli, Coriander, Garam Masala & Whole Spices', 5.00, 'Flame', '#B45309'),
(5, 'Biscuits & Snacks', 'Biscuits, Namkeen, Bhujia, Chips & Wafers', 12.00, 'Cookie', '#EA580C'),
(6, 'Beverages', 'Tea, Coffee, Fruit Juices, Health Drinks & Water', 12.00, 'Coffee', '#0284C7'),
(7, 'Dairy Products', 'Milk, Curd, Paneer, Butter & Cheese', 5.00, 'Milk', '#2563EB'),
(8, 'Personal Care', 'Soaps, Shampoos, Toothpaste & Hair Oils', 18.00, 'Sparkles', '#7C3AED'),
(9, 'Home Cleaning', 'Detergents, Dishwash, Floor Cleaners & Phenyl', 18.00, 'SprayCan', '#0D9488'),
(10, 'Packaged Foods', 'Noodles, Pasta, Sauces, Jams & Ready Mixes', 12.00, 'Box', '#DB2777'),
(11, 'Sugar & Salt', 'Sugar, Jaggery, Iodized Salt & Rock Salt', 5.00, 'Package', '#4F46E5'),
(12, 'Dry Fruits', 'Almonds, Cashews, Raisins & Pistachios', 12.00, 'Apple', '#9333EA'),
(13, 'Other Grocery Items', 'Matches, Incense, Stationery & Daily Essentials', 5.00, 'ShoppingBag', '#475569');
