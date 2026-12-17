import React, { useState } from 'react';
import {
  Store,
  RotateCcw,
  Save,
  CheckCircle2,
  Database,
  Sliders,
} from 'lucide-react';
import { User } from '../types';

interface SettingsViewProps {
  currentUser: User;
  onResetDatabase: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser: _currentUser,
  onResetDatabase,
}) => {
  const [storeName, setStoreName] = useState('SmartStore Grocery & Supermarket');
  const [storeAddress, setStoreAddress] = useState('1400 Market Street, Suite 200, San Francisco, CA');
  const [storePhone, setStorePhone] = useState('+1 (555) 019-2834');
  const [taxRate, setTaxRate] = useState(5.0);
  const [expiryWarningDays, setExpiryWarningDays] = useState(30);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div id="settings-view" className="space-y-6">
      <div>
        <h1 className="sg-page-title">Settings</h1>
        <p className="text-[15px] text-[#565959] mt-1">
          Store metadata, tax rules, alert thresholds, and database maintenance.
        </p>
      </div>

      {savedSuccess && (
        <div
          role="status"
          className="sg-card p-4 bg-[#E6F4F1] border-[#067D62] text-[#067D62] text-[15px] font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>System configuration updated successfully.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Store Profile */}
        <section className="sg-card p-5 sm:p-6 space-y-4">
          <h2 className="sg-section-title flex items-center gap-2">
            <Store className="w-5 h-5 text-[#FF9900]" />
            <span>Store profile & receipt header</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[14px]">
            <div>
              <label className="block font-bold text-[#131921] mb-1">Store Name</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#131921] mb-1">Store Phone Number</label>
              <input
                type="text"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-[#131921] mb-1">Store Address</label>
              <input
                type="text"
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] text-[15px] text-[#131921]"
              />
            </div>
          </div>
        </section>

        {/* Financial & Alerts Rules */}
        <section className="sg-card p-5 sm:p-6 space-y-4">
          <h2 className="sg-section-title flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#FF9900]" />
            <span>Operational rules & triggers</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[14px]">
            <div>
              <label className="block font-bold text-[#131921] mb-1">Sales Tax Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={taxRate}
                onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] font-mono text-[15px] text-[#131921]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#131921] mb-1">
                Expiry Alert Threshold (Days in Advance)
              </label>
              <input
                type="number"
                value={expiryWarningDays}
                onChange={(e) => setExpiryWarningDays(parseInt(e.target.value) || 30)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#D5D9D9] rounded-[8px] font-mono text-[15px] text-[#131921]"
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          className="sg-btn-primary px-6 text-[15px] inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save settings</span>
        </button>
      </form>

      {/* Database Maintenance / Reset Section */}
      <section className="sg-card p-5 sm:p-6 border-l-4 border-l-[#B12704] space-y-3">
        <h2 className="sg-section-title flex items-center gap-2">
          <Database className="w-5 h-5 text-[#B12704]" />
          <span>Database maintenance & seeding</span>
        </h2>
        <p className="text-[15px] text-[#565959]">
          Reset all in-memory and local relational tables to the initial 3NF sample dataset with clean transaction logs.
        </p>

        <button
          type="button"
          onClick={() => {
            if (confirm('Reset entire grocery database to initial sample records?')) {
              onResetDatabase();
            }
          }}
          className="sg-btn-secondary px-5 text-[14px] text-[#B12704] border-[#B12704] hover:bg-[#FDF2F2] inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset sample database</span>
        </button>
      </section>
    </div>
  );
};
