# ADITYA PROVISIONS – Smart Store Management System

A full-stack single-store ERP and Point-of-Sale (POS) management system built specifically for **Aditya Provisions** (India), using Indian Rupee (`₹`) `en-IN` formatting, **Asia/Kolkata (IST)** `DD-MM-YYYY` 12-hour timestamps, category-wise GST billing, and integrated relational persistence.

**Live Web App:** https://anandmohod17.github.io/Smart-grocery-system/

---

## Key Features

### Store Operations & POS Billing
- **Dashboard (`Today at the Store`)**: Real-time metrics from actual transactions — Today's Sales (with Cash / UPI / Card / Credit breakdown), Orders, Total Products, Inventory Valuation, Low Stock Alerts, Expiry Alerts, Gross/Net Profit, Total Customers, Revenue Charts, Top-Selling Products, and Recent Transactions.
- **Fast Billing & POS**: Search products by name, SKU, or barcode; category-configurable GST calculation; fixed/percentage discounts; Cash, UPI, Card, Bank Transfer, and **Credit / Udhaar** (full or partial payments); automatic stock deduction and invoice generation (`AP-YYYY-XXXX`); printable **A4 Tax Invoice** and **Thermal Receipt**.
- **Product Management**: Complete Indian grocery catalog across 13+ categories and Indian units (`kg`, `g`, `L`, `ml`, `pcs`, `Packet`, `Box`, `Dozen`, `Bottle`) with Purchase Price, Selling Price, MRP, GST Rate, Min Stock Level, CSV/Excel import & export, and delete protection.
- **Inventory & Expiry Tracking**: Automatic stock reduction on sales and additions on purchase receipts, manual stock adjustments (`Stock Added`, `Stock Sold`, `Stock Adjusted`, `Stock Damaged`, `Stock Expired`, `Stock Returned`), batch-level expiry tracking (Expired, 7 days, 15 days, 30 days), and prevention of expired batch sales.
- **Purchases & Suppliers**: Supplier ledger, purchase orders, GST cost calculation, receiving stock directly into inventory batches, and pending supplier payment settlement.
- **Customers & Udhaar Management**: Customer directory, purchase & invoice history, Udhaar balance tracking, and partial/full credit payment collection.
- **Expense Tracking & Reports**: Store expense management (Rent, Electricity, Salary, Transport, Packaging, Maintenance) integrated into **12 financial and operational reports** (Daily, Weekly, Monthly, Yearly, Product Sales, Profit & Loss, Purchases, Inventory, Low Stock, Expiry, Customer Credit, Payment Methods) with PDF/print and CSV export.

### Security & Deployment Modes
- **Role-Based Access Control**: `Admin` (full store administration, reports, settings, user management, demo data controls) and `Staff` (billing, products, stock lookup, customer registration).
- **Salted Password Hashing**: Passwords are stored using `bcryptjs` hashes — never plaintext in source code or database. Admins can update credentials from the top-right **Profile** menu or **Settings**.
- **Dual Runtime Architecture**:
  - **Connected SQL Mode (Local / Hosted Server)**: Express REST API backed by **MySQL 8.0+** or built-in **Node.js SQLite (`node:sqlite`)** with foreign keys and ACID transactions.
  - **Browser Store Mode (GitHub Pages / Static Hosting)**: Automatically activates when no backend API is reachable, persisting full store operations and demo records in **IndexedDB** without errors.
- **Demo Data Management**: One-click Load, Status Inspection, Clear Demo Transactions, and Safe Demo Reset (`is_demo` flag ensures genuine store records are never deleted).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express 4, `bcryptjs`, HMAC-SHA256 stateless auth tokens
- **Database**: MySQL 8.0+ (`mysql2/promise`) or Node.js built-in SQLite (`node:sqlite`), plus browser IndexedDB standalone adapter for static deployments

---

## Database Schema (16 Relational Tables)

Defined in [`database/database.sql`](database/database.sql) and initialized automatically by [`backend/dbAdapter.js`](backend/dbAdapter.js):

1. `users`
2. `store_settings`
3. `categories`
4. `suppliers`
5. `products`
6. `customers`
7. `purchases`
8. `purchase_items`
9. `stock_batches`
10. `sales`
11. `sale_items`
12. `inventory_movements`
13. `expenses`
14. `payments`
15. `customer_credits`
16. `notifications`

---

## Run Locally

### Prerequisites
- **Node.js** (v22+ recommended for built-in `node:sqlite`, or MySQL 8.0+ with Node 20+)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables (optional)
For zero-config SQLite mode, no `.env` file is required. To connect to MySQL or customize ports/secrets, copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

If using MySQL, import the schema first:
```bash
mysql -u root -p < database/database.sql
```

### 3. Start the Backend API Server
```bash
npm run server
```
Starts the Express API server on `http://localhost:5000`.

### 4. Start the Frontend Dev Server
In a second terminal:
```bash
npm run dev
```
Opens the app on `http://localhost:3000` (with `/api` proxied to `http://localhost:5000`).

### 5. Production Build
```bash
npm run build
```

---

## GitHub Pages & Hosted Backend Configuration

- This repository includes `.github/workflows/deploy.yml`, which automatically builds and deploys `dist/` to GitHub Pages on every push to `main`.
- Without a hosted backend, the live GitHub Pages site runs cleanly in **Browser Store Mode (IndexedDB)**.
- To connect the GitHub Pages frontend to your own hosted Express + MySQL/SQLite backend, set the **`VITE_API_URL`** repository variable in **GitHub Settings → Secrets and variables → Actions → Variables** to your backend base URL (e.g. `https://api.your-domain.com`) and re-run the workflow.
