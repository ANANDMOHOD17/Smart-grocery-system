import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  SlidersHorizontal,
  Edit2,
  Trash2,
  Package,
  QrCode,
  AlertTriangle,
  X,
} from 'lucide-react';
import { Product, Category, Supplier, UserRole } from '../types';

interface ProductsViewProps {
  products: Product[];
  categories: Category[];
  suppliers: Supplier[];
  userRole: UserRole;
  onAddProduct: (prod: Omit<Product, 'product_id'>) => void;
  onUpdateProduct: (id: number, prod: Partial<Product>) => void;
  onDeleteProduct: (id: number) => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  categories,
  suppliers,
  userRole,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<{
    sku: string;
    product_name: string;
    category_id: number;
    supplier_id: number;
    barcode: string;
    unit: string;
    purchase_price: number;
    selling_price: number;
    quantity: number;
    min_stock: number;
    manufacturing_date: string;
    expiry_date: string;
    batch_number: string;
  }>({
    sku: '',
    product_name: '',
    category_id: categories[0]?.category_id || 1,
    supplier_id: suppliers[0]?.supplier_id || 1,
    barcode: '',
    unit: 'pcs',
    purchase_price: 1.0,
    selling_price: 1.99,
    quantity: 50,
    min_stock: 15,
    manufacturing_date: '2026-08-10',
    expiry_date: '2026-09-10',
    batch_number: 'B-101',
  });

