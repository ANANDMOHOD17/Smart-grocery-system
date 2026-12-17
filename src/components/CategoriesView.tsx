import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  Package,
  X,
  Apple,
  Milk,
  Croissant,
  Beef,
  Coffee,
  Cookie,
  Snowflake,
} from 'lucide-react';
import { Category, UserRole } from '../types';

interface CategoriesViewProps {
  categories: Category[];
  userRole: UserRole;
  onAddCategory: (cat: Omit<Category, 'category_id'>) => void;
  onUpdateCategory: (id: number, cat: Partial<Category>) => void;
  onDeleteCategory: (id: number) => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  categories,
  userRole,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    category_name: '',
    description: '',
    icon_name: 'Layers',
    color_code: '#3B82F6',
    status: 'Active' as 'Active' | 'Inactive',
  });
  const [errorMsg, setErrorMsg] = useState('');

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setFormData({
      category_name: '',
      description: '',
      icon_name: 'Layers',
      color_code: '#3B82F6',
      status: 'Active',
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat);
    setFormData({
      category_name: cat.category_name,
      description: cat.description || '',
      icon_name: cat.icon_name || 'Layers',
      color_code: cat.color_code || '#3B82F6',
      status: cat.status,
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.category_name.trim()) {
      setErrorMsg('Category name is required.');
      return;
    }

    try {
      if (editingCategory) {
        onUpdateCategory(editingCategory.category_id, formData);
      } else {
        onAddCategory(formData);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save category');
    }
  };

  const renderIcon = (name: string, color: string) => {
    const iconProps = { className: 'w-5 h-5', style: { color } };
    switch (name) {
      case 'Apple':
        return <Apple {...iconProps} />;
      case 'Milk':
        return <Milk {...iconProps} />;
      case 'Croissant':
        return <Croissant {...iconProps} />;
      case 'Beef':
        return <Beef {...iconProps} />;
      case 'Coffee':
        return <Coffee {...iconProps} />;
      case 'Cookie':
        return <Cookie {...iconProps} />;
      case 'Snowflake':
        return <Snowflake {...iconProps} />;
      default:
        return <Layers {...iconProps} />;
    }
  };

  return (
    <div id="categories-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="sg-page-title">Categories</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Organize grocery aisles, departments, and catalog classifications.
          </p>
        </div>

        {userRole === 'Admin' && (
          <button
            id="btn-add-category"
            type="button"
            onClick={handleOpenAdd}
            className="sg-btn-primary px-5 text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add category</span>
          </button>
        )}
      </div>

      {/* Grid of Categories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.category_id}
            className="sg-card p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div
                  className="w-10 h-10 rounded-[8px] flex items-center justify-center border border-[#D5D9D9] bg-[#EAEDED]/60"
                >
                  {renderIcon(cat.icon_name, cat.color_code)}
                </div>
                <span
                  className={`text-[12px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                    cat.status === 'Active'
                      ? 'bg-[#E6F4F1] text-[#067D62]'
                      : 'bg-[#EAEDED] text-[#565959]'
                  }`}
                >
                  {cat.status}
                </span>
              </div>

              <h3 className="text-[17px] font-bold text-[#131921] mt-3">{cat.category_name}</h3>
              <p className="text-[14px] text-[#565959] mt-1 line-clamp-2">{cat.description}</p>
            </div>

            <div className="pt-3 border-t border-[#D5D9D9] flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#565959] flex items-center gap-1.5">
                <Package className="w-4 h-4" />
                {cat.product_count || 0} products
              </span>

              {userRole === 'Admin' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(cat)}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#131921] hover:bg-[#EAEDED] rounded-full cursor-pointer"
                    title="Edit Category"
                    aria-label={`Edit ${cat.category_name}`}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete category "${cat.category_name}"?`)) {
                        try {
                          onDeleteCategory(cat.category_id);
                        } catch (err: any) {
                          alert(err.message);
                        }
                      }
                    }}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#B12704] hover:bg-[#FDF2F2] rounded-full cursor-pointer"
                    title="Delete Category"
                    aria-label={`Delete ${cat.category_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {categories.length === 0 && (
          <div className="col-span-full sg-card py-12 text-center space-y-1.5">
            <Layers className="w-8 h-8 text-[#565959] mx-auto" />
            <p className="text-[15px] font-semibold text-[#131921]">No categories yet</p>
            <p className="text-[14px] text-[#565959]">Add a category to organize store products.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
              <h3 className="sg-section-title">
                {editingCategory ? 'Edit category' : 'Create category'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#131921] hover:bg-[#EAEDED] rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {errorMsg && (
                <p className="text-[14px] text-[#B12704] bg-[#FDF2F2] p-3 rounded-[8px] border border-[#B12704] font-semibold">
                  {errorMsg}
                </p>
              )}

              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.category_name}
                  onChange={(e) => setFormData({ ...formData, category_name: e.target.value })}
                  placeholder="e.g. Organic Produce"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of items..."
                  rows={2}
                  className="w-full px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">
                    Theme Color
                  </label>
                  <input
                    type="color"
                    value={formData.color_code}
                    onChange={(e) => setFormData({ ...formData, color_code: e.target.value })}
                    className="w-full min-h-[44px] p-1 border border-[#D5D9D9] rounded-[8px] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] cursor-pointer"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-[#D5D9D9] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="sg-btn-secondary px-5 text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sg-btn-primary px-6 text-[14px] cursor-pointer"
                >
                  Save category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
