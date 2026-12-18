-- ============================================================================
-- ADITYA PROVISIONS – Initial Store Seed Reference (Indian Grocery Store)
-- Currency: INR (₹) | Passwords hashed with bcrypt | No plaintext passwords
-- ============================================================================

USE aditya_provisions_db;

INSERT IGNORE INTO store_settings (setting_id, store_name, application_name, store_type, address, phone, email, gstin)
VALUES (1, 'ADITYA PROVISIONS', 'Aditya Provisions – Store Management', 'Grocery & Provision Store', '', '', '', '');

INSERT IGNORE INTO categories (category_id, category_name, description, default_gst_rate, icon_name, color_code) VALUES
(1, 'Rice & Grains', 'Basmati, Kolam, Poha, Wheat Flour & Grains', 0.00, 'Package', '#15803D'),
(2, 'Pulses & Dals', 'Toor Dal, Moong Dal, Chana Dal, Rajma & Pulses', 0.00, 'Layers', '#16A34A'),
(3, 'Edible Oils', 'Sunflower Oil, Soybean Oil, Mustard Oil & Groundnut Oil', 5.00, 'Droplets', '#D97706'),
(4, 'Spices & Masalas', 'Turmeric, Red Chilli, Garam Masala, Coriander & Cumin Seeds', 5.00, 'Flame', '#B45309'),
(5, 'Biscuits & Snacks', 'Parle-G, Good Day, Marie Gold, Kurkure & Chips', 12.00, 'Cookie', '#EA580C'),
(6, 'Beverages', 'Tea Powder, Coffee, Fruit Juices & Cold Drinks', 12.00, 'Coffee', '#0284C7'),
(7, 'Dairy Products', 'Milk, Butter, Cheese, Ghee, Paneer & Curd', 5.00, 'Milk', '#2563EB'),
(8, 'Personal Care', 'Soaps, Shampoos, Toothpaste, Hair Oil & Handwash', 18.00, 'Sparkles', '#7C3AED'),
(9, 'Household Products', 'Detergent Powder, Dishwash Bar, Floor & Toilet Cleaners, Bags', 18.00, 'SprayCan', '#0D9488'),
(10, 'Packaged Foods', 'Noodles, Pasta, Sauces, Jams & Ready Mixes', 12.00, 'Box', '#DB2777'),
(11, 'Sugar & Salt', 'Sugar, Jaggery, Iodized Salt & Rock Salt', 5.00, 'Package', '#4F46E5'),
(12, 'Dry Fruits', 'Almonds, Cashews, Raisins & Pistachios', 12.00, 'Apple', '#9333EA'),
(13, 'Other Grocery Items', 'Matches, Incense, Stationery & Daily Essentials', 5.00, 'ShoppingBag', '#475569');
