import React, { useEffect, useState } from 'react';
import {
  Warehouse,
  AlertTriangle,
  Clock,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { InventoryMovement, Product, StockBatch, UserRole } from '../types';
import { formatDateIN, formatDateTimeIN, formatINR, formatNumberIN } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface InventoryViewProps {
  userRole: UserRole;
  onRefreshGlobal: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ userRole, onRefreshGlobal, notify }) => {
  const isAdmin = userRole === 'Admin';
  const [tab, setTab] = useState<'stock' | 'low_stock' | 'movements' | 'batches'>('stock');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    total_skus: 0,
    total_units: 0,
    total_cost_value: 0,
    total_retail_value: 0,
    available_products: 0,
    low_stock_products: 0,
    out_of_stock_products: 0,
    expiring_products: 0,
    expired_products: 0,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [batches, setBatches] = useState<StockBatch[]>([]);

  // Adjust Stock Modal
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [movementType, setMovementType] = useState<InventoryMovement['movement_type']>('STOCK_ADJUSTED');
  const [qtyDelta, setQtyDelta] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getInventoryOverview();
      setSummary(res.summary);
      setProducts(res.products);
      setMovements(res.movements);
      setBatches(res.batches);
    } catch (err: any) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEscapeKey(Boolean(adjustProduct), () => setAdjustProduct(null));

  const filteredProducts = products.filter((p) => {
    const q = search.trim().toLowerCase();
    const matches =
      !q ||
      p.product_name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q);
    if (tab === 'low_stock') {
      return matches && p.quantity <= p.min_stock && p.status !== 'Discontinued';
    }
    return matches;
  });

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProduct) return;
    try {
      await api.adjustStock({
        product_id: adjustProduct.product_id,
        movement_type: movementType,
        quantity_changed: qtyDelta,
        notes,
      });
      setAdjustProduct(null);
      setQtyDelta(0);
      setNotes('');
      await loadData();
      await onRefreshGlobal();
      notify('success', `Stock updated for "${adjustProduct.product_name}".`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="inventory-view" className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Inventory &amp; Stock Control
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time stock valuation, batch tracking, and full stock movement audit trail
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-lg border border-slate-200 self-start">
          {[
            { id: 'stock' as const, label: `All Stock (${products.length})` },
            { id: 'low_stock' as const, label: `Low / Out (${summary.low_stock_products + summary.out_of_stock_products})` },
            { id: 'movements' as const, label: `Movements (${movements.length})` },
            { id: 'batches' as const, label: `Batches (${batches.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                tab === t.id ? 'bg-[#0F172A] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Valuation Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="ap-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Total SKUs / Units</p>
          <p className="text-lg font-bold text-[#0F172A] mt-1 font-mono">
            {summary.total_skus} / {formatNumberIN(summary.total_units)}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Inventory Value (Cost)</p>
          <p className="text-lg font-bold text-[#15803D] mt-1 font-mono">
            {formatINR(summary.total_cost_value, true)}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Retail Value</p>
          <p className="text-lg font-bold text-[#0F172A] mt-1 font-mono">
            {formatINR(summary.total_retail_value, true)}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Available</p>
          <p className="text-lg font-bold text-[#15803D] mt-1 font-mono">{summary.available_products}</p>
        </div>
        <div className="ap-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Low / Out Stock</p>
          <p className="text-lg font-bold text-[#B91C1C] mt-1 font-mono">
            {summary.low_stock_products} / {summary.out_of_stock_products}
          </p>
        </div>
        <div className="ap-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Expiring / Expired</p>
          <p className="text-lg font-bold text-amber-700 mt-1 font-mono">
            {summary.expiring_products} / {summary.expired_products}
          </p>
        </div>
      </div>

      {(tab === 'stock' || tab === 'low_stock') && (
        <div className="space-y-4">
          <div className="ap-card p-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="w-full min-h-[42px] pl-10 pr-3 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="ap-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[820px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                  <tr>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Batch</th>
                    <th className="py-3 px-4">Expiry</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Min</th>
                    <th className="py-3 px-4">Valuation (Cost)</th>
                    <th className="py-3 px-4">Status</th>
                    {isAdmin && <th className="py-3 px-4 text-right">Adjust</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => {
                    const isOut = p.quantity <= 0;
                    const isLow = !isOut && p.quantity <= p.min_stock;
                    return (
                      <tr key={p.product_id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">{p.sku}</td>
                        <td className="py-3 px-4 font-semibold text-[#0F172A]">{p.product_name}</td>
                        <td className="py-3 px-4 font-mono text-xs">{p.batch_number || '—'}</td>
                        <td className="py-3 px-4 text-xs">{p.expiry_date ? formatDateIN(p.expiry_date) : '—'}</td>
                        <td className="py-3 px-4 font-mono font-bold">
                          {p.quantity} {p.unit}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">
                          {p.min_stock} {p.unit}
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold">{formatINR(p.stock_value)}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              p.is_expired
                                ? 'bg-red-100 text-[#B91C1C]'
                                : isOut
                                ? 'bg-red-100 text-[#B91C1C]'
                                : isLow
                                ? 'bg-amber-100 text-amber-800'
                                : p.is_expiring_soon
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-[#15803D]'
                            }`}
                          >
                            {p.is_expired
                              ? 'Expired'
                              : isOut
                              ? 'Out of Stock'
                              : isLow
                              ? 'Low Stock'
                              : p.is_expiring_soon
                              ? 'Expiring Soon'
                              : 'In Stock'}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustProduct(p);
                                setMovementType('STOCK_ADJUSTED');
                                setQtyDelta(0);
                                setNotes('');
                              }}
                              className="ap-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              <span>Adjust</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}

                  {!loading && filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-500">
                        No inventory items match this view.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'movements' && (
        <div className="ap-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[780px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Movement Type</th>
                  <th className="py-3 px-4">Qty Change</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((m) => (
                  <tr key={m.movement_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-xs text-slate-500">{formatDateTimeIN(m.created_at)}</td>
                    <td className="py-3 px-4 font-semibold">{m.product_name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-bold">
                        {m.movement_type}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 font-mono font-bold ${
                        m.quantity_changed >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {m.quantity_changed >= 0 ? `+${m.quantity_changed}` : m.quantity_changed}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">{m.balance_quantity}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{m.reference_id}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{m.notes}</td>
                  </tr>
                ))}
                {movements.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No stock movements recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'batches' && (
        <div className="ap-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[760px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Batch No</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Remaining Qty</th>
                  <th className="py-3 px-4">Unit Cost</th>
                  <th className="py-3 px-4">Stock Value</th>
                  <th className="py-3 px-4">Expiry Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b.batch_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold">{b.batch_number}</td>
                    <td className="py-3 px-4 font-semibold">{b.product_name}</td>
                    <td className="py-3 px-4 font-mono font-bold">
                      {b.quantity_remaining} {b.unit}
                    </td>
                    <td className="py-3 px-4 font-mono">{formatINR(b.purchase_price)}</td>
                    <td className="py-3 px-4 font-mono font-bold">{formatINR(b.stock_value)}</td>
                    <td className="py-3 px-4 text-xs">
                      {b.expiry_date ? formatDateIN(b.expiry_date) : 'No Expiry'}
                    </td>
                  </tr>
                ))}
                {batches.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No active stock batches found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adjust Stock"
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Adjust Stock</h3>
                <p className="text-xs text-slate-500">
                  {adjustProduct.product_name} (Current: {adjustProduct.quantity} {adjustProduct.unit})
                </p>
              </div>
              <button type="button" onClick={() => setAdjustProduct(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Movement Type *</label>
                <select
                  value={movementType}
                  onChange={(e) => setMovementType(e.target.value as any)}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="STOCK_ADDED">Stock Added (+)</option>
                  <option value="STOCK_ADJUSTED">Stock Adjusted (±)</option>
                  <option value="STOCK_DAMAGED">Stock Damaged (-)</option>
                  <option value="STOCK_EXPIRED">Stock Expired (-)</option>
                  <option value="STOCK_RETURNED">Stock Returned (+)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quantity ({movementType === 'STOCK_ADJUSTED' ? 'Use - for reduction' : 'Positive number'}) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={qtyDelta || ''}
                  onChange={(e) => setQtyDelta(parseFloat(e.target.value) || 0)}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason / Notes *</label>
                <input
                  type="text"
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Physical count correction or damaged packet"
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAdjustProduct(null)} className="ap-btn-secondary px-4 text-xs cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
