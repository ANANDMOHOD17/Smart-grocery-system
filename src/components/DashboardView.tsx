import React, { useState } from 'react';
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Warehouse,
  AlertTriangle,
  Clock,
  TrendingUp,
  TrendingDown,
  Users,
  Receipt,
  Plus,
  ShoppingCart,
  UserPlus,
  BarChart3,
  RotateCw,
  ArrowRight,
  Award,
} from 'lucide-react';
import { ActiveTab, DashboardData, UserRole } from '../types';
import { formatDateTimeIN, formatINR, formatNumberIN } from '../utils/format';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  userRole: UserRole;
  userFullName: string;
  onRefresh: () => void;
  setActiveTab: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  loading,
  userRole,
  userFullName,
  onRefresh,
  setActiveTab,
}) => {
  const [chartTab, setChartTab] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const isAdmin = userRole === 'Admin';

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="ap-card p-6 animate-pulse h-28" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="ap-card p-5 h-28 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const cards = data?.cards || {
    today_sales: 0,
    yesterday_sales: 0,
    today_orders: 0,
    yesterday_orders: 0,
    total_products: 0,
    total_inventory_value: 0,
    low_stock_count: 0,
    expiring_count: 0,
    today_profit: 0,
    yesterday_profit: 0,
    total_customers: 0,
    total_orders: 0,
    total_purchases: 0,
    gross_profit: 0,
    net_profit: 0,
  };

  const overview = data?.today_overview || {
    total_sales: 0,
    cash_sales: 0,
    upi_sales: 0,
    card_sales: 0,
    bank_sales: 0,
    credit_sales: 0,
    sales_growth_pct: null,
  };

  const chartPoints = data?.charts?.[chartTab] || [];
  const maxChartAmount = Math.max(...chartPoints.map((c) => c.amount), 100);
  const lowStock = data?.low_stock_alerts || [];
  const expiryAlerts = data?.expiry_alerts || [];
  const recentTx = data?.recent_transactions || [];
  const topProducts = data?.top_products || [];

  const renderTrend = (current: number, previous: number, isCurrency = false) => {
    if (previous <= 0 && current <= 0) return <span className="text-slate-500">No prior day sales</span>;
    if (previous <= 0 && current > 0) {
      return (
        <span className="text-[#15803D] inline-flex items-center gap-1">
          <TrendingUp className="w-3.5 h-3.5" />
          Active today
        </span>
      );
    }
    const diff = current - previous;
    const pct = ((diff / previous) * 100).toFixed(1);
    const positive = diff >= 0;
    return (
      <span className={`inline-flex items-center gap-1 ${positive ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
        {positive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
        {positive ? '+' : ''}
        {pct}% vs yesterday ({isCurrency ? formatINR(previous, true) : previous})
      </span>
    );
  };

  const kpiCards = [
    {
      label: "Today's Sales",
      value: formatINR(cards.today_sales),
      sub: renderTrend(cards.today_sales, cards.yesterday_sales, true),
      icon: IndianRupee,
      accent: 'bg-emerald-50 text-[#15803D] border-emerald-200',
    },
    {
      label: "Today's Orders",
      value: formatNumberIN(cards.today_orders),
      sub: renderTrend(cards.today_orders, cards.yesterday_orders, false),
      icon: ShoppingBag,
      accent: 'bg-slate-100 text-[#0F172A] border-slate-200',
    },
    {
      label: 'Total Products',
      value: formatNumberIN(cards.total_products),
      sub: <span className="text-slate-500">Active store catalog SKUs</span>,
      icon: Package,
      accent: 'bg-emerald-50 text-[#15803D] border-emerald-200',
    },
    {
      label: 'Total Inventory Value',
      value: formatINR(cards.total_inventory_value),
      sub: <span className="text-slate-500">At purchase cost valuation</span>,
      icon: Warehouse,
      accent: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      label: 'Low Stock Products',
      value: formatNumberIN(cards.low_stock_count),
      sub: (
        <span className={cards.low_stock_count > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#15803D]'}>
          {cards.low_stock_count > 0 ? 'Needs restocking' : 'All shelves stocked'}
        </span>
      ),
      icon: AlertTriangle,
      accent: cards.low_stock_count > 0 ? 'bg-red-50 text-[#B91C1C] border-red-200' : 'bg-emerald-50 text-[#15803D] border-emerald-200',
    },
    {
      label: 'Expiring Products',
      value: formatNumberIN(cards.expiring_count),
      sub: (
        <span className={cards.expiring_count > 0 ? 'text-amber-700 font-semibold' : 'text-[#15803D]'}>
          {cards.expiring_count > 0 ? 'Check expiry batches' : 'No near-expiry batches'}
        </span>
      ),
      icon: Clock,
      accent: cards.expiring_count > 0 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-[#15803D] border-emerald-200',
    },
    {
      label: "Today's Profit",
      value: formatINR(cards.today_profit),
      sub: renderTrend(cards.today_profit, cards.yesterday_profit, true),
      icon: TrendingUp,
      accent: cards.today_profit >= 0 ? 'bg-emerald-50 text-[#15803D] border-emerald-200' : 'bg-red-50 text-[#B91C1C] border-red-200',
    },
    {
      label: 'Total Customers',
      value: formatNumberIN(cards.total_customers),
      sub: <span className="text-slate-500">Registered store shoppers</span>,
      icon: Users,
      accent: 'bg-slate-100 text-[#0F172A] border-slate-200',
    },
  ];

  return (
    <div id="dashboard-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Welcome, {userFullName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Here&apos;s what&apos;s happening at Aditya Provisions today.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="ap-btn-secondary px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* G. Quick Actions */}
      <section aria-label="Quick Actions" className="ap-card p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('billing')}
            className="ap-btn-primary px-4 text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            <span>Create New Bill</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className="ap-btn-secondary px-4 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#15803D]" />
              <span>Add Product</span>
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('purchases')}
              className="ap-btn-secondary px-4 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-amber-600" />
              <span>Add Purchase</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className="ap-btn-secondary px-4 text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-slate-700" />
            <span>Add Customer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className="ap-btn-secondary px-4 text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Warehouse className="w-4 h-4 text-slate-700" />
            <span>View Inventory</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="ap-btn-secondary px-4 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-slate-700" />
              <span>View Reports</span>
            </button>
          )}
        </div>
      </section>

      {/* 8 Summary KPI Cards */}
      <section aria-label="Store Key Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="ap-card p-5 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className="text-2xl font-bold text-[#0F172A] mt-1 font-mono">
                    {card.value}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-lg border flex items-center justify-center flex-shrink-0 ${card.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="text-xs font-medium">{card.sub}</div>
            </div>
          );
        })}
      </section>

      {/* Overall Store Totals (Total Orders, Total Purchases, Gross Profit, Net Profit) */}
      <section aria-label="Overall Store Financials" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Total Orders</p>
          <p className="text-xl font-bold font-mono text-[#0F172A] mt-1">
            {formatNumberIN(cards.total_orders ?? cards.today_orders)}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Total Purchases</p>
          <p className="text-xl font-bold font-mono text-[#0F172A] mt-1">
            {formatINR(cards.total_purchases ?? 0)}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Gross Profit</p>
          <p className="text-xl font-bold font-mono text-[#15803D] mt-1">
            {formatINR(cards.gross_profit ?? 0)}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Net Profit</p>
          <p className={`text-xl font-bold font-mono mt-1 ${(cards.net_profit ?? 0) >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
            {formatINR(cards.net_profit ?? 0)}
          </p>
        </div>
      </section>

      {/* A. Today's Sales Overview + B. Sales Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* A. Today's Sales Overview */}
        <section className="ap-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">Today&apos;s Sales Overview</h2>
              <p className="text-xs text-slate-500">Breakdown by payment mode</p>
            </div>
            {overview.sales_growth_pct !== null && (
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  overview.sales_growth_pct >= 0
                    ? 'bg-emerald-50 text-[#15803D]'
                    : 'bg-red-50 text-[#B91C1C]'
                }`}
              >
                {overview.sales_growth_pct >= 0 ? '+' : ''}
                {overview.sales_growth_pct}%
              </span>
            )}
          </div>

          <div className="p-4 rounded-lg bg-[#0F172A] text-white flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">Today&apos;s Total Sales</span>
            <span className="text-xl font-bold font-mono text-amber-400">
              {formatINR(overview.total_sales)}
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            {[
              { label: 'Cash Sales', val: overview.cash_sales, dot: 'bg-emerald-600' },
              { label: 'UPI Sales', val: overview.upi_sales, dot: 'bg-amber-500' },
              { label: 'Card Sales', val: overview.card_sales, dot: 'bg-slate-700' },
              { label: 'Bank Transfer', val: overview.bank_sales, dot: 'bg-sky-600' },
              { label: 'Credit / Udhaar Sales', val: overview.credit_sales, dot: 'bg-[#B91C1C]' },
            ].map((row) => (
              <div key={row.label} className="py-2.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <span className={`w-2.5 h-2.5 rounded-full ${row.dot}`} />
                  {row.label}
                </span>
                <span className="font-mono font-bold text-[#0F172A]">{formatINR(row.val)}</span>
              </div>
            ))}
          </div>
        </section>

        {/* B. Sales Analytics */}
        <section className="lg:col-span-2 ap-card p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">Sales Analytics</h2>
              <p className="text-xs text-slate-500">Revenue trends in Indian Rupees (₹)</p>
            </div>

            <div className="inline-flex bg-slate-100 p-1 rounded-lg gap-1">
              {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setChartTab(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer transition-colors ${
                    chartTab === tab
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {chartPoints.length > 0 ? (
            <div className="mt-6 pt-6 pb-2 h-56 flex items-end justify-between gap-2 sm:gap-4 border-b border-slate-200">
              {chartPoints.map((pt) => {
                const heightPct = Math.round((pt.amount / maxChartAmount) * 100);
                return (
                  <div key={pt.label} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                    <div className="mb-1 text-[11px] font-mono font-semibold text-slate-700 opacity-85 group-hover:opacity-100 text-center">
                      {pt.amount > 0 ? formatINR(pt.amount, true) : '₹0'}
                    </div>
                    <div className="w-full max-w-[56px] bg-slate-100 rounded-t h-36 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t transition-all duration-300 ${
                          pt.isCurrent ? 'bg-[#15803D]' : 'bg-[#1E293B] group-hover:bg-amber-500'
                        }`}
                        style={{ height: `${pt.amount > 0 ? Math.max(heightPct, 8) : 3}%` }}
                      />
                    </div>
                    <span
                      className={`text-xs mt-2 font-semibold truncate max-w-full ${
                        pt.isCurrent ? 'text-[#15803D] font-bold' : 'text-slate-500'
                      }`}
                    >
                      {pt.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-sm text-slate-500">
              No sales data recorded yet. Create your first bill to view trends.
            </div>
          )}

          <div className="pt-3 flex items-center justify-between text-xs text-slate-500">
            <span>Highlighted bar shows the current period</span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className="text-[#15803D] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Open Full Reports</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>
      </div>

      {/* C. Low Stock Alerts & D. Expiry Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* C. Low Stock Alerts */}
        <section className="ap-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#B91C1C]" />
              <span>Low Stock Alerts</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
            >
              Manage Stock →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {lowStock.slice(0, 6).map((item) => {
              const isOut = item.quantity <= 0;
              return (
                <div key={item.product_id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{item.product_name}</p>
                    <p className="text-xs text-slate-500">
                      {item.category_name} • Supplier: {item.supplier_name}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        isOut ? 'bg-red-100 text-[#B91C1C]' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.quantity} / {item.min_stock} {item.unit}
                    </span>
                  </div>
                </div>
              );
            })}

            {lowStock.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                No low-stock products right now.
              </div>
            )}
          </div>
        </section>

        {/* D. Expiry Alerts */}
        <section className="ap-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600" />
              <span>Expiry Alerts</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('expiry')}
              className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
            >
              View Expiry Tracker →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {expiryAlerts.slice(0, 6).map((item) => {
              const isExpired = item.days_remaining < 0;
              const isCritical = item.days_remaining <= 7;
              return (
                <div key={item.product_id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{item.product_name}</p>
                    <p className="text-xs text-slate-500">
                      Batch {item.batch_number} • Qty: {item.quantity} • Value: {formatINR(item.stock_value)}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex-shrink-0 ${
                      isExpired || isCritical
                        ? 'bg-red-100 text-[#B91C1C]'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isExpired ? 'Expired' : item.days_remaining === 0 ? 'Expires Today' : `${item.days_remaining}d left`}
                  </span>
                </div>
              );
            })}

            {expiryAlerts.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                No products approaching expiry.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* E. Recent Transactions & F. Top-Selling Products */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* E. Recent Transactions */}
        <section className="xl:col-span-2 ap-card overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">Recent Transactions</h2>
              <p className="text-xs text-slate-500">Latest bills generated at Aditya Provisions</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('billing')}
              className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
            >
              Billing History →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[660px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Bill No</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTx.map((tx) => (
                  <tr key={tx.sale_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">{tx.invoice_no}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{tx.customer_name}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{formatDateTimeIN(tx.sale_date)}</td>
                    <td className="py-3 px-4 text-slate-700">{tx.payment_method}</td>
                    <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">
                      {formatINR(tx.total_amount)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                          tx.status === 'REFUNDED'
                            ? 'bg-slate-200 text-slate-700'
                            : tx.payment_status === 'Paid'
                            ? 'bg-emerald-100 text-[#15803D]'
                            : tx.payment_status === 'Partial'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-[#B91C1C]'
                        }`}
                      >
                        {tx.status === 'REFUNDED' ? 'REFUNDED' : tx.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}

                {recentTx.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No bills generated yet. Click &quot;Create New Bill&quot; to start billing.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* F. Top-Selling Products */}
        <section className="ap-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>Top-Selling Products</span>
            </h2>
            <span className="text-xs text-slate-500">Actual sales</span>
          </div>

          <div className="divide-y divide-slate-100">
            {topProducts.map((p, idx) => (
              <div key={p.product_id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-[#0F172A] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{p.product_name}</p>
                    <p className="text-xs text-slate-500">{formatNumberIN(p.quantity_sold)} sold</p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold font-mono text-[#0F172A]">{formatINR(p.revenue)}</p>
                  <p className="text-[11px] font-mono text-[#15803D]">+{formatINR(p.profit)} profit</p>
                </div>
              </div>
            ))}

            {topProducts.length === 0 && (
              <div className="py-10 text-center text-sm text-slate-500">
                No product sales recorded yet.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