  const [formError, setFormError] = useState('');
  const [barcodeModalProduct, setBarcodeModalProduct] = useState<Product | null>(null);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.product_name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase()) ||
        (p.barcode && p.barcode.includes(search));

      const matchCat =
        selectedCategory === 'All' ||
        p.category_id.toString() === selectedCategory ||
        p.category_name === selectedCategory;

      const matchSup =
        selectedSupplier === 'All' ||
        p.supplier_id.toString() === selectedSupplier ||
        p.supplier_name === selectedSupplier;

      const matchStatus = statusFilter === 'All' || p.status === statusFilter;

      return matchSearch && matchCat && matchSup && matchStatus;
    });
  }, [products, search, selectedCategory, selectedSupplier, statusFilter]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    const nextSkuNum = String(products.length + 1).padStart(3, '0');
    setFormData({
      sku: `PRD-${nextSkuNum}`,
      product_name: '',
      category_id: categories[0]?.category_id || 1,
      supplier_id: suppliers[0]?.supplier_id || 1,
      barcode: `890100${Math.floor(1000 + Math.random() * 9000)}`,
      unit: 'pcs',
      purchase_price: 1.5,
      selling_price: 2.99,
      quantity: 50,
      min_stock: 15,
      manufacturing_date: '2026-08-10',
      expiry_date: '2026-09-10',
      batch_number: `B-${Math.floor(100 + Math.random() * 900)}`,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      sku: product.sku,
      product_name: product.product_name,
      category_id: product.category_id,
      supplier_id: product.supplier_id,
      barcode: product.barcode || '',
      unit: product.unit || 'pcs',
      purchase_price: product.purchase_price,
      selling_price: product.selling_price,
      quantity: product.quantity,
      min_stock: product.min_stock,
      manufacturing_date: product.manufacturing_date || '2026-08-10',
      expiry_date: product.expiry_date || '2026-09-10',
      batch_number: product.batch_number || 'B-101',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.product_name.trim()) {
      setFormError('Product Name is required.');
      return;
    }
    if (!formData.sku.trim()) {
      setFormError('SKU is required.');
      return;
    }
    if (formData.selling_price < formData.purchase_price) {
      setFormError('Selling price must be greater than or equal to purchase cost.');
      return;
    }

    if (editingProduct) {
      onUpdateProduct(editingProduct.product_id, {
        ...formData,
        category_name: categories.find((c) => c.category_id === Number(formData.category_id))?.category_name,
        supplier_name: suppliers.find((s) => s.supplier_id === Number(formData.supplier_id))?.supplier_name,
      });
    } else {
      onAddProduct({
        ...formData,
        category_id: Number(formData.category_id),
        supplier_id: Number(formData.supplier_id),
        status: formData.quantity === 0 ? 'Out of Stock' : formData.quantity <= formData.min_stock ? 'Low Stock' : 'In Stock',
      });
    }

    setIsModalOpen(false);
  };

  return (
    <div id="products-management-view" className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="sg-page-title">Products</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Manage store catalog, pricing, stock thresholds, and supplier links.
          </p>
        </div>

        {userRole === 'Admin' && (
          <button
            id="btn-add-new-product"
            type="button"
            onClick={handleOpenAddModal}
            className="sg-btn-primary px-5 py-2 text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add new product</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="sg-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#565959] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="input-search-products"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search products by title, SKU, or barcode..."
              aria-label="Search products"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] placeholder-[#565959]"
            />
          </div>

          {/* Category Dropdown */}
          <div className="w-full md:w-48">
            <select
              id="select-filter-category"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by Category"
              className="w-full min-h-[44px] py-2 px-3 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] text-[#131921] font-semibold cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id.toString()}>
                  {c.category_name}
                </option>
              ))}
            </select>
          </div>

          {/* Supplier Dropdown */}
          <div className="w-full md:w-48">
            <select
              id="select-filter-supplier"
              value={selectedSupplier}
              onChange={(e) => {
                setSelectedSupplier(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by Supplier"
              className="w-full min-h-[44px] py-2 px-3 bg-white border border-[#D5D9D9] rounded-[8px] text-[14px] text-[#131921] font-semibold cursor-pointer"
            >
              <option value="All">All Suppliers</option>
              {suppliers.map((s) => (
                <option key={s.supplier_id} value={s.supplier_id.toString()}>
                  {s.supplier_name}
                </option>
              ))}
            </select>
          </div>

          {/* More Filters Toggle */}
          <button
            id="btn-more-filters"
            type="button"
            onClick={() => setShowMoreFilters(!showMoreFilters)}
            className={`min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-full text-[14px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              showMoreFilters || statusFilter !== 'All'
                ? 'bg-[#232F3E] text-white border-[#232F3E]'
                : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>More filters</span>
          </button>
        </div>

        {/* Expanded Filters */}
        {showMoreFilters && (
          <div className="pt-3 border-t border-[#D5D9D9] flex flex-wrap items-center gap-2">
            <span className="text-[14px] font-semibold text-[#565959] mr-1">Status:</span>
            {['All', 'In Stock', 'Low Stock', 'Out of Stock'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setCurrentPage(1);
                }}
                className={`min-h-[44px] px-4 rounded-full text-[14px] font-semibold border transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#232F3E] text-white border-[#232F3E]'
                    : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Table Card */}
      <div id="products-table-card" className="sg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px] text-[#131921] min-w-[880px]">
            <thead className="bg-[#EAEDED]/60 border-b border-[#D5D9D9] text-[12px] font-bold text-[#565959] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5">SKU</th>
                <th className="py-3 px-5">Product Name</th>
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Supplier</th>
                <th className="py-3 px-5">Cost</th>
                <th className="py-3 px-5">Price</th>
                <th className="py-3 px-5">Stock</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5D9D9]">
              {paginatedProducts.map((product) => {
                const isOutOfStock = product.quantity === 0;
                const isLowStock = product.quantity > 0 && product.quantity <= product.min_stock;

                return (
                  <tr
                    key={product.product_id}
                    id={`product-row-${product.product_id}`}
                    className="hover:bg-[#EAEDED]/40 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-[14px] text-[#565959]">
                      #{product.sku}
                    </td>

                    <td className="py-3.5 px-5 font-semibold text-[#131921]">
                      <span>{product.product_name}</span>
                      {product.batch_number && (
                        <span className="ml-2 text-[12px] text-[#565959] font-mono font-normal">
                          [{product.batch_number}]
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-5 text-[#131921]">{product.category_name}</td>
                    <td className="py-3.5 px-5 text-[#565959]">{product.supplier_name}</td>

                    <td className="py-3.5 px-5 text-[#565959] font-mono">
                      ${product.purchase_price.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-5 text-[#131921] font-bold font-mono">
                      ${product.selling_price.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-5">
                      <span
                        className={`font-semibold font-mono ${
                          isOutOfStock
                            ? 'text-[#B12704] font-bold'
                            : isLowStock
                            ? 'text-[#8A4B08] font-bold'
                            : 'text-[#131921]'
                        }`}
                      >
                        {product.quantity} {product.unit}
                      </span>
                    </td>

                    <td className="py-3.5 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-bold uppercase ${
                          isOutOfStock
                            ? 'bg-[#FDF2F2] text-[#B12704] border border-[#F5C6CB]'
                            : isLowStock
                            ? 'bg-[#FDF6EC] text-[#8A4B08] border border-[#F3D9B1]'
                            : 'bg-[#E6F4F1] text-[#067D62]'
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setBarcodeModalProduct(product)}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#007185] hover:bg-[#EAEDED] rounded-full transition-colors cursor-pointer"
                          title="View Barcode / SKU Label"
                          aria-label={`View barcode for ${product.product_name}`}
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        {userRole === 'Admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(product)}
                              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#131921] hover:bg-[#EAEDED] rounded-full transition-colors cursor-pointer"
                              title="Edit Product"
                              aria-label={`Edit ${product.product_name}`}
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete "${product.product_name}"?`)) {
                                  onDeleteProduct(product.product_id);
                                }
                              }}
                              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#B12704] hover:bg-[#FDF2F2] rounded-full transition-colors cursor-pointer"
                              title="Delete Product"
                              aria-label={`Delete ${product.product_name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {paginatedProducts.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 px-5 text-center">
                    <div className="space-y-1.5">
                      <Package className="w-8 h-8 text-[#565959] mx-auto" />
                      <p className="text-[15px] font-semibold text-[#131921]">
                        No products found
                      </p>
                      <p className="text-[14px] text-[#565959]">
                        No products matched your search or filter criteria.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-[#D5D9D9] flex flex-col sm:flex-row items-center justify-between gap-3 text-[14px] text-[#565959]">
          <div>
            Showing{' '}
            <strong className="text-[#131921]">
              {filteredProducts.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}
            </strong>{' '}
            to{' '}
            <strong className="text-[#131921]">
              {Math.min(currentPage * itemsPerPage, filteredProducts.length)}
            </strong>{' '}
            of <strong className="text-[#131921]">{filteredProducts.length}</strong> products
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="sg-btn-secondary px-4 text-[14px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`min-w-[44px] min-h-[44px] rounded-full text-[14px] font-semibold flex items-center justify-center transition-colors cursor-pointer border ${
                  currentPage === pageNum
                    ? 'bg-[#232F3E] text-white border-[#232F3E]'
                    : 'bg-white text-[#131921] border-[#D5D9D9] hover:bg-[#EAEDED]'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="sg-btn-secondary px-4 text-[14px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-[#D5D9D9] flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="sg-section-title">
                {editingProduct ? 'Edit product' : 'Add new product'}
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

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-[8px] bg-[#FDF2F2] border border-[#B12704] text-[#B12704] text-[14px] flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#131921] mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                    placeholder="e.g. Organic Avocados (Pack of 4)"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">SKU Code * (Unique)</label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="PROD-001"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] uppercase font-mono text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Barcode / EAN-13</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    placeholder="8901001001"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] font-mono text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Category *</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) =>
                      setFormData({ ...formData, category_id: Number(e.target.value) })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.category_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Supplier *</label>
                  <select
                    value={formData.supplier_id}
                    onChange={(e) =>
                      setFormData({ ...formData, supplier_id: Number(e.target.value) })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] cursor-pointer"
                  >
                    {suppliers.map((s) => (
                      <option key={s.supplier_id} value={s.supplier_id}>
                        {s.supplier_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Unit of Measurement</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] cursor-pointer"
                  >
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="pack">Pack / Box</option>
                    <option value="bottle">Bottle</option>
                    <option value="litre">Litre</option>
                    <option value="loaf">Loaf</option>
                    <option value="carton">Carton</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Batch Number</label>
                  <input
                    type="text"
                    value={formData.batch_number}
                    onChange={(e) => setFormData({ ...formData, batch_number: e.target.value })}
                    placeholder="B-101"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] uppercase text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Purchase Cost ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.purchase_price}
                    onChange={(e) =>
                      setFormData({ ...formData, purchase_price: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] font-mono text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Selling Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.selling_price}
                    onChange={(e) =>
                      setFormData({ ...formData, selling_price: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] font-mono text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.quantity}
                    onChange={(e) =>
                      setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] font-mono text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Min Stock Threshold *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.min_stock}
                    onChange={(e) =>
                      setFormData({ ...formData, min_stock: parseInt(e.target.value) || 0 })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] font-mono text-[#131921]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Manufacturing Date</label>
                  <input
                    type="date"
                    value={formData.manufacturing_date}
                    onChange={(e) =>
                      setFormData({ ...formData, manufacturing_date: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#131921] mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] cursor-pointer"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#D5D9D9] flex items-center justify-end gap-3">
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
                  {editingProduct ? 'Save changes' : 'Create product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barcode Preview Modal */}
      {barcodeModalProduct && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <h3 className="sg-section-title">Product barcode</h3>
            <p className="text-[15px] text-[#565959]">{barcodeModalProduct.product_name}</p>

            <div className="p-4 bg-[#EAEDED]/50 rounded-[8px] border border-[#D5D9D9] flex flex-col items-center justify-center space-y-1.5">
              <div className="font-mono text-2xl tracking-widest text-[#131921] font-bold">
                ||| | |||| | |||
              </div>
              <div className="font-mono text-[14px] font-bold text-[#131921]">
                {barcodeModalProduct.barcode || barcodeModalProduct.sku}
              </div>
              <div className="text-[15px] font-bold text-[#007185] font-mono">
                ${barcodeModalProduct.selling_price.toFixed(2)} / {barcodeModalProduct.unit}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setBarcodeModalProduct(null)}
              className="w-full sg-btn-primary px-5 text-[15px] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
