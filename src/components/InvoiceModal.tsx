import React, { useState } from 'react';
import { Printer, Download, X, FileText, Receipt } from 'lucide-react';
import { Sale, StoreSettings } from '../types';
import { formatDateTimeIN, formatINR } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';

interface InvoiceModalProps {
  sale: Sale | null;
  settings: StoreSettings | null;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ sale, settings, onClose }) => {
  const [layout, setLayout] = useState<'a4' | 'thermal'>('a4');
  useEscapeKey(Boolean(sale), onClose);

  if (!sale) return null;

  const storeName = settings?.store_name || 'ADITYA PROVISIONS';
  const footerMsg = settings?.invoice_footer || 'Thank you for shopping at Aditya Provisions! Visit again.';
  const halfTax = Number((sale.tax_amount / 2).toFixed(2));

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${sale.invoice_no}`}
      className="fixed inset-0 bg-slate-950/70 flex items-center justify-center p-3 sm:p-6 z-50"
    >
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
        {/* Toolbar (hidden when printing) */}
        <div className="no-print px-5 py-3.5 bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">Invoice #{sale.invoice_no}</span>
            <div className="ml-2 inline-flex bg-slate-800 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setLayout('a4')}
                className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  layout === 'a4' ? 'bg-[#15803D] text-white' : 'text-slate-300'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>A4 Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => setLayout('thermal')}
                className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  layout === 'thermal' ? 'bg-[#15803D] text-white' : 'text-slate-300'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Thermal (80mm)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              title="Use Save as PDF in the print dialog"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 flex justify-center">
          {layout === 'a4' ? (
            <div
              id="printable-document"
              className="bg-white w-full max-w-[760px] p-6 sm:p-8 border border-slate-200 rounded-lg shadow-xs text-[#0F172A] space-y-6"
            >
              {/* Store Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#0F172A]">
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">{storeName}</h2>
                  <p className="text-xs font-semibold text-[#15803D] uppercase tracking-wider">
                    Grocery &amp; Provision Store • Tax Invoice
                  </p>
                  {settings?.address && <p className="text-xs text-slate-600">{settings.address}</p>}
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-600">
                    {settings?.phone && <span>Phone: {settings.phone}</span>}
                    {settings?.email && <span>Email: {settings.email}</span>}
                    {settings?.gstin && <span className="font-mono font-semibold">GSTIN: {settings.gstin}</span>}
                  </div>
                </div>

                <div className="sm:text-right text-xs space-y-1">
                  <p className="text-base font-bold font-mono text-[#0F172A]">#{sale.invoice_no}</p>
                  <p className="text-slate-600">Date: {formatDateTimeIN(sale.sale_date)}</p>
                  <p className="text-slate-600">Cashier: {sale.user_name || 'Store Staff'}</p>
                  <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-[#15803D] font-bold">
                    {sale.payment_method} • {sale.payment_status}
                  </span>
                </div>
              </div>

              {/* Customer */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                <div>
                  <span className="text-slate-500 uppercase font-bold">Billed To: </span>
                  <span className="font-bold text-[#0F172A]">{sale.customer_name}</span>
                  {sale.customer_mobile && (
                    <span className="ml-2 text-slate-600 font-mono">({sale.customer_mobile})</span>
                  )}
                </div>
                {sale.payment?.payment_reference && (
                  <div className="font-mono text-slate-600">
                    Ref: {sale.payment.payment_reference}
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-300 text-slate-600 uppercase">
                      <th className="py-2 pr-2">#</th>
                      <th className="py-2 px-2">Item</th>
                      <th className="py-2 px-2 text-right">Qty</th>
                      <th className="py-2 px-2 text-right">Rate</th>
                      <th className="py-2 px-2 text-right">Disc</th>
                      <th className="py-2 px-2 text-right">GST</th>
                      <th className="py-2 pl-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sale.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 pr-2 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-2 font-semibold text-[#0F172A]">
                          {item.product_name}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          {item.quantity} {item.unit || ''}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">{formatINR(item.unit_price)}</td>
                        <td className="py-2.5 px-2 text-right font-mono text-slate-600">
                          {item.discount_amount > 0 ? `-${formatINR(item.discount_amount)}` : '₹0.00'}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-slate-600">
                          {item.gst_rate}% ({formatINR(item.tax_amount)})
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono font-bold text-[#0F172A]">
                          {formatINR(item.total_price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals & Tax Summary */}
              <div className="flex flex-col sm:flex-row justify-between gap-6 pt-4 border-t border-slate-300">
                <div className="text-xs text-slate-600 space-y-1 max-w-xs">
                  <p className="font-bold text-[#0F172A] uppercase">GST Breakdown</p>
                  <p>CGST: {formatINR(halfTax)}</p>
                  <p>SGST: {formatINR(Number((sale.tax_amount - halfTax).toFixed(2)))}</p>
                  <p className="font-semibold text-[#0F172A]">Total Tax: {formatINR(sale.tax_amount)}</p>
                </div>

                <div className="w-full sm:w-72 space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatINR(sale.subtotal)}</span>
                  </div>
                  {sale.discount_amount > 0 && (
                    <div className="flex justify-between text-[#15803D] font-semibold">
                      <span>Discount</span>
                      <span className="font-mono">-{formatINR(sale.discount_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Total GST</span>
                    <span className="font-mono">{formatINR(sale.tax_amount)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-[#0F172A] pt-2 border-t-2 border-[#0F172A]">
                    <span>Grand Total</span>
                    <span className="font-mono">{formatINR(sale.total_amount)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600 pt-1">
                    <span>Amount Paid ({sale.payment_method})</span>
                    <span className="font-mono font-semibold">{formatINR(sale.amount_paid)}</span>
                  </div>
                  {sale.balance_due > 0 && (
                    <div className="flex justify-between text-xs text-[#B91C1C] font-bold">
                      <span>Balance Due (Udhaar)</span>
                      <span className="font-mono">{formatINR(sale.balance_due)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-dashed border-slate-300 text-center text-xs text-slate-600">
                <p className="font-semibold text-[#0F172A]">{footerMsg}</p>
                <p className="mt-0.5 text-[11px]">Subject to local jurisdiction • Computer-generated invoice</p>
              </div>
            </div>
          ) : (
            /* 80mm Thermal Receipt Layout */
            <div
              id="printable-document"
              className="bg-white w-[320px] p-5 border border-dashed border-slate-400 font-mono text-xs text-[#0F172A] space-y-3"
            >
              <div className="text-center border-b border-dashed border-slate-400 pb-2.5 space-y-0.5">
                <p className="text-sm font-bold">{storeName}</p>
                {settings?.address && <p className="text-[10px]">{settings.address}</p>}
                {settings?.phone && <p className="text-[10px]">Ph: {settings.phone}</p>}
                {settings?.gstin && <p className="text-[10px]">GSTIN: {settings.gstin}</p>}
                <p className="text-[11px] pt-1 font-bold">BILL #{sale.invoice_no}</p>
                <p className="text-[10px]">{formatDateTimeIN(sale.sale_date)}</p>
                <p className="text-[10px]">Cust: {sale.customer_name}</p>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-400 pb-2.5">
                {sale.items.map((item, idx) => (
                  <div key={idx}>
                    <p className="font-bold truncate">{item.product_name}</p>
                    <div className="flex justify-between text-[11px]">
                      <span>
                        {item.quantity} × {formatINR(item.unit_price)} (GST {item.gst_rate}%)
                      </span>
                      <span className="font-bold">{formatINR(item.total_price)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatINR(sale.subtotal)}</span>
                </div>
                {sale.discount_amount > 0 && (
                  <div className="flex justify-between">
                    <span>Discount:</span>
                    <span>-{formatINR(sale.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST (CGST+SGST):</span>
                  <span>{formatINR(sale.tax_amount)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-dashed border-slate-400">
                  <span>TOTAL:</span>
                  <span>{formatINR(sale.total_amount)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>Paid ({sale.payment_method}):</span>
                  <span>{formatINR(sale.amount_paid)}</span>
                </div>
                {sale.balance_due > 0 && (
                  <div className="flex justify-between font-bold">
                    <span>Udhaar Due:</span>
                    <span>{formatINR(sale.balance_due)}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-dashed border-slate-400 text-center text-[10px]">
                <p className="font-bold">{footerMsg}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
