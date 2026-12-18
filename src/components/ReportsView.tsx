import React, { useEffect, useState } from 'react';
import { Download, Printer, Search, BarChart3 } from 'lucide-react';
import { formatDateIN, formatDateTimeIN, formatINR, toCsvCell } from '../utils/format';
import { api } from '../services/api';

interface ReportsViewProps {
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

type ReportKey =
  | 'pnl'
  | 'daily_sales'
  | 'weekly_sales'
  | 'monthly_sales'
  | 'yearly_sales'
  | 'product_sales'
  | 'purchases'
  | 'inventory'
  | 'low_stock'
  | 'expiry'
  | 'customer_credit'
  | 'payment_method';

const REPORT_LIST: { id: ReportKey; label: string }[] = [
  { id: 'pnl', label: '6. Profit & Loss' },
  { id: 'daily_sales', label: '1. Daily Sales' },
  { id: 'weekly_sales', label: '2. Weekly Sales' },
  { id: 'monthly_sales', label: '3. Monthly Sales' },
  { id: 'yearly_sales', label: '4. Yearly Sales' },
  { id: 'product_sales', label: '5. Product Sales' },
  { id: 'purchases', label: '7. Purchase Report' },
  { id: 'inventory', label: '8. Inventory Report' },
  { id: 'low_stock', label: '9. Low Stock Report' },
  { id: 'expiry', label: '10. Expiry Report' },
  { id: 'customer_credit', label: '11. Customer Credit (Udhaar)' },
  { id: 'payment_method', label: '12. Payment Method Report' },
];

export const ReportsView: React.FC<ReportsViewProps> = ({ notify }) => {
  const [activeReport, setActiveReport] = useState<ReportKey>('pnl');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await api.getReports(fromDate || undefined, toDate || undefined);
      setData(res);
    } catch (err: any) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [fromDate, toDate]);

  const pnl = data?.profit_and_loss || {
    total_revenue: 0,
    total_cogs: 0,
    gross_profit: 0,
    total_expenses: 0,
    net_profit: 0,
    total_tax_collected: 0,
    total_discounts: 0,
    total_purchases: 0,
    profit_margin_pct: 0,
  };

  const q = search.trim().toLowerCase();

  const exportCurrentCSV = () => {
    if (!data) return;
    let headers: string[] = [];
    let rows: (string | number)[][] = [];

    if (activeReport === 'pnl') {
      headers = ['Metric', 'Amount (INR)'];
      rows = [
        ['Total Sales Revenue', pnl.total_revenue],
        ['Cost of Goods Sold (COGS)', pnl.total_cogs],
        ['Gross Profit', pnl.gross_profit],
        ['Store Expenses', pnl.total_expenses],
        ['Net Profit', pnl.net_profit],
        ['GST Collected', pnl.total_tax_collected],
        ['Discounts Given', pnl.total_discounts],
      ];
    } else if (activeReport.endsWith('_sales') && activeReport !== 'product_sales') {
      const mapKey = activeReport.replace('_sales', '');
      const list = data.sales_by_period?.[mapKey] || [];
      headers = ['Period', 'Orders', 'Revenue (INR)', 'Tax (INR)', 'Discount (INR)'];
      rows = list.map((r: any) => [r.period, r.orders, r.revenue, r.tax, r.discount]);
    } else if (activeReport === 'product_sales') {
      headers = ['Product', 'Category', 'Units Sold', 'Revenue (INR)', 'COGS (INR)', 'Gross Profit (INR)'];
      rows = (data.product_sales || []).map((r: any) => [
        r.product_name,
        r.category_name,
        r.units_sold,
        r.revenue,
        r.cogs,
        r.gross_profit,
      ]);
    } else if (activeReport === 'purchases') {
      headers = ['PO No', 'Supplier', 'Date', 'Total (INR)', 'Paid (INR)', 'Payment Status'];
      rows = (data.purchases || []).map((r: any) => [
        r.purchase_invoice_no,
        r.supplier_name,
        r.purchase_date,
        r.total_amount,
        r.amount_paid,
        r.payment_status,
      ]);
    } else if (activeReport === 'inventory') {
      headers = ['SKU', 'Product', 'Category', 'Qty', 'Unit', 'Cost Value (INR)', 'Retail Value (INR)', 'Status'];
      rows = (data.inventory || []).map((r: any) => [
        r.sku,
        r.product_name,
        r.category_name,
        r.quantity,
        r.unit,
        r.cost_value,
        r.retail_value,
        r.status,
      ]);
    } else if (activeReport === 'low_stock') {
      headers = ['SKU', 'Product', 'Current Stock', 'Min Stock', 'Deficit', 'Supplier'];
      rows = (data.low_stock || []).map((r: any) => [
        r.sku,
        r.product_name,
        r.quantity,
        r.min_stock,
        r.reorder_deficit,
        r.supplier_name,
      ]);
    } else if (activeReport === 'expiry') {
      headers = ['SKU', 'Product', 'Batch', 'Qty', 'Expiry Date', 'Days Remaining', 'Bucket', 'Stock Value (INR)'];
      rows = (data.expiry || []).map((r: any) => [
        r.sku,
        r.product_name,
        r.batch_number,
        r.quantity,
        r.expiry_date,
        r.days_remaining,
        r.bucket,
        r.stock_value,
      ]);
    } else if (activeReport === 'customer_credit') {
      headers = ['Customer', 'Mobile', 'Total Purchases (INR)', 'Total Paid (INR)', 'Outstanding Udhaar (INR)'];
      rows = (data.customer_credits || []).map((r: any) => [
        r.customer_name,
        r.mobile,
        r.total_purchases,
        r.total_payments,
        r.outstanding_balance,
      ]);
    } else if (activeReport === 'payment_method') {
      headers = ['Payment Method', 'Bills', 'Total Billed (INR)', 'Collected (INR)', 'Udhaar Due (INR)'];
      rows = (data.payment_methods || []).map((r: any) => [
        r.payment_method,
        r.bills_count,
        r.total_billed,
        r.amount_collected,
        r.balance_due,
      ]);
    }

    const csv = [
      headers.map((h) => toCsvCell(h)).join(','),
      ...rows.map((r) => r.map((cell) => toCsvCell(cell)).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Aditya_Provisions_${activeReport}_Report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="reports-view" className="space-y-6">
      {/* Header + Actions */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            12 real-time financial, GST, inventory, expiry, and Udhaar reports in INR (₹)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={exportCurrentCSV} className="ap-btn-secondary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" />
            <span>Export CSV / Excel</span>
          </button>
          <button type="button" onClick={() => window.print()} className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print ap-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">From Date</label>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full min-h-[40px] px-3 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">To Date</label>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full min-h-[40px] px-3 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div className="relative">
          <label className="block text-xs font-bold text-slate-700 mb-1">Search Filter</label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 bottom-3" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter rows..." className="w-full min-h-[40px] pl-9 pr-3 border border-slate-300 rounded-lg text-sm" />
        </div>
        <button
          type="button"
          onClick={() => {
            setFromDate('');
            setToDate('');
            setSearch('');
          }}
          className="ap-btn-secondary px-4 text-xs cursor-pointer"
        >
          Clear Filters
        </button>
      </div>

      {/* 12 Report Selector Pills */}
      <div className="no-print flex flex-wrap gap-2">
        {REPORT_LIST.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setActiveReport(r.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              activeReport === r.id
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Printable Report Body */}
      <div id="printable-document" className="space-y-6">
        <div className="hidden print:block pb-3 border-b-2 border-[#0F172A]">
          <h2 className="text-xl font-bold">ADITYA PROVISIONS – Store Report</h2>
          <p className="text-xs text-slate-600">
            Report: {REPORT_LIST.find((r) => r.id === activeReport)?.label}
            {fromDate || toDate ? ` | Range: ${fromDate || 'Start'} to ${toDate || 'Today'}` : ''}
          </p>
        </div>

        {loading && !data ? (
          <div className="ap-card p-10 text-center text-sm text-slate-500">Loading reports...</div>
        ) : (
          <>
            {/* 6. Profit & Loss Report */}
            {activeReport === 'pnl' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="ap-card p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Total Revenue</p>
                    <p className="text-xl font-bold font-mono mt-1">{formatINR(pnl.total_revenue)}</p>
                  </div>
                  <div className="ap-card p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Cost of Goods (COGS)</p>
                    <p className="text-xl font-bold font-mono text-slate-700 mt-1">{formatINR(pnl.total_cogs)}</p>
                  </div>
                  <div className="ap-card p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Gross Profit</p>
                    <p className="text-xl font-bold font-mono text-[#15803D] mt-1">{formatINR(pnl.gross_profit)}</p>
                  </div>
                  <div className="ap-card p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Store Expenses</p>
                    <p className="text-xl font-bold font-mono text-[#B91C1C] mt-1">-{formatINR(pnl.total_expenses)}</p>
                  </div>
                  <div className="ap-card p-4 bg-[#0F172A] text-white">
                    <p className="text-xs font-bold uppercase text-slate-300">Net Profit ({pnl.profit_margin_pct}%)</p>
                    <p className={`text-xl font-bold font-mono mt-1 ${pnl.net_profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {formatINR(pnl.net_profit)}
                    </p>
                  </div>
                </div>

                <div className="ap-card p-6 space-y-3 text-sm">
                  <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-[#15803D]" />
                    <span>Profit &amp; Loss Statement (Actual Cost vs Sales vs Expenses)</span>
                  </h3>
                  <div className="divide-y divide-slate-100">
                    <div className="py-2.5 flex justify-between"><span>Sales Revenue (Completed Bills)</span><strong className="font-mono">{formatINR(pnl.total_revenue)}</strong></div>
                    <div className="py-2.5 flex justify-between text-slate-600"><span>Less: Cost of Goods Sold (COGS)</span><span className="font-mono">-{formatINR(pnl.total_cogs)}</span></div>
                    <div className="py-2.5 flex justify-between font-bold text-[#15803D]"><span>Gross Profit (Revenue − COGS)</span><span className="font-mono">{formatINR(pnl.gross_profit)}</span></div>
                    <div className="py-2.5 flex justify-between text-slate-600"><span>Less: Store Operating Expenses</span><span className="font-mono">-{formatINR(pnl.total_expenses)}</span></div>
                    <div className="py-3 flex justify-between text-base font-bold border-t-2 border-[#0F172A]"><span>Net Store Profit</span><span className="font-mono">{formatINR(pnl.net_profit)}</span></div>
                    <div className="py-2.5 flex justify-between text-xs text-slate-500"><span>GST Collected (Included in Revenue)</span><span className="font-mono">{formatINR(pnl.total_tax_collected)}</span></div>
                    <div className="py-2.5 flex justify-between text-xs text-slate-500"><span>Total Wholesale Purchases in Period</span><span className="font-mono">{formatINR(pnl.total_purchases)}</span></div>
                  </div>
                </div>
              </div>
            )}

            {/* 1-4. Daily, Weekly, Monthly, Yearly Sales */}
            {(activeReport === 'daily_sales' ||
              activeReport === 'weekly_sales' ||
              activeReport === 'monthly_sales' ||
              activeReport === 'yearly_sales') && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">Period</th>
                        <th className="py-3 px-4">Bills Count</th>
                        <th className="py-3 px-4">Total Revenue (₹)</th>
                        <th className="py-3 px-4">GST Collected (₹)</th>
                        <th className="py-3 px-4">Discounts (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.sales_by_period?.[activeReport.replace('_sales', '')] || [])
                        .filter((r: any) => !q || String(r.period).toLowerCase().includes(q))
                        .map((r: any) => (
                          <tr key={r.period}>
                            <td className="py-3 px-4 font-mono font-bold">{r.period}</td>
                            <td className="py-3 px-4 font-mono">{r.orders}</td>
                            <td className="py-3 px-4 font-mono font-bold text-[#15803D]">{formatINR(r.revenue)}</td>
                            <td className="py-3 px-4 font-mono">{formatINR(r.tax)}</td>
                            <td className="py-3 px-4 font-mono">{formatINR(r.discount)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. Product Sales Report */}
            {activeReport === 'product_sales' && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Units Sold</th>
                        <th className="py-3 px-4">Revenue (₹)</th>
                        <th className="py-3 px-4">COGS (₹)</th>
                        <th className="py-3 px-4">Gross Profit (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.product_sales || [])
                        .filter((r: any) => !q || r.product_name.toLowerCase().includes(q))
                        .map((r: any) => (
                          <tr key={r.product_id}>
                            <td className="py-3 px-4 font-semibold">{r.product_name}</td>
                            <td className="py-3 px-4 text-slate-600">{r.category_name}</td>
                            <td className="py-3 px-4 font-mono">{r.units_sold}</td>
                            <td className="py-3 px-4 font-mono font-bold">{formatINR(r.revenue)}</td>
                            <td className="py-3 px-4 font-mono text-slate-600">{formatINR(r.cogs)}</td>
                            <td className="py-3 px-4 font-mono font-bold text-[#15803D]">{formatINR(r.gross_profit)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 7. Purchase Report */}
            {activeReport === 'purchases' && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">PO No</th>
                        <th className="py-3 px-4">Supplier</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Total (₹)</th>
                        <th className="py-3 px-4">Paid (₹)</th>
                        <th className="py-3 px-4">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.purchases || [])
                        .filter((r: any) => !q || r.supplier_name.toLowerCase().includes(q) || r.purchase_invoice_no.toLowerCase().includes(q))
                        .map((r: any) => (
                          <tr key={r.purchase_id}>
                            <td className="py-3 px-4 font-mono font-bold">{r.purchase_invoice_no}</td>
                            <td className="py-3 px-4">{r.supplier_name}</td>
                            <td className="py-3 px-4 text-xs">{formatDateTimeIN(r.purchase_date)}</td>
                            <td className="py-3 px-4 font-mono font-bold">{formatINR(r.total_amount)}</td>
                            <td className="py-3 px-4 font-mono">{formatINR(r.amount_paid)}</td>
                            <td className="py-3 px-4">{r.payment_status}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 8. Inventory Report */}
            {activeReport === 'inventory' && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">SKU</th>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Stock</th>
                        <th className="py-3 px-4">Cost Value (₹)</th>
                        <th className="py-3 px-4">Retail Value (₹)</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.inventory || [])
                        .filter((r: any) => !q || r.product_name.toLowerCase().includes(q))
                        .map((r: any) => (
                          <tr key={r.product_id}>
                            <td className="py-3 px-4 font-mono text-xs">{r.sku}</td>
                            <td className="py-3 px-4 font-semibold">{r.product_name}</td>
                            <td className="py-3 px-4 font-mono">{r.quantity} {r.unit}</td>
                            <td className="py-3 px-4 font-mono">{formatINR(r.cost_value)}</td>
                            <td className="py-3 px-4 font-mono font-bold">{formatINR(r.retail_value)}</td>
                            <td className="py-3 px-4">{r.status}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 9. Low Stock Report */}
            {activeReport === 'low_stock' && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">SKU</th>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Current Stock</th>
                        <th className="py-3 px-4">Minimum Stock</th>
                        <th className="py-3 px-4">Deficit</th>
                        <th className="py-3 px-4">Supplier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.low_stock || []).map((r: any) => (
                        <tr key={r.product_id}>
                          <td className="py-3 px-4 font-mono text-xs">{r.sku}</td>
                          <td className="py-3 px-4 font-semibold">{r.product_name}</td>
                          <td className="py-3 px-4 font-mono font-bold text-[#B91C1C]">{r.quantity} {r.unit}</td>
                          <td className="py-3 px-4 font-mono">{r.min_stock} {r.unit}</td>
                          <td className="py-3 px-4 font-mono">{r.reorder_deficit}</td>
                          <td className="py-3 px-4">{r.supplier_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 10. Expiry Report */}
            {activeReport === 'expiry' && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Batch</th>
                        <th className="py-3 px-4">Qty</th>
                        <th className="py-3 px-4">Expiry Date</th>
                        <th className="py-3 px-4">Status Bucket</th>
                        <th className="py-3 px-4">Stock Value (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.expiry || []).map((r: any) => (
                        <tr key={r.product_id}>
                          <td className="py-3 px-4 font-semibold">{r.product_name}</td>
                          <td className="py-3 px-4 font-mono text-xs">{r.batch_number}</td>
                          <td className="py-3 px-4 font-mono">{r.quantity}</td>
                          <td className="py-3 px-4 font-mono text-xs">{formatDateIN(r.expiry_date)}</td>
                          <td className="py-3 px-4 font-semibold">{r.bucket}</td>
                          <td className="py-3 px-4 font-mono font-bold">{formatINR(r.stock_value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 11. Customer Credit (Udhaar) Report */}
            {activeReport === 'customer_credit' && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Mobile</th>
                        <th className="py-3 px-4">Total Purchases (₹)</th>
                        <th className="py-3 px-4">Total Paid (₹)</th>
                        <th className="py-3 px-4">Outstanding Udhaar (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.customer_credits || []).map((r: any) => (
                        <tr key={r.customer_id}>
                          <td className="py-3 px-4 font-semibold">{r.customer_name}</td>
                          <td className="py-3 px-4 font-mono text-xs">{r.mobile}</td>
                          <td className="py-3 px-4 font-mono">{formatINR(r.total_purchases)}</td>
                          <td className="py-3 px-4 font-mono text-[#15803D]">{formatINR(r.total_payments)}</td>
                          <td className="py-3 px-4 font-mono font-bold text-[#B91C1C]">{formatINR(r.outstanding_balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 12. Payment Method Report */}
            {activeReport === 'payment_method' && (
              <div className="ap-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-3 px-4">Payment Method</th>
                        <th className="py-3 px-4">Bills Count</th>
                        <th className="py-3 px-4">Total Billed (₹)</th>
                        <th className="py-3 px-4">Collected (₹)</th>
                        <th className="py-3 px-4">Udhaar Balance Due (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data.payment_methods || []).map((r: any) => (
                        <tr key={r.payment_method}>
                          <td className="py-3 px-4 font-semibold">{r.payment_method}</td>
                          <td className="py-3 px-4 font-mono">{r.bills_count}</td>
                          <td className="py-3 px-4 font-mono font-bold">{formatINR(r.total_billed)}</td>
                          <td className="py-3 px-4 font-mono text-[#15803D]">{formatINR(r.amount_collected)}</td>
                          <td className="py-3 px-4 font-mono text-[#B91C1C]">{formatINR(r.balance_due)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
