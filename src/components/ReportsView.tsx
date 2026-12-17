import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { Product, Sale, Category } from '../types';

interface ReportsViewProps {
  products: Product[];
  sales: Sale[];
  categories: Category[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ products, sales, categories }) => {
  const [reportRange, setReportRange] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('weekly');

  const totalRevenue = sales.reduce((sum, s) => sum + s.total_amount, 0);
  const totalCostOfGoods = sales.reduce(
    (sum, s) =>
      sum +
      s.items.reduce((itemSum, item) => {
        const prod = products.find((p) => p.product_id === item.product_id);
        return itemSum + (prod ? prod.purchase_price * item.quantity : 0);
      }, 0),
    0
  );
  const grossProfit = totalRevenue - totalCostOfGoods;
  const profitMarginPercent = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  // Category sales breakdown
  const categoryRevenueMap: Record<string, { revenue: number; itemsSold: number }> = {};
  categories.forEach((c) => {
    categoryRevenueMap[c.category_name] = { revenue: 0, itemsSold: 0 };
  });

  sales.forEach((sale) => {
    sale.items.forEach((item) => {
      const prod = products.find((p) => p.product_id === item.product_id);
      const catName = prod?.category_name || 'General';
      if (!categoryRevenueMap[catName]) {
        categoryRevenueMap[catName] = { revenue: 0, itemsSold: 0 };
      }
      categoryRevenueMap[catName].revenue += item.total_price;
      categoryRevenueMap[catName].itemsSold += item.quantity;
    });
  });

  // Top selling products
  const productSalesMap: Record<number, { name: string; quantity: number; revenue: number }> = {};
  sales.forEach((sale) => {
    sale.items.forEach((item) => {
      if (!productSalesMap[item.product_id]) {
        productSalesMap[item.product_id] = {
          name: item.product_name || 'Unknown Product',
          quantity: 0,
          revenue: 0,
        };
      }
      productSalesMap[item.product_id].quantity += item.quantity;
      productSalesMap[item.product_id].revenue += item.total_price;
    });
  });

  const topSellingProducts = Object.values(productSalesMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const exportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,Invoice No,Date,Customer,Total Amount,Status\n';
    sales.forEach((s) => {
      csvContent += `${s.invoice_no},${s.sale_date},${s.customer_name || 'Walk-in'},${s.total_amount.toFixed(2)},${s.status}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SmartStore_Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="reports-analytics-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="sg-page-title">Reports</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Store profitability, category revenue share, and top-selling items.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={reportRange}
            onChange={(e) => setReportRange(e.target.value as any)}
            aria-label="Report period"
            className="min-h-[44px] text-[14px] font-semibold text-[#131921] bg-white border border-[#D5D9D9] rounded-[8px] px-3 py-2 cursor-pointer"
          >
            <option value="daily">Daily Summary</option>
            <option value="weekly">Weekly Summary</option>
            <option value="monthly">Monthly Summary</option>
            <option value="yearly">Annual Fiscal</option>
          </select>

          <button
            id="btn-export-csv"
            type="button"
            onClick={exportCSV}
            className="sg-btn-primary px-5 text-[14px] inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sg-card p-5">
          <p className="text-[13px] font-bold text-[#565959] uppercase tracking-wide">Gross Revenue</p>
          <p className="text-[28px] font-bold text-[#131921] mt-1 font-mono">
            ${totalRevenue.toFixed(2)}
          </p>
          <p className="text-[13px] text-[#067D62] font-semibold mt-1">
            From {sales.length} transactions
          </p>
        </div>

        <div className="sg-card p-5">
          <p className="text-[13px] font-bold text-[#565959] uppercase tracking-wide">Cost of Goods</p>
          <p className="text-[28px] font-bold text-[#131921] mt-1 font-mono">
            ${totalCostOfGoods.toFixed(2)}
          </p>
          <p className="text-[13px] text-[#565959] mt-1">Based on purchase cost</p>
        </div>

        <div className="sg-card p-5">
          <p className="text-[13px] font-bold text-[#565959] uppercase tracking-wide">Gross Profit</p>
          <p className="text-[28px] font-bold text-[#067D62] mt-1 font-mono">
            +${grossProfit.toFixed(2)}
          </p>
          <p className="text-[13px] text-[#067D62] font-semibold mt-1">Net after COGS</p>
        </div>

        <div className="sg-card p-5">
          <p className="text-[13px] font-bold text-[#565959] uppercase tracking-wide">Profit Margin</p>
          <p className="text-[28px] font-bold text-[#131921] mt-1 font-mono">
            {profitMarginPercent.toFixed(1)}%
          </p>
          <p className="text-[13px] text-[#565959] mt-1">Average retail markup</p>
        </div>
      </div>

      {/* Category Revenue + Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Share */}
        <section className="sg-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
            <h2 className="sg-section-title">Revenue by category</h2>
            <span className="text-[13px] text-[#565959]">Department share</span>
          </div>

          <div className="space-y-3.5">
            {Object.entries(categoryRevenueMap).map(([catName, data]) => {
              const share = totalRevenue > 0 ? (data.revenue / totalRevenue) * 100 : 0;
              return (
                <div key={catName} className="space-y-1.5 text-[14px]">
                  <div className="flex justify-between font-semibold">
                    <span className="text-[#131921]">{catName}</span>
                    <span className="text-[#131921] font-mono">
                      ${data.revenue.toFixed(2)} ({share.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-[#EAEDED] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#FF9900] h-full rounded-full transition-all duration-500"
                      style={{ width: `${data.revenue > 0 ? Math.max(share, 3) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {Object.keys(categoryRevenueMap).length === 0 && (
              <p className="text-[15px] text-[#565959] text-center py-8">
                No category revenue recorded yet.
              </p>
            )}
          </div>
        </section>

        {/* Top Selling Products */}
        <section className="sg-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
            <h2 className="sg-section-title">Top selling products</h2>
            <span className="text-[13px] text-[#565959]">By revenue</span>
          </div>

          <div className="divide-y divide-[#D5D9D9]">
            {topSellingProducts.map((p, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-3 text-[15px]">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-[#232F3E] text-white font-bold flex items-center justify-center text-[12px] flex-shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-[#131921] truncate">{p.name}</p>
                    <p className="text-[13px] text-[#565959]">{p.quantity} units sold</p>
                  </div>
                </div>
                <span className="font-bold text-[#131921] font-mono flex-shrink-0">
                  ${p.revenue.toFixed(2)}
                </span>
              </div>
            ))}

            {topSellingProducts.length === 0 && (
              <p className="text-[15px] text-[#565959] text-center py-8">
                No products have been sold yet in this session.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
