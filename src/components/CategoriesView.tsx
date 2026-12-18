import React, { useState } from 'react';
import { Layers, Plus, Edit2, Trash2, Package, X } from 'lucide-react';
import { Category, UserRole } from '../types';
import { useEscapeKey } from '../utils/useEscapeKey';
import { api } from '../services/api';

interface CategoriesViewProps {
  categories: Category[];
  userRole: UserRole;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  categories,
  userRole,
  onRefresh,
  notify,
}) => {
  const isAdmin = userRole === 'Admin';
  const [isModalOpen, setIsModalOpen] = useState(false);
  useEscapeKey(isModalOpen, () => setIsModalOpen(false));
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({
    category_name: '',
    description: '',
    default_gst_rate: 5,
    color_code: '#15803D',
    status: 'Active' as 'Active' | 'Inactive',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({ category_name: '', description: '', default_gst_rate: 5, color_code: '#15803D', status: 'Active' });
    setIsModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({
      category_name: cat.category_name,
      description: cat.description || '',
      default_gst_rate: cat.default_gst_rate ?? 5,
      color_code: cat.color_code || '#15803D',
      status: cat.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.updateCategory(editing.category_id, form);
        notify('success', `Category "${form.category_name}" updated.`);
      } else {
        await api.createCategory(form);
        notify('success', `Category "${form.category_name}" created.`);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!confirm(`Delete category "${cat.category_name}"?`)) return;
    try {
      await api.deleteCategory(cat.category_id);
      await onRefresh();
      notify('info', `Category "${cat.category_name}" deleted.`);
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div id="categories-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Grocery Categories &amp; GST Slabs
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Configure provision store departments and category-wise default GST rates
          </p>
        </div>

        {isAdmin && (
          <button type="button" onClick={openAdd} className="ap-btn-primary px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer self-start">
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <div key={cat.category_id} className="ap-card p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center border"
                  style={{ backgroundColor: `${cat.color_code}15`, borderColor: `${cat.color_code}40` }}
                >
                  <Layers className="w-5 h-5" style={{ color: cat.color_code }} />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 font-mono">
                  GST {cat.default_gst_rate}%
                </span>
              </div>
              <h3 className="text-base font-bold text-[#0F172A] mt-3">{cat.category_name}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                {cat.product_count || 0} items
              </span>

              {isAdmin && (
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => openEdit(cat)} className="p-2 text-slate-500 hover:text-[#15803D] rounded-lg cursor-pointer">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(cat)} className="p-2 text-slate-500 hover:text-[#B91C1C] rounded-lg cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Category' : 'New Category'}
          className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50"
        >
          <div className="ap-card p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {editing ? 'Edit Category' : 'New Category'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={form.category_name}
                  onChange={(e) => setForm({ ...form, category_name: e.target.value })}
                  className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Default GST Rate (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.default_gst_rate}
                    onChange={(e) => setForm({ ...form, default_gst_rate: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="ap-btn-secondary px-4 text-xs cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="ap-btn-primary px-5 text-xs cursor-pointer">
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
