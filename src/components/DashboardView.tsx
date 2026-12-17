import React, { useState } from 'react';
import {
  RotateCw,
  AlertTriangle,
  Clock,
  ChevronRight,
  Plus,
  Package,
  TrendingUp,
} from 'lucide-react';
import {
  DashboardMetrics,
  DailySalesData,
  LowStockAlert,
  ExpiryAlert,
  Sale,
  ActiveTab,
} from '../types';

interface DashboardViewProps {
  metrics: DashboardMetrics;
  chartData: DailySalesData[];
  lowStockAlerts: LowStockAlert[];
  expiryAlerts: ExpiryAlert[];
  recentSales: Sale[];
  setActiveTab: (tab: ActiveTab) => void;
  onRefresh: () => void;
  onSelectSale?: (sale: Sale) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  metrics,
  chartData,
  lowStockAlerts,
  expiryAlerts,
  recentSales,
  setActiveTab,
  onRefresh,
  onSelectSale,
}) => {
  const [timeRange, setTimeRange] = useState<'This Week' | 'This Month' | 'This Year'>('This Week');
  const [hoveredBar, setHoveredBar] = useState<DailySalesData | null>(null);

  const maxAmount = Math.max(...chartData.map((d) => d.amount), 1);
  const dailyAverage =
    chartData.length > 0
      ? Math.round(chartData.reduce((sum, item) => sum + item.amount, 0) / chartData.length)
      : 0;
  const peakDay =
    chartData.length > 0
      ? chartData.reduce((best, cur) => (cur.amount > best.amount ? cur : best), chartData[0])
      : null;

  return (
    <div id="dashboard-view" className="space-y-6">
      {/* Top Header Row: Title "Today at the store" + Sales, Customers, Stock level separated by thin orange lines */}
      <div className="sg-card p-5 sm:p-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div>
            <h1 className="sg-page-title">Today at the store</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[14px] text-[#565959]">
              <span>
                Catalog: <strong className="text-[#131921]">{metrics.totalProducts.toLocaleString()}</strong> items ({metrics.totalProductsChange})
              </span>
              <button
                id="btn-dashboard-refresh"
                type="button"
                onClick={onRefresh}
                className="inline-flex items-center gap-1.5 text-[14px] sg-link cursor-pointer min-h-[44px] px-2 -my-2"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Refresh data</span>
              </button>
            </div>
          </div>

          {/* Right KPI Strip with thin orange vertical dividers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 items-stretch">
            {/* Sales */}
            <div id="stat-card-sales" className="sm:px-6 first:sm:pl-0">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-[#565959]">
                Sales
              </p>
              <p className="text-[28px] font-bold text-[#131921] leading-tight mt-0.5 font-mono">
                ${metrics.todaySales.toLocaleString()}
              </p>
              <p className="text-[13px] text-[#067D62] font-semibold mt-0.5">
                {metrics.todaySalesChange}
              </p>
            </div>

            {/* Customers */}
            <div
              id="stat-card-customers"
              className="sm:px-6 sm:border-l sm:border-[#FF9900] border-t sm:border-t-0 border-[#FF9900] pt-3 sm:pt-0"
            >
              <p className="text-[13px] font-semibold uppercase tracking-wide text-[#565959]">
                Customers
              </p>
              <p className="text-[28px] font-bold text-[#131921] leading-tight mt-0.5 font-mono">
                {metrics.totalCustomers.toLocaleString()}
              </p>
              <p className="text-[13px] text-[#067D62] font-semibold mt-0.5">
                {metrics.totalCustomersChange}
              </p>
            </div>

            {/* Stock level */}
            <div
              id="stat-card-stock"
              className="sm:px-6 sm:pr-0 sm:border-l sm:border-[#FF9900] border-t sm:border-t-0 border-[#FF9900] pt-3 sm:pt-0"
            >
              <p className="text-[13px] font-semibold uppercase tracking-wide text-[#565959]">
                Stock level
              </p>
              <p className="text-[28px] font-bold text-[#131921] leading-tight mt-0.5 font-mono">
                {metrics.stockPercentage}%
              </p>
              <p className="text-[13px] text-[#B12704] font-semibold mt-0.5">
                {metrics.stockPercentageChange}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Left 60% ("Shelves to refill") + Right 40% (Weekly sales chart, Expiry alert box, New bill button) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Left Card (60% width -> 3 of 5 columns): Shelves to refill */}
        <section className="lg:col-span-3 sg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D5D9D9]">
            <div>
              <h2 className="sg-section-title">Shelves to refill</h2>
              <p className="text-[14px] text-[#565959] mt-0.5">
                Products at or below minimum shelf threshold
              </p>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[13px] font-semibold bg-[#EAEDED] text-[#131921] border border-[#D5D9D9]">
              {lowStockAlerts.length} {lowStockAlerts.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="divide-y divide-[#D5D9D9]">
            {lowStockAlerts.map((item) => {
              const safeMin = Math.max(item.min_stock, 1);
              const ratio = item.quantity / safeMin;
              const isCritical = item.quantity === 0 || ratio <= 0.5;
              const fillPercent = Math.min(100, Math.max(item.quantity > 0 ? 6 : 0, Math.round(ratio * 100)));

              return (
                <div key={item.product_id} className="py-4 first:pt-4 last:pb-2 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[15px] font-semibold text-[#131921]">
                        {item.product_name}
                      </span>
                      <span className="ml-2 text-[13px] text-[#565959]">
                        {item.category_name} • {item.supplier_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span
                        className={`text-[12px] font-bold px-2 py-0.5 rounded-full ${
                          isCritical
                            ? 'bg-[#FDF2F2] text-[#B12704] border border-[#F5C6CB]'
                            : 'bg-[#FDF6EC] text-[#8A4B08] border border-[#F3D9B1]'
                        }`}
                      >
                        {isCritical ? 'Critical' : 'Low'}
                      </span>
                      <span className="text-[14px] font-semibold font-mono text-[#131921]">
                        {item.quantity} of {item.min_stock}
                      </span>
                    </div>
                  </div>

                  {/* Thin Stock Bar */}
                  <div
                    className="w-full h-2 bg-[#EAEDED] rounded-full overflow-hidden"
                    role="progressbar"
                    aria-valuenow={item.quantity}
                    aria-valuemin={0}
                    aria-valuemax={item.min_stock}
                    aria-label={`${item.product_name}: ${item.quantity} of ${item.min_stock}`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCritical ? 'bg-[#B12704]' : 'bg-[#8A4B08]'
                      }`}
                      style={{ width: `${fillPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {lowStockAlerts.length === 0 && (
              <div className="py-10 text-center space-y-2">
                <Package className="w-8 h-8 text-[#565959] mx-auto" />
                <p className="text-[15px] font-semibold text-[#131921]">
                  All shelves are stocked
                </p>
                <p className="text-[14px] text-[#565959]">
                  Every product is currently above its minimum stock level.
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 mt-2 border-t border-[#D5D9D9] flex items-center justify-between">
            <button
              id="btn-view-all-criticals"
              type="button"
              onClick={() => setActiveTab('inventory')}
              className="sg-link inline-flex items-center gap-1 text-[14px] min-h-[44px] cursor-pointer"
            >
              <span>Review inventory & reorder</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Right Column (40% width -> 2 of 5 columns): Weekly sales chart, Expiry alert box, New bill button */}
        <div className="lg:col-span-2 space-y-6">
          {/* New bill primary button */}
          <button
            id="btn-dashboard-new-bill"
            type="button"
            onClick={() => setActiveTab('sales')}
            className="w-full sg-btn-primary px-6 py-3 text-[15px] flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Plus className="w-5 h-5" />
            <span>New bill</span>
          </button>

          {/* Weekly Sales Bar Chart */}
          <section id="daily-sales-trend-card" className="sg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D5D9D9]">
              <div>
                <h2 className="sg-section-title">Weekly sales</h2>
                <p className="text-[13px] text-[#565959] mt-0.5">
                  Daily revenue (today highlighted)
                </p>
              </div>
              <select
                id="select-chart-timerange"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as any)}
                aria-label="Weekly sales time range"
                className="min-h-[44px] px-3 py-1.5 text-[14px] font-semibold text-[#131921] bg-white border border-[#D5D9D9] rounded-[8px] cursor-pointer"
              >
                <option value="This Week">This Week</option>
                <option value="This Month">This Month</option>
                <option value="This Year">This Year</option>
              </select>
            </div>

            {/* Bars */}
            <div className="mt-6 pt-6 pb-2 px-1 h-52 flex items-end justify-between gap-2 border-b border-[#D5D9D9]">
              {chartData.map((item) => {
                const heightPercent = Math.round((item.amount / maxAmount) * 100);
                const isToday = Boolean(item.isToday);

                return (
                  <div
                    key={item.day}
                    onMouseEnter={() => setHoveredBar(item)}
                    onMouseLeave={() => setHoveredBar(null)}
                    className="flex-1 flex flex-col items-center h-full justify-end group relative cursor-pointer"
                  >
                    {(isToday || hoveredBar?.day === item.day) && (
                      <div className="absolute -top-6 z-10 whitespace-nowrap">
                        <span className="bg-[#131921] text-white text-[11px] font-bold px-1.5 py-0.5 rounded">
                          ${item.amount.toLocaleString()}
                        </span>
                      </div>
                    )}

                    <div className="w-full bg-[#EAEDED] rounded-t h-36 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t transition-all duration-300 ${
                          isToday
                            ? 'bg-[#FF9900]'
                            : 'bg-[#232F3E] group-hover:bg-[#131921]'
                        }`}
                        style={{ height: `${Math.max(heightPercent, 10)}%` }}
                      />
                    </div>

                    <span
                      className={`text-[12px] mt-2 font-semibold ${
                        isToday ? 'text-[#131921] font-bold underline decoration-[#FF9900] decoration-2 underline-offset-4' : 'text-[#565959]'
                      }`}
                    >
                      {item.day.slice(0, 3)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#565959]">
              <span>Daily avg: <strong className="text-[#131921] font-mono">${dailyAverage.toLocaleString()}</strong></span>
              {peakDay && (
                <span className="inline-flex items-center gap-1 text-[#067D62] font-semibold">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Peak: {peakDay.day} (${peakDay.amount.toLocaleString()})
                </span>
              )}
            </div>
          </section>

          {/* Expiry Alert Box */}
          <section className="sg-card p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
              <h2 className="sg-section-title flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#B12704]" />
                <span>Expiry alerts</span>
              </h2>
              <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-full bg-[#FDF2F2] text-[#B12704] border border-[#F5C6CB]">
                {expiryAlerts.length} expiring
              </span>
            </div>

            <div className="mt-3 divide-y divide-[#D5D9D9]">
              {expiryAlerts.slice(0, 3).map((item) => (
                <div key={item.product_id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#131921] truncate">
                      {item.product_name}
                    </p>
                    <p className="text-[13px] text-[#565959]">
                      Batch {item.batch_number} • {item.quantity} units
                    </p>
                  </div>
                  <span className="text-[13px] font-bold text-[#B12704] whitespace-nowrap">
                    {item.days_remaining <= 0
                      ? 'Expired'
                      : `${item.days_remaining}d left`}
                  </span>
                </div>
              ))}

              {expiryAlerts.length === 0 && (
                <div className="py-6 text-center text-[14px] text-[#565959]">
                  No items expiring within 30 days.
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#D5D9D9]">
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className="sg-link inline-flex items-center gap-1 text-[14px] min-h-[44px] cursor-pointer"
              >
                <span>View all expiry batches</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Section: Recent Sales & Real-time Transactions */}
      <section id="recent-transactions-card" className="sg-card overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-[#D5D9D9] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="sg-section-title">Recent transactions</h2>
            <p className="text-[14px] text-[#565959] mt-0.5">
              Latest completed and pending point-of-sale bills
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('sales')}
            className="sg-link inline-flex items-center gap-1 text-[14px] min-h-[44px] cursor-pointer"
          >
            <span>Open billing terminal</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px] text-[#131921] min-w-[640px]">
            <thead className="bg-[#EAEDED]/60 border-b border-[#D5D9D9] text-[12px] font-bold text-[#565959] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5">Invoice</th>
                <th className="py-3 px-5">Date & Time</th>
                <th className="py-3 px-5">Customer</th>
                <th className="py-3 px-5">Items</th>
                <th className="py-3 px-5">Total Amount</th>
                <th className="py-3 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5D9D9]">
              {recentSales.slice(0, 5).map((sale) => (
                <tr
                  key={sale.sale_id}
                  onClick={() => onSelectSale && onSelectSale(sale)}
                  className="hover:bg-[#EAEDED]/40 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-mono font-semibold text-[#007185]">
                    #{sale.invoice_no}
                  </td>
                  <td className="py-3.5 px-5 text-[#565959]">
                    {sale.sale_date}
                  </td>
                  <td className="py-3.5 px-5 font-semibold text-[#131921]">
                    {sale.customer_name || 'Walk-in Customer'}
                  </td>
                  <td className="py-3.5 px-5 text-[#565959]">
                    {sale.items.length} {sale.items.length === 1 ? 'item' : 'items'}
                  </td>
                  <td className="py-3.5 px-5 font-bold font-mono text-[#131921]">
                    ${sale.total_amount.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-bold uppercase ${
                        sale.status === 'COMPLETED'
                          ? 'bg-[#E6F4F1] text-[#067D62]'
                          : sale.status === 'REFUNDED'
                          ? 'bg-[#FDF2F2] text-[#B12704]'
                          : 'bg-[#FDF6EC] text-[#8A4B08]'
                      }`}
                    >
                      {sale.status}
                    </span>
                  </td>
                </tr>
              ))}

              {recentSales.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#565959] text-[15px]">
                    No recent transactions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
