import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import { StockBatch, UserRole } from '../types';
import { formatDateIN, formatINR } from '../utils/format';
import { api } from '../services/api';

interface ExpiryViewProps {
  userRole: UserRole;
  onRefreshGlobal: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const ExpiryView: React.FC<ExpiryViewProps> = ({ userRole, onRefreshGlobal, notify }) => {
  const isAdmin = userRole === 'Admin';
  const [batches, setBatches] = useState<StockBatch[]>([]);
  const [bucket, setBucket] = useState<'all' | 'expired' | 'd7' | 'd15' | 'd30' | 'safe'>('all');

  const loadBatches = async () => {
    try {
      const res = await api.getInventoryOverview();
      setBatches(res.batches.filter((b) => b.expiry_date));
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  useEffect(() => {
    loadBatches();
  }, []);

  const counts = {
    expired: batches.filter((b) => (b.days_remaining ?? 999) < 0).length,
    d7: batches.filter((b) => (b.days_remaining ?? 999) >= 0 && (b.days_remaining ?? 999) <= 7).length,
    d15: batches.filter((b) => (b.days_remaining ?? 999) > 7 && (b.days_remaining ?? 999) <= 15).length,
    d30: batches.filter((b) => (b.days_remaining ?? 999) > 15 && (b.days_remaining ?? 999) <= 30).length,
    safe: batches.filter((b) => (b.days_remaining ?? 999) > 30).length,
  };

  const filtered = batches.filter((b) => {
    const d = b.days_remaining ?? 999;
    if (bucket === 'expired') return d < 0;
    if (bucket === 'd7') return d >= 0 && d <= 7;
    if (bucket === 'd15') return d >= 0 && d <= 15;
    if (bucket === 'd30') return d >= 0 && d <= 30;
    if (bucket === 'safe') return d > 30;
    return true;
  });

  const handleWriteOffExpired = async (b: StockBatch) => {
    if (!confirm(`Write off expired batch ${b.batch_number} (${b.quantity_remaining} ${b.unit}) of "${b.product_name}"?`)) {
      return;
    }
    try {
      await api.adjustStock({
        product_id: b.product_id,
        batch_id: b.batch_id,
        movement_type: 'STOCK_EXPIRED',
        quantity_changed: b.quantity_remaining,
        notes: `Expired batch ${b.batch_number} removed from shelf`,
      });
      await loadBatches();
      await onRefreshGlobal();
      notify('info', `Expired batch ${b.batch_number} written off.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="expiry-view" className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
          Expiry Tracking &amp; Shelf Life
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Batch-level expiry monitoring. Expired items are automatically blocked from normal billing.
        </p>
      </div>

      {/* Bucket Filter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { id: 'all' as const, label: 'All Tracked', count: batches.length, color: 'border-slate-300 bg-white' },
          { id: 'expired' as const, label: 'Already Expired', count: counts.expired, color: 'border-red-300 bg-red-50 text-[#B91C1C]' },
          { id: 'd7' as const, label: 'Within 7 Days', count: counts.d7, color: 'border-red-200 bg-red-50/70 text-[#B91C1C]' },
          { id: 'd15' as const, label: 'Within 15 Days', count: counts.d15, color: 'border-amber-300 bg-amber-50 text-amber-800' },
          { id: 'd30' as const, label: 'Within 30 Days', count: counts.d30, color: 'border-amber-200 bg-amber-50/60 text-amber-800' },
          { id: 'safe' as const, label: 'Safe Shelf Life', count: counts.safe, color: 'border-emerald-300 bg-emerald-50 text-[#15803D]' },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setBucket(card.id)}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${card.color} ${
              bucket === card.id ? 'ring-2 ring-[#0F172A]' : ''
            }`}
          >
            <p className="text-xs font-bold uppercase">{card.label}</p>
            <p className="text-2xl font-bold font-mono mt-1">{card.count}</p>
          </button>
        ))}
      </div>

      {/* Batches Table */}
      <div className="ap-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[780px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Batch Number</th>
                <th className="py-3 px-4">Quantity</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Days Remaining</th>
                <th className="py-3 px-4">Stock Value</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => {
                const days = b.days_remaining ?? 999;
                const isRed = days <= 7;
                const isOrange = days > 7 && days <= 30;
                return (
                  <tr key={b.batch_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-[#0F172A]">
                      {b.product_name}
                      <span className="block text-xs text-slate-500 font-normal">{b.category_name}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{b.batch_number}</td>
                    <td className="py-3 px-4 font-mono font-bold">
                      {b.quantity_remaining} {b.unit}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{formatDateIN(b.expiry_date)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          isRed
                            ? 'bg-red-100 text-[#B91C1C]'
                            : isOrange
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-[#15803D]'
                        }`}
                      >
                        {isRed ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : isOrange ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {days < 0
                          ? `Expired (${Math.abs(days)}d ago)`
                          : days === 0
                          ? 'Expires Today'
                          : `${days} days`}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">{formatINR(b.stock_value)}</td>
                    <td className="py-3 px-4 text-right">
                      {days < 0 && isAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleWriteOffExpired(b)}
                          className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Write Off</span>
                        </button>
                      ) : days < 0 ? (
                        <span className="text-xs font-semibold text-[#B91C1C]">Admin write-off required</span>
                      ) : (
                        <span className="text-xs text-slate-400">Monitored</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No batches found in this expiry range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
