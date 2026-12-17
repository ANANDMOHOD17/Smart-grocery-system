import React, { useState } from 'react';
import { ShieldCheck, UserCheck, Store, Check, X } from 'lucide-react';
import { UserRole } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onLogin: (role: UserRole) => void;
  onClose?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onLogin, onClose }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('Admin');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#131921]/70 flex items-center justify-center p-4 z-50">
      <div className="sg-card p-6 max-w-md w-full shadow-2xl space-y-5 relative">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#565959] hover:text-[#131921] hover:bg-[#EAEDED] rounded-full cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="text-center space-y-1.5 pt-1">
          <div className="w-11 h-11 rounded-[8px] bg-[#131921] text-[#FF9900] flex items-center justify-center mx-auto">
            <Store className="w-6 h-6" />
          </div>
          <h3 className="sg-section-title mt-2">Smart Grocery Login</h3>
          <p className="text-[14px] text-[#565959]">
            Select an account persona to switch role permissions.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setSelectedRole('Admin')}
            className={`w-full text-left p-4 rounded-[8px] border transition-colors cursor-pointer flex items-center justify-between min-h-[64px] ${
              selectedRole === 'Admin'
                ? 'border-[#131921] bg-[#EAEDED]/60 ring-1 ring-[#FF9900]'
                : 'border-[#D5D9D9] bg-white hover:bg-[#EAEDED]/40'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#131921] text-[#FF9900] flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-[#131921]">Administrator (Alex Morgan)</p>
                <p className="text-[13px] text-[#565959]">Full CRUD, Inventory, Settings & SQL</p>
              </div>
            </div>
            {selectedRole === 'Admin' && <Check className="w-5 h-5 text-[#131921] flex-shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole('Staff')}
            className={`w-full text-left p-4 rounded-[8px] border transition-colors cursor-pointer flex items-center justify-between min-h-[64px] ${
              selectedRole === 'Staff'
                ? 'border-[#131921] bg-[#EAEDED]/60 ring-1 ring-[#FF9900]'
                : 'border-[#D5D9D9] bg-white hover:bg-[#EAEDED]/40'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#E6F4F1] text-[#067D62] flex items-center justify-center flex-shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-[#131921]">Staff Cashier (Sarah Jenkins)</p>
                <p className="text-[13px] text-[#565959]">Billing & POS, Stock Lookup</p>
              </div>
            </div>
            {selectedRole === 'Staff' && <Check className="w-5 h-5 text-[#067D62] flex-shrink-0" />}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onLogin(selectedRole)}
          className="w-full sg-btn-primary px-6 text-[15px] cursor-pointer"
        >
          Continue as {selectedRole}
        </button>
      </div>
    </div>
  );
};
