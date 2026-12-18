import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  QrCode,
  Download,
  Upload,
  X,
  Package,
  ArrowUpDown,
} from 'lucide-react';
import { Category, Product, Supplier, UserRole } from '../types';
import { formatDateIN, formatINR, toCsvCell } from '../utils/format';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface ProductsViewProps {
  products: Product[];
  categories: Category[];
  suppliers: Supplier[];
  userRole: UserRole;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const INDIAN_UNITS = [
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'L', label: 'Litre (L)' },
  { value: 'ml', label: 'Millilitre (ml)' },
  { value: 'pcs', label: 'Piece (pcs)' },
  { value: 'packet', label: 'Packet' },
  { value: 'box', label: 'Box' },
  { value: 'dozen', label: 'Dozen' },
  { value: 'bottle', label: 'Bottle' },
];

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  categories,
  suppliers,
  userRole,
  onRefresh,
  notify,
}) => {
  const isAdmin = userRole === 'Admin';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'stock_asc' | 'stock_desc'>('newest');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  useEscapeKey(isModalOpen, () => setIsModalOpen(false));
  useEscapeKey(Boolean(barcodeProduct), () => setBarcodeProduct(null));
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    sku: '',
    barcode: '',
    product_name: '',
    brand: '',
    image_url: '',
    category_id: categories[0]?.category_id || 1,
    supplier_id: suppliers[0]?.supplier_id || 1,
    unit: 'pcs',
    purchase_price: 0,
    selling_price: 0,
    mrp: 0,
    gst_rate: 5,
    quantity: 0,
    min_stock: 10,
    manufacturing_date: '',
    expiry_date: '',
    batch_number: '',
    status: 'In Stock' as Product['status'],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchSearch =
        !q ||
        p.product_name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q));
      const matchCat = categoryFilter === 'All' || String(p.category_id) === categoryFilter;
      return matchSearch && matchCat;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.selling_price - b.selling_price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.selling_price - a.selling_price);
    if (sortBy === 'stock_asc') return [...list].sort((a, b) => a.quantity - b.quantity);
    if (sortBy === 'stock_desc') return [...list].sort((a, b) => b.quantity - a.quantity);
    return list;
  }, [products, search, categoryFilter, sortBy]);

  const openAdd = () => {
    const firstCat = categories[0];
    setEditing(null);
    setForm({
      sku: `AP-${String(products.length + 101).padStart(3, '0')}`,
      barcode: `8901058${Math.floor(100000 + Math.random() * 899999)}`,
      product_name: '',
      brand: '',
      image_url: '',
      category_id: firstCat?.category_id || 1,
      supplier_id: suppliers[0]?.supplier_id || 1,
      unit: 'packet',
      purchase_price: 0,
      selling_price: 0,
      mrp: 0,
      gst_rate: firstCat?.default_gst_rate ?? 5,
      quantity: 0,
      min_stock: 10,
      manufacturing_date: '',
      expiry_date: '',
      batch_number: `B-${Date.now().toString().slice(-4)}`,
      status: 'In Stock',
    });
    setIsModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      sku: p.sku,
      barcode: p.barcode || '',
      product_name: p.product_name,
      brand: p.brand || '',
      image_url: p.image_url || '',
      category_id: p.category_id,
      supplier_id: p.supplier_id,
      unit: p.unit,
      purchase_price: p.purchase_price,
      selling_price: p.selling_price,
      mrp: p.mrp,
      gst_rate: p.gst_rate,
      quantity: p.quantity,
      min_stock: p.min_stock,
      manufacturing_date: p.manufacturing_date || '',
      expiry_date: p.expiry_date || '',
      batch_number: p.batch_number || '',
      status: p.status,
    });
    setIsModalOpen(true);
  };

  const handleCategoryChange = (catId: number) => {
    const cat = categories.find((c) => c.category_id === catId);
    setForm((prev) => ({
      ...prev,
      category_id: catId,
      gst_rate: !editing && cat ? cat.default_gst_rate : prev.gst_rate,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suppliers.length === 0) {
      notify('error', 'Please add at least one supplier before creating a product.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.updateProduct(editing.product_id, form);
        notify('success', `Updated "${form.product_name}".`);
      } else {
        await api.createProduct(form);
        notify('success', `Added "${form.product_name}" to store catalog.`);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!confirm(`Delete "${p.product_name}" (${p.sku})?`)) return;
    try {
      await api.deleteProduct(p.product_id);
      await onRefresh();
      notify('info', `Deleted "${p.product_name}".`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'SKU',
      'Barcode',
      'Product Name',
      'Brand',
      'Category',
      'Supplier',
      'Unit',
      'Purchase Price (INR)',
      'Selling Price (INR)',
      'MRP (INR)',
      'GST %',
      'Quantity',
      'Min Stock',
      'Expiry Date',
      'Status',
    ];
    const rows = filtered.map((p) => [
      p.sku,
      p.barcode || '',
      p.product_name,
      p.brand || '',
      p.category_name || '',
      p.supplier_name || '',
      p.unit,
      p.purchase_price,
      p.selling_price,
      p.mrp,
      p.gst_rate,
      p.quantity,
      p.min_stock,
      p.expiry_date || '',
      p.status,
    ]);
    const csv = [
      headers.map((h) => toCsvCell(h)).join(','),
      ...rows.map((r) => r.map((cell) => toCsvCell(cell)).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Aditya_Provisions_Products_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        notify('error', 'CSV file must contain a header row and at least one product row.');
        return;
      }
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const parsed = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const row: Record<string, any> = {};
        headers.forEach((h, idx) => {
          row[h] = cols[idx] ?? '';
        });
        return {
          sku: row.sku || row['sku code'],
          barcode: row.barcode || '',
          product_name: row.product_name || row['product name'] || row.name,
          brand: row.brand || '',
          category_name: row.category || row.category_name || '',
          supplier_name: row.supplier || row.supplier_name || '',
          unit: row.unit || 'pcs',
          purchase_price: Number(row.purchase_price || row['purchase price (inr)'] || 0),
          selling_price: Number(row.selling_price || row['selling price (inr)'] || 0),
          mrp: Number(row.mrp || row['mrp (inr)'] || 0),
          gst_rate: Number(row.gst_rate || row['gst %'] || 0),
          quantity: Number(row.quantity || 0),
          min_stock: Number(row.min_stock || row['min stock'] || 10),
          expiry_date: row.expiry_date || row['expiry date'] || '',
        };
      });

      const res = await api.importProducts(parsed);
      await onRefresh();
      notify(
        res.imported > 0 ? 'success' : 'error',
        `Imported ${res.imported} products. Skipped ${res.skipped}.`
      );
    } catch (err: any) {
      notify('error', err.message || 'Failed to parse CSV.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div id="products-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Product Catalog
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Aditya Provisions inventory items, MRP, GST slabs, barcodes, and CSV import/export
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="ap-btn-secondary px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          {isAdmin && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportCSV}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ap-btn-secondary px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Import CSV</span>
              </button>

              <button
                id="btn-add-product"
                type="button"
                onClick={openAdd}
                className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="ap-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, brand, SKU, or barcode..."
            className="w-full min-h-[42px] pl-10 pr-3.5 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.category_id} value={String(c.category_id)}>
                {c.category_name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 relative">
          <ArrowUpDown className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            aria-label="Sort products"
            className="w-full min-h-[42px] pl-9 pr-3 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="newest">Sort: Latest Added</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="stock_asc">Stock: Low to High</option>
            <option value="stock_desc">Stock: High to Low</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="ap-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[960px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">SKU / Barcode</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Cost</th>
                <th className="py-3 px-4">Selling / MRP</th>
                <th className="py-3 px-4">GST</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Expiry</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const isOut = p.quantity <= 0;
                const isLow = !isOut && p.quantity <= p.min_stock;
                return (
                  <tr key={p.product_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.product_name}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center flex-shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-[#0F172A]">{p.product_name}</p>
                          <p className="text-xs text-slate-500">
                            {p.brand ? `${p.brand} • ` : ''}{p.supplier_name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      <p className="font-bold text-slate-800">{p.sku}</p>
                      <p className="text-slate-500">{p.barcode || '—'}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{p.category_name}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{formatINR(p.purchase_price)}</td>
                    <td className="py-3 px-4 font-mono">
                      <p className="font-bold text-[#0F172A]">{formatINR(p.selling_price)}</p>
                      <p className="text-xs text-slate-400">MRP {formatINR(p.mrp)}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{p.gst_rate}%</td>
                    <td className="py-3 px-4 font-mono font-bold">
                      <span className={isOut ? 'text-[#B91C1C]' : isLow ? 'text-amber-700' : 'text-[#0F172A]'}>
                        {p.quantity} {p.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {p.expiry_date ? (
                        <span className={p.is_expired ? 'text-[#B91C1C] font-bold' : 'text-slate-600'}>
                          {formatDateIN(p.expiry_date)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          p.is_expired
                            ? 'bg-red-100 text-[#B91C1C]'
                            : isOut
                            ? 'bg-red-100 text-[#B91C1C]'
                            : isLow
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-[#15803D]'
                        }`}
                      >
                        {p.is_expired ? 'Expired' : p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setBarcodeProduct(p)}
                        className="p-2 text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 rounded-lg cursor-pointer"
                        title="Barcode Label"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="p-2 text-slate-500 hover:text-[#15803D] hover:bg-emerald-50 rounded-lg cursor-pointer"
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="p-2 text-slate-500 hover:text-[#B91C1C] hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    No products found. {isAdmin ? 'Click "Add Product" to create one.' : ''}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Product' : 'Add New Product'}
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.product_name}
                    onChange={(e) => setForm({ ...form, product_name: e.target.value })}
                    placeholder="e.g. India Gate Basmati Rice (5 kg)"
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Barcode</label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="e.g. Tata Sampann, Amul"
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit *</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {INDIAN_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => handleCategoryChange(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.category_name} (Default GST {c.default_gst_rate}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Supplier *</label>
                  <select
                    value={form.supplier_id}
                    onChange={(e) => setForm({ ...form, supplier_id: Number(e.target.value) })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {suppliers.map((s) => (
                      <option key={s.supplier_id} value={s.supplier_id}>
                        {s.supplier_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Purchase Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.purchase_price}
                    onChange={(e) => setForm({ ...form, purchase_price: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.selling_price}
                    onChange={(e) => setForm({ ...form, selling_price: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">GST Rate (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.gst_rate}
                    onChange={(e) => setForm({ ...form, gst_rate: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Available Quantity *</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Minimum Stock Level *</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={form.min_stock}
                    onChange={(e) => setForm({ ...form, min_stock: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Batch Number</label>
                  <input
                    type="text"
                    value={form.batch_number}
                    onChange={(e) => setForm({ ...form, batch_number: e.target.value })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Product Image URL (Optional)</label>
                  <input
                    type="url"
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Manufacturing Date (Optional)</label>
                  <input
                    type="date"
                    value={form.manufacturing_date}
                    onChange={(e) => setForm({ ...form, manufacturing_date: e.target.value })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={form.expiry_date}
                    onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
                <button type="button" onClick={() => setIsModalOpen(false)} className="ap-btn-secondary px-4 text-xs cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="ap-btn-primary px-5 text-xs cursor-pointer">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barcode Modal */}
      {barcodeProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product Barcode"
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-sm w-full text-center space-y-4">
            <h3 className="text-lg font-bold text-[#0F172A]">ADITYA PROVISIONS</h3>
            <p className="text-sm font-semibold text-slate-700">{barcodeProduct.product_name}</p>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
              <p className="font-mono text-2xl font-bold tracking-widest">||| | |||| | |||</p>
              <p className="font-mono text-xs font-bold text-slate-700">
                {barcodeProduct.barcode || barcodeProduct.sku}
              </p>
              <p className="font-mono text-base font-bold text-[#15803D]">
                {formatINR(barcodeProduct.selling_price)} / {barcodeProduct.unit}
              </p>
            </div>
            <button type="button" onClick={() => setBarcodeProduct(null)} className="w-full ap-btn-primary text-xs cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
