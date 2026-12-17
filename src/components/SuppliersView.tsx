import React, { useState } from 'react';
import {
  Truck,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Clock,
  X,
  Search,
} from 'lucide-react';
import { Supplier, UserRole } from '../types';

interface SuppliersViewProps {
  suppliers: Supplier[];
  userRole: UserRole;
  onAddSupplier: (sup: Omit<Supplier, 'supplier_id'>) => void;
  onUpdateSupplier: (id: number, sup: Partial<Supplier>) => void;
  onDeleteSupplier: (id: number) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  userRole,
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [formData, setFormData] = useState({
    supplier_name: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    lead_time_days: 3,
    status: 'Active' as 'Active' | 'Inactive',
  });
  const [errorMsg, setErrorMsg] = useState('');

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.supplier_name.toLowerCase().includes(search.toLowerCase()) ||
      s.contact_person.toLowerCase().includes(search.toLowerCase()) ||
      s.city.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormData({
      supplier_name: '',
      contact_person: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      lead_time_days: 3,
      status: 'Active',
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sup: Supplier) => {
    setEditingSupplier(sup);
    setFormData({
      supplier_name: sup.supplier_name,
      contact_person: sup.contact_person,
      email: sup.email,
      phone: sup.phone,
      address: sup.address,
      city: sup.city,
      lead_time_days: sup.lead_time_days,
      status: sup.status,
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplier_name.trim() || !formData.phone.trim()) {
      setErrorMsg('Supplier name and phone are mandatory.');
      return;
    }
    try {
      if (editingSupplier) {
        onUpdateSupplier(editingSupplier.supplier_id, formData);
      } else {
        onAddSupplier(formData);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div id="suppliers-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="sg-page-title">Suppliers</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Wholesale vendor contacts, lead times, and procurement channels.
          </p>
        </div>

        {userRole === 'Admin' && (
          <button
            id="btn-add-supplier"
            type="button"
            onClick={handleOpenAdd}
            className="sg-btn-primary px-5 text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add supplier</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="sg-card p-4 sm:p-5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#565959] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers by name, contact, or city..."
            aria-label="Search suppliers"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] placeholder-[#565959]"
          />
        </div>
      </div>

      {/* Supplier Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuppliers.map((sup) => (
          <div
            key={sup.supplier_id}
            className="sg-card p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[17px] font-bold text-[#131921]">{sup.supplier_name}</h3>
                  <p className="text-[14px] text-[#565959] mt-0.5">
                    Contact: <strong className="text-[#131921]">{sup.contact_person}</strong>
                  </p>
                </div>
                <span
                  className={`text-[12px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                    sup.status === 'Active'
                      ? 'bg-[#E6F4F1] text-[#067D62]'
                      : 'bg-[#EAEDED] text-[#565959]'
                  }`}
                >
                  {sup.status}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-[14px] text-[#131921]">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#565959] flex-shrink-0" />
                  <span>{sup.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#565959] flex-shrink-0" />
                  <span className="truncate">{sup.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#565959] flex-shrink-0" />
                  <span>{sup.address}, {sup.city}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D5D9D9] flex items-center justify-between text-[14px]">
              <div className="flex items-center gap-1.5 text-[#565959]">
                <Clock className="w-4 h-4 text-[#007185]" />
                <span>Lead time: <strong className="text-[#131921]">{sup.lead_time_days} days</strong></span>
              </div>

              {userRole === 'Admin' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(sup)}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#131921] hover:bg-[#EAEDED] rounded-full cursor-pointer"
                    title="Edit Supplier"
                    aria-label={`Edit ${sup.supplier_name}`}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete supplier "${sup.supplier_name}"?`)) {
                        try {
                          onDeleteSupplier(sup.supplier_id);
                        } catch (err: any) {
                          alert(err.message);
                        }
                      }
                    }}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#B12704] hover:bg-[#FDF2F2] rounded-full cursor-pointer"
                    title="Delete Supplier"
                    aria-label={`Delete ${sup.supplier_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {filteredSuppliers.length === 0 && (
          <div className="col-span-full sg-card py-12 text-center space-y-1.5">
            <Truck className="w-8 h-8 text-[#565959] mx-auto" />
            <p className="text-[15px] font-semibold text-[#131921]">No suppliers found</p>
            <p className="text-[14px] text-[#565959]">No suppliers matched your search.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
              <h3 className="sg-section-title">
                {editingSupplier ? 'Edit supplier' : 'Register supplier'}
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
                  Company / Supplier Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.supplier_name}
                  onChange={(e) => setFormData({ ...formData, supplier_name: e.target.value })}
                  placeholder="e.g. Farm Fresh Co."
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={formData.contact_person}
                    onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    placeholder="David Miller"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1 (555) 234-5678"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="orders@supplier.com"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="1400 Valley Orchard Way"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Salinas"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">
                    Lead Time (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.lead_time_days}
                    onChange={(e) =>
                      setFormData({ ...formData, lead_time_days: parseInt(e.target.value) || 1 })
                    }
                    className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-bold text-[#131921] mb-1">Status</label>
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
                  Save supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
