import React, { useState } from 'react';
import {
  Users,
  Plus,
  Edit2,
  Award,
  Search,
  X,
} from 'lucide-react';
import { Customer, UserRole } from '../types';

interface CustomersViewProps {
  customers: Customer[];
  userRole: UserRole;
  onAddCustomer: (cust: Omit<Customer, 'customer_id'>) => void;
  onUpdateCustomer: (id: number, cust: Partial<Customer>) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  userRole: _userRole,
  onAddCustomer,
  onUpdateCustomer,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({
    customer_name: '',
    phone: '',
    email: '',
    loyalty_points: 0,
    total_spent: 0,
  });

  const filtered = customers.filter(
    (c) =>
      c.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setFormData({
      customer_name: '',
      phone: '',
      email: '',
      loyalty_points: 0,
      total_spent: 0,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cust: Customer) => {
    setEditingCustomer(cust);
    setFormData({
      customer_name: cust.customer_name,
      phone: cust.phone,
      email: cust.email,
      loyalty_points: cust.loyalty_points,
      total_spent: cust.total_spent,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCustomer) {
      onUpdateCustomer(editingCustomer.customer_id, formData);
    } else {
      onAddCustomer(formData);
    }
    setIsModalOpen(false);
  };

  return (
    <div id="customers-view" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="sg-page-title">Customers</h1>
          <p className="text-[15px] text-[#565959] mt-1">
            Store memberships, loyalty points ledger, and purchase totals.
          </p>
        </div>

        <button
          id="btn-add-customer"
          type="button"
          onClick={handleOpenAdd}
          className="sg-btn-primary px-5 text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add customer</span>
        </button>
      </div>

      <div className="sg-card p-4 sm:p-5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#565959] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, phone, or email..."
            aria-label="Search customers"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921] placeholder-[#565959]"
          />
        </div>
      </div>

      <div className="sg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px] text-[#131921] min-w-[720px]">
            <thead className="bg-[#EAEDED]/60 text-[#565959] font-bold border-b border-[#D5D9D9] text-[12px] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5">Customer Name</th>
                <th className="py-3 px-5">Phone</th>
                <th className="py-3 px-5">Email</th>
                <th className="py-3 px-5">Loyalty Points</th>
                <th className="py-3 px-5">Orders</th>
                <th className="py-3 px-5">Total Spent</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5D9D9]">
              {filtered.map((c) => (
                <tr key={c.customer_id} className="hover:bg-[#EAEDED]/40 transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-[#131921]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#232F3E] text-white flex items-center justify-center text-[13px] font-bold flex-shrink-0">
                        {c.customer_name[0]}
                      </div>
                      <span>{c.customer_name}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-5 text-[#131921]">{c.phone}</td>
                  <td className="py-3.5 px-5 text-[#565959]">{c.email || 'N/A'}</td>
                  <td className="py-3.5 px-5">
                    <span className="inline-flex items-center gap-1 font-bold text-[#8A4B08] bg-[#FDF6EC] px-2.5 py-0.5 rounded-full text-[13px] border border-[#F3D9B1]">
                      <Award className="w-3.5 h-3.5" />
                      {c.loyalty_points} pts
                    </span>
                  </td>
                  <td className="py-3.5 px-5 font-semibold text-[#131921]">{c.order_count || 0}</td>
                  <td className="py-3.5 px-5 text-[#131921] font-bold font-mono">
                    ${c.total_spent.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(c)}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#007185] hover:bg-[#EAEDED] rounded-full cursor-pointer"
                      title="Edit Customer"
                      aria-label={`Edit ${c.customer_name}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 px-5 text-center">
                    <div className="space-y-1.5">
                      <Users className="w-8 h-8 text-[#565959] mx-auto" />
                      <p className="text-[15px] font-semibold text-[#131921]">
                        No customers found
                      </p>
                      <p className="text-[14px] text-[#565959]">
                        No customer records matched your search.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#131921]/60 flex items-center justify-center p-4 z-50">
          <div className="sg-card p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#D5D9D9]">
              <h3 className="sg-section-title">
                {editingCustomer ? 'Edit customer' : 'New customer'}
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
              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  placeholder="e.g. Sarah Jenkins"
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
                  placeholder="+1 (555) 234-9988"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="sarah.j@example.com"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#131921] mb-1">
                  Loyalty Points
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.loyalty_points}
                  onChange={(e) =>
                    setFormData({ ...formData, loyalty_points: parseInt(e.target.value) || 0 })
                  }
                  className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
                />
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
                  Save profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
