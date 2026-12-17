import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Sparkles,
  Search,
  Package,
  ClipboardList,
} from 'lucide-react';
import {
  Product,
  InventoryLog,
  LowStockAlert,
  ExpiryAlert,
  ReorderSuggestion,
  UserRole,
} from '../types';

interface InventoryViewProps {
  products: Product[];
  logs: InventoryLog[];
  lowStockAlerts: LowStockAlert[];
  expiryAlerts: ExpiryAlert[];
  reorderSuggestions: ReorderSuggestion[];
  userRole: UserRole;
  onAdjustStock: (
    productId: number,
    changeQty: number,
    changeType: InventoryLog['change_type'],
    remarks: string
  ) => void;
  onQuickReorder: (suggestion: ReorderSuggestion) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  logs,
  lowStockAlerts,
  expiryAlerts,
  reorderSuggestions,
  userRole: _userRole,
  onAdjustStock,
  onQuickReorder,
}) => {
  const [activeTab, setActiveTab] = useState<
    'all_stock' | 'low_stock' | 'expiring' | 'reorder' | 'audit_logs'
  >('all_stock');
  const [search, setSearch] = useState('');
  const [adjustModalProduct, setAdjustModalProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(10);
  const [adjustType, setAdjustType] = useState<InventoryLog['change_type']>('ADJUSTMENT');
  const [adjustRemarks, setAdjustRemarks] = useState('');

  const filteredProducts = products.filter(
    (p) =>
      p.product_name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const handleExecuteAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalProduct) return;
    onAdjustStock(adjustModalProduct.product_id, adjustQty, adjustType, adjustRemarks);
    setAdjustModalProduct(null);
    setAdjustRemarks('');
  };

  return (
    <div id="inventory-management-view" className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="sg-page-title">Inventory</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Stock balances, low-stock & expiry alerts, reorder triggers, and audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('all_stock')}
            className={`min-h-[44px] px-4 rounded-full text-[14px] font-semibold border transition-colors cursor-pointer ${
              activeTab === 'all_stock'
                ? 'bg-[#232F3E] text-white border-[#232F3E]'
                : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
            }`}
          >
            All stock ({products.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('low_stock')}
            className={`min-h-[44px] px-4 rounded-full text-[14px] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === 'low_stock'
                ? 'bg-[#B12704] text-white border-[#B12704]'
                : 'bg-white text-[#B12704] border-[#D5D9D9] hover:bg-[#FDF2F2]'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Low stock ({lowStockAlerts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('expiring')}
            className={`min-h-[44px] px-4 rounded-full text-[14px] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === 'expiring'
                ? 'bg-[#B12704] text-white border-[#B12704]'
                : 'bg-white text-[#B12704] border-[#D5D9D9] hover:bg-[#FDF2F2]'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Expiring ({expiryAlerts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reorder')}
            className={`min-h-[44px] px-4 rounded-full text-[14px] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === 'reorder'
                ? 'bg-[#232F3E] text-white border-[#232F3E]'
                : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Smart reorder</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('audit_logs')}
            className={`min-h-[44px] px-4 rounded-full text-[14px] font-semibold border transition-colors cursor-pointer ${
              activeTab === 'audit_logs'
                ? 'bg-[#232F3E] text-white border-[#232F3E]'
                : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
            }`}
          >
            Audit logs
          </button>
        </div>
      </div>

      {/* All Stock Tab */}
      {activeTab === 'all_stock' && (
        <div className="space-y-4">
          <div className="sg-card p-4 sm:p-5">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#565959] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search inventory items by name or SKU..."
                aria-label="Search inventory"
                className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] placeholder-[#565959]"
              />
            </div>
          </div>

          <div className="sg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px] text-[#131921] min-w-[780px]">
                <thead className="bg-[#EAEDED]/60 border-b border-[#D5D9D9] text-[12px] font-bold text-[#565959] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-5">SKU</th>
                    <th className="py-3 px-5">Product</th>
                    <th className="py-3 px-5">Batch No</th>
                    <th className="py-3 px-5">Expiry Date</th>
                    <th className="py-3 px-5">Current Stock</th>
                    <th className="py-3 px-5">Min Threshold</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Adjustment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5D9D9]">
                  {filteredProducts.map((p) => {
                    const isOut = p.quantity === 0;
                    const isLow = p.quantity > 0 && p.quantity <= p.min_stock;
                    return (
                      <tr key={p.product_id} className="hover:bg-[#EAEDED]/40 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-[14px] text-[#565959]">#{p.sku}</td>
                        <td className="py-3.5 px-5 font-semibold text-[#131921]">{p.product_name}</td>
                        <td className="py-3.5 px-5 font-mono text-[#565959]">{p.batch_number || 'B-101'}</td>
                        <td className="py-3.5 px-5 text-[#565959]">{p.expiry_date || 'N/A'}</td>
                        <td className="py-3.5 px-5 font-bold font-mono text-[#131921]">
                          {p.quantity} {p.unit}
                        </td>
                        <td className="py-3.5 px-5 text-[#565959] font-mono">{p.min_stock} {p.unit}</td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-bold uppercase ${
                              isOut
                                ? 'bg-[#FDF2F2] text-[#B12704] border border-[#F5C6CB]'
                                : isLow
                                ? 'bg-[#FDF6EC] text-[#8A4B08] border border-[#F3D9B1]'
                                : 'bg-[#E6F4F1] text-[#067D62]'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustModalProduct(p);
                              setAdjustQty(10);
                              setAdjustType('ADJUSTMENT');
                            }}
                            className="sg-btn-secondary px-4 text-[13px] cursor-pointer"
                          >
                            Adjust qty
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 px-5 text-center">
                        <div className="space-y-1.5">
                          <Package className="w-8 h-8 text-[#565959] mx-auto" />
                          <p className="text-[15px] font-semibold text-[#131921]">No matching inventory</p>
                          <p className="text-[14px] text-[#565959]">Try clearing your search query.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Low Stock Alerts Tab */}
      {activeTab === 'low_stock' && (
        <div className="space-y-4">
          <div className="sg-card p-4 border-l-4 border-l-[#FF9900] flex items-center gap-3 text-[14px] text-[#131921]">
            <AlertTriangle className="w-5 h-5 text-[#8A4B08] flex-shrink-0" />
            <span>
              Generated from database view <strong>vw_low_stock_products</strong> (Stock ≤ Min Reorder Level).
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lowStockAlerts.map((alert) => (
              <div key={alert.product_id} className="sg-card p-5 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[16px] font-bold text-[#131921]">{alert.product_name}</h3>
                      <p className="text-[13px] text-[#565959] font-mono mt-0.5">SKU: {alert.sku}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#FDF2F2] text-[#B12704] border border-[#F5C6CB]">
                      Deficit: {alert.reorder_deficit}
                    </span>
                  </div>

                  <div className="p-3 bg-[#EAEDED]/60 rounded-[8px] space-y-1.5 text-[14px]">
                    <div className="flex justify-between">
                      <span className="text-[#565959]">Current in stock:</span>
                      <span className="font-bold text-[#B12704] font-mono">{alert.quantity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#565959]">Minimum required:</span>
                      <span className="font-semibold text-[#131921] font-mono">{alert.min_stock}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#565959]">Supplier:</span>
                      <span className="font-semibold text-[#007185]">{alert.supplier_name}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const prod = products.find((p) => p.product_id === alert.product_id);
                    if (prod) {
                      onQuickReorder({
                        product_id: alert.product_id,
                        product_name: alert.product_name,
                        sku: alert.sku,
                        category_name: alert.category_name,
                        current_stock: alert.quantity,
                        min_stock: alert.min_stock,
                        suggested_order_qty: alert.min_stock * 2,
                        supplier_id: prod.supplier_id,
                        supplier_name: alert.supplier_name,
                        lead_time_days: 3,
                        estimated_cost: alert.min_stock * 2 * prod.purchase_price,
                      });
                    }
                  }}
                  className="w-full sg-btn-primary px-4 text-[14px] cursor-pointer"
                >
                  Quick reorder from supplier
                </button>
              </div>
            ))}

            {lowStockAlerts.length === 0 && (
              <div className="col-span-full sg-card py-12 text-center text-[15px] text-[#565959]">
                All inventory items are above minimum stock levels.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Expiring Alerts Tab */}
      {activeTab === 'expiring' && (
        <div className="space-y-4">
          <div className="sg-card p-4 border-l-4 border-l-[#B12704] flex items-center gap-3 text-[14px] text-[#131921]">
            <Clock className="w-5 h-5 text-[#B12704] flex-shrink-0" />
            <span>
              Generated from database view <strong>vw_expiring_products</strong> (items expiring within 30 days).
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {expiryAlerts.map((item) => (
              <div key={item.product_id} className="sg-card p-5 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[16px] font-bold text-[#131921]">{item.product_name}</h3>
                      <p className="text-[13px] text-[#565959] font-mono mt-0.5">Batch: {item.batch_number}</p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold ${
                        item.days_remaining <= 3
                          ? 'bg-[#B12704] text-white'
                          : 'bg-[#FDF2F2] text-[#B12704] border border-[#F5C6CB]'
                      }`}
                    >
                      {item.days_remaining} days left
                    </span>
                  </div>

                  <div className="p-3 bg-[#EAEDED]/60 rounded-[8px] space-y-1.5 text-[14px]">
                    <div className="flex justify-between">
                      <span className="text-[#565959]">Expiry date:</span>
                      <span className="font-bold text-[#B12704] font-mono">{item.expiry_date}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#565959]">Remaining qty:</span>
                      <span className="font-bold text-[#131921] font-mono">{item.quantity} units</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#565959]">Recommendation:</span>
                      <span className="font-semibold text-[#8A4B08]">20% clearance</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    alert(`Clearance discount campaign activated for ${item.product_name}!`);
                  }}
                  className="w-full sg-btn-secondary px-4 text-[14px] text-[#B12704] border-[#B12704] hover:bg-[#FDF2F2] cursor-pointer"
                >
                  Create clearance flash sale
                </button>
              </div>
            ))}

            {expiryAlerts.length === 0 && (
              <div className="col-span-full sg-card py-12 text-center text-[15px] text-[#565959]">
                No perishable inventory nearing expiration within 30 days.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Smart Reorder Suggestions */}
      {activeTab === 'reorder' && (
        <div className="space-y-4">
          <div className="sg-card p-4 border-l-4 border-l-[#FF9900] flex items-center gap-3 text-[14px] text-[#131921]">
            <Sparkles className="w-5 h-5 text-[#8A4B08] flex-shrink-0" />
            <span>
              Calculated via stored procedure <strong>sp_generate_reorder_suggestions</strong>: (Min Stock × 2) − Current Stock.
            </span>
          </div>

          <div className="sg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px] text-[#131921] min-w-[760px]">
                <thead className="bg-[#EAEDED]/60 border-b border-[#D5D9D9] text-[12px] font-bold text-[#565959] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-5">Product</th>
                    <th className="py-3 px-5">Supplier</th>
                    <th className="py-3 px-5">Current Stock</th>
                    <th className="py-3 px-5">Min Stock</th>
                    <th className="py-3 px-5">Suggested Order</th>
                    <th className="py-3 px-5">Est. Cost</th>
                    <th className="py-3 px-5 text-right">Procure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5D9D9]">
                  {reorderSuggestions.map((sug) => (
                    <tr key={sug.product_id} className="hover:bg-[#EAEDED]/40 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[#131921]">{sug.product_name}</td>
                      <td className="py-3.5 px-5 text-[#007185] font-semibold">{sug.supplier_name}</td>
                      <td className="py-3.5 px-5 text-[#B12704] font-bold font-mono">{sug.current_stock}</td>
                      <td className="py-3.5 px-5 text-[#565959] font-mono">{sug.min_stock}</td>
                      <td className="py-3.5 px-5 font-bold text-[#067D62] font-mono">
                        +{sug.suggested_order_qty} units
                      </td>
                      <td className="py-3.5 px-5 font-bold text-[#131921] font-mono">
                        ${sug.estimated_cost.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onQuickReorder(sug)}
                          className="sg-btn-primary px-4 text-[13px] cursor-pointer"
                        >
                          Auto-order now
                        </button>
                      </td>
                    </tr>
                  ))}

                  {reorderSuggestions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 px-5 text-center text-[15px] text-[#565959]">
                        No reorder suggestions right now.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Audit Logs Tab */}
      {activeTab === 'audit_logs' && (
        <div className="sg-card overflow-hidden">
          <div className="p-4 sm:px-5 border-b border-[#D5D9D9] flex flex-wrap items-center justify-between gap-2">
            <h2 className="sg-section-title flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#565959]" />
              <span>Audit trail & inventory logs</span>
            </h2>
            <span className="text-[13px] text-[#565959]">{logs.length} logged events</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px] text-[#131921] min-w-[740px]">
              <thead className="bg-[#EAEDED]/60 border-b border-[#D5D9D9] text-[12px] font-bold text-[#565959] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-5">Timestamp</th>
                  <th className="py-3 px-5">Product</th>
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-5">Change Qty</th>
                  <th className="py-3 px-5">Remaining Qty</th>
                  <th className="py-3 px-5">Remarks / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5D9D9]">
                {logs.slice(0, 15).map((log) => {
                  const isPositive = log.quantity_changed > 0;
                  return (
                    <tr key={log.log_id} className="hover:bg-[#EAEDED]/40 transition-colors">
                      <td className="py-3.5 px-5 text-[#565959] font-mono text-[13px]">
                        {log.logged_at ? log.logged_at.slice(0, 19) : ''}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-[#131921]">
                        {log.product_name}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-bold uppercase ${
                            log.change_type === 'PURCHASE'
                              ? 'bg-[#E6F4F1] text-[#067D62]'
                              : log.change_type === 'SALE'
                              ? 'bg-[#EAEDED] text-[#131921]'
                              : 'bg-[#FDF6EC] text-[#8A4B08]'
                          }`}
                        >
                          {log.change_type}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-5 font-bold font-mono ${
                          isPositive ? 'text-[#067D62]' : 'text-[#B12704]'
                        }`}
                      >
                        {isPositive ? `+${log.quantity_changed}` : log.quantity_changed}
                      </td>
                      <td className="py-3.5 px-5 font-bold font-mono text-[#131921]">
                        {log.balance_quantity}
                      </td>
                      <td className="py-3.5 px-5 text-[#565959]">
                        {log.notes || log.reference_id}
                      </td>
                    </tr>
                  );
                })}

                {logs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 px-5 text-center text-[15px] text-[#565959]">
                      No inventory logs recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustModalProduct && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="sg-section-title">
              Adjust stock: {adjustModalProduct.product_name}
            </h3>
            <p className="text-[14px] text-[#565959]">
              Current inventory balance: <strong className="text-[#131921]">{adjustModalProduct.quantity} units</strong>
            </p>

            <form onSubmit={handleExecuteAdjustment} className="space-y-4">
              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Adjustment Type
                </label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value as any)}
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                >
                  <option value="ADJUSTMENT">Manual Stock Correction (±)</option>
                  <option value="DAMAGED">Damaged / Expired Write-off (-)</option>
                  <option value="RETURN_INWARD">Customer Return Inward (+)</option>
                  <option value="PURCHASE_INWARD">Restock (+)</option>
                </select>
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Quantity (Positive or Negative)
                </label>
                <input
                  type="number"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(parseInt(e.target.value) || 0)}
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] font-mono text-[#131921]"
                />
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Audit Reason / Remarks *
                </label>
                <input
                  type="text"
                  required
                  value={adjustRemarks}
                  onChange={(e) => setAdjustRemarks(e.target.value)}
                  placeholder="e.g. Physical count reconciliation"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
              </div>

              <div className="pt-3 border-t border-[#D5D9D9] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdjustModalProduct(null)}
                  className="sg-btn-secondary px-5 text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sg-btn-primary px-6 text-[14px] cursor-pointer"
                >
                  Apply change
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
