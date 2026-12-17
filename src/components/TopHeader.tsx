import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  ShieldCheck,
  UserCheck,
  ChevronDown,
  AlertTriangle,
  Clock,
  Menu,
  X,
  LogIn,
  Database,
  Layers,
  Truck,
  Users,
  Settings,
} from 'lucide-react';
import { ActiveTab, User, LowStockAlert, ExpiryAlert } from '../types';

interface TopHeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentUser: User;
  onSwitchUser: (role: 'Admin' | 'Staff') => void;
  onOpenLogin: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  lowStockAlerts: LowStockAlert[];
  expiryAlerts: ExpiryAlert[];
  onOpenViva: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onSwitchUser,
  onOpenLogin,
  searchQuery,
  setSearchQuery,
  lowStockAlerts,
  expiryAlerts,
  onOpenViva,
}) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const headerRef = useRef<HTMLElement>(null);

  const totalAlertCount = lowStockAlerts.length + expiryAlerts.length;

  const primaryTabs: { id: ActiveTab; label: string; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'sales', label: 'Billing' },
    { id: 'products', label: 'Products' },
    {
      id: 'inventory',
      label: 'Inventory',
      badge: lowStockAlerts.length > 0 ? lowStockAlerts.length : undefined,
    },
    { id: 'purchases', label: 'Purchases' },
    { id: 'reports', label: 'Reports' },
  ];

  const moreTabs: { id: ActiveTab | 'viva'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'viva', label: 'DBMS Viva', icon: Database },
  ];

  const isMoreActive = ['categories', 'suppliers', 'customers', 'settings', 'dbms_viva'].includes(
    activeTab
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
        setShowNotifications(false);
        setShowUserMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMoreMenu(false);
        setShowNotifications(false);
        setShowUserMenu(false);
        setShowMobileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectMoreItem = (id: ActiveTab | 'viva') => {
    setShowMoreMenu(false);
    setShowMobileMenu(false);
    if (id === 'viva') {
      onOpenViva();
    } else {
      setActiveTab(id);
    }
  };

  return (
    <header
      ref={headerRef}
      id="top-header"
      className="sticky top-0 z-40 w-full bg-[#131921] text-white border-b border-[#232F3E]"
    >
      <div className="max-w-[1440px] mx-auto h-[72px] px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile Menu Button + Logo Text + Primary Tabs */}
        <div className="flex items-center gap-2 lg:gap-5 min-w-0">
          <button
            type="button"
            id="btn-mobile-menu"
            onClick={() => {
              setShowMobileMenu(!showMobileMenu);
              setShowMoreMenu(false);
              setShowNotifications(false);
              setShowUserMenu(false);
            }}
            aria-label={showMobileMenu ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={showMobileMenu}
            className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-md text-[#D5D9D9] hover:text-white hover:bg-[#232F3E] transition-colors cursor-pointer"
          >
            {showMobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo Text */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              setShowMobileMenu(false);
            }}
            className="flex items-center gap-2 min-h-[44px] px-1 text-left flex-shrink-0 cursor-pointer rounded"
          >
            <span className="text-[20px] font-bold tracking-tight text-white whitespace-nowrap">
              Smart <span className="text-[#FF9900]">Grocery</span>
            </span>
          </button>

          {/* Desktop Navigation Tabs */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
            {primaryTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`nav-btn-${tab.id}`}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setShowMoreMenu(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[44px] px-2.5 xl:px-3 inline-flex items-center gap-1.5 text-[14px] xl:text-[15px] whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                    isActive
                      ? 'border-[#FF9900] text-white font-semibold'
                      : 'border-transparent text-[#D5D9D9] hover:text-white font-normal'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className="inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-bold leading-none rounded-full bg-[#FF9900] text-[#131921]"
                      title={`${tab.badge} low stock items`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* More Menu */}
            <div className="relative">
              <button
                id="nav-btn-more"
                type="button"
                onClick={() => {
                  setShowMoreMenu(!showMoreMenu);
                  setShowNotifications(false);
                  setShowUserMenu(false);
                }}
                aria-expanded={showMoreMenu}
                aria-haspopup="menu"
                className={`min-h-[44px] px-2.5 xl:px-3 inline-flex items-center gap-1 text-[14px] xl:text-[15px] whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                  isMoreActive
                    ? 'border-[#FF9900] text-white font-semibold'
                    : 'border-transparent text-[#D5D9D9] hover:text-white font-normal'
                }`}
              >
                <span>More</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {showMoreMenu && (
                <div
                  role="menu"
                  className="absolute left-0 mt-2 w-56 bg-white text-[#131921] rounded-[8px] shadow-lg border border-[#D5D9D9] py-1.5 z-50"
                >
                  {moreTabs.map((item) => {
                    const Icon = item.icon;
                    const isItemActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        id={`nav-btn-${item.id}`}
                        role="menuitem"
                        type="button"
                        onClick={() => handleSelectMoreItem(item.id)}
                        className={`w-full min-h-[44px] px-4 flex items-center gap-2.5 text-[15px] text-left transition-colors cursor-pointer ${
                          isItemActive
                            ? 'bg-[#EAEDED] font-semibold text-[#131921] border-l-2 border-[#FF9900]'
                            : 'text-[#131921] hover:bg-[#EAEDED]'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#565959] flex-shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right: Search Box + Alert Badge + User Menu */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Desktop Search Box */}
          <div className="hidden md:block w-44 xl:w-64">
            <div className="relative">
              <Search className="w-4 h-4 text-[#565959] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="global-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search store..."
                aria-label="Search store"
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 bg-white text-[#131921] placeholder-[#565959] border border-[#D5D9D9] rounded-[8px] text-[14px]"
              />
            </div>
          </div>

          {/* Alerts / Notifications Dropdown */}
          <div className="relative">
            <button
              id="btn-notifications"
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowMoreMenu(false);
                setShowUserMenu(false);
              }}
              aria-label={`Alerts and notifications (${totalAlertCount} active)`}
              aria-expanded={showNotifications}
              className="relative min-w-[44px] min-h-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-md text-[#D5D9D9] hover:text-white hover:bg-[#232F3E] transition-colors cursor-pointer"
              title="Store Alerts"
            >
              <Bell className="w-5 h-5" />
              {totalAlertCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold rounded-full bg-[#FF9900] text-[#131921]">
                  {totalAlertCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white text-[#131921] rounded-[8px] shadow-lg border border-[#D5D9D9] py-2 z-50">
                <div className="px-4 py-2.5 border-b border-[#D5D9D9] flex items-center justify-between">
                  <span className="text-[14px] font-bold text-[#131921]">Store Alerts</span>
                  <span className="text-[12px] font-bold bg-[#FEF2F2] text-[#B12704] border border-[#F5C6CB] px-2 py-0.5 rounded-full">
                    {totalAlertCount} active
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-[#D5D9D9]">
                  {lowStockAlerts.map((item) => (
                    <button
                      key={`low-${item.product_id}`}
                      type="button"
                      onClick={() => {
                        setActiveTab('inventory');
                        setShowNotifications(false);
                      }}
                      className="w-full text-left p-3 hover:bg-[#EAEDED] flex items-start gap-2.5 text-[13px] cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4 text-[#B12704] mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#131921] truncate">{item.product_name}</p>
                        <p className="text-[#565959]">
                          Low Stock: <strong className="text-[#B12704]">{item.quantity} left</strong> (Min: {item.min_stock})
                        </p>
                      </div>
                    </button>
                  ))}

                  {expiryAlerts.map((item) => (
                    <button
                      key={`exp-${item.product_id}`}
                      type="button"
                      onClick={() => {
                        setActiveTab('inventory');
                        setShowNotifications(false);
                      }}
                      className="w-full text-left p-3 hover:bg-[#EAEDED] flex items-start gap-2.5 text-[13px] cursor-pointer"
                    >
                      <Clock className="w-4 h-4 text-[#B12704] mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#131921] truncate">{item.product_name}</p>
                        <p className="text-[#565959]">
                          Expires in <strong className="text-[#B12704]">{item.days_remaining} days</strong> (Batch: {item.batch_number})
                        </p>
                      </div>
                    </button>
                  ))}

                  {totalAlertCount === 0 && (
                    <div className="py-6 text-center text-[14px] text-[#565959]">
                      No active warnings or stock alerts.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Menu */}
          <div className="relative">
            <button
              id="btn-user-profile"
              type="button"
              onClick={() => {
                setShowUserMenu(!showUserMenu);
                setShowMoreMenu(false);
                setShowNotifications(false);
              }}
              aria-expanded={showUserMenu}
              aria-haspopup="menu"
              className="min-h-[44px] flex items-center gap-2 px-2 py-1 rounded-md hover:bg-[#232F3E] transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-[#FF9900] text-[#131921] flex items-center justify-center text-[13px] font-bold flex-shrink-0">
                {currentUser.full_name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-[13px] font-semibold text-white leading-tight whitespace-nowrap">
                  {currentUser.full_name}
                </p>
                <p className="text-[11px] text-[#D5D9D9] leading-tight">{currentUser.role}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-[#D5D9D9]" />
            </button>

            {showUserMenu && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 bg-white text-[#131921] rounded-[8px] shadow-lg border border-[#D5D9D9] py-2 z-50"
              >
                <div className="px-4 py-2.5 border-b border-[#D5D9D9]">
                  <p className="text-[11px] text-[#565959] uppercase font-bold tracking-wider">
                    Signed in as
                  </p>
                  <p className="font-bold text-[15px] text-[#131921]">{currentUser.full_name}</p>
                  <p className="text-[13px] text-[#565959]">{currentUser.email}</p>
                </div>

                <div className="p-2 space-y-1">
                  <p className="px-2 py-1 text-[11px] font-bold text-[#565959] uppercase tracking-wider">
                    Switch Role
                  </p>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSwitchUser('Admin');
                      setShowUserMenu(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center justify-between px-3 rounded-[8px] text-[14px] cursor-pointer ${
                      currentUser.role === 'Admin'
                        ? 'bg-[#EAEDED] text-[#131921] font-bold'
                        : 'text-[#131921] hover:bg-[#EAEDED]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#007185]" />
                      <span>Admin (Full Access)</span>
                    </div>
                    {currentUser.role === 'Admin' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF9900]" />
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSwitchUser('Staff');
                      setShowUserMenu(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center justify-between px-3 rounded-[8px] text-[14px] cursor-pointer ${
                      currentUser.role === 'Staff'
                        ? 'bg-[#EAEDED] text-[#131921] font-bold'
                        : 'text-[#131921] hover:bg-[#EAEDED]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#067D62]" />
                      <span>Staff (Billing & Stock)</span>
                    </div>
                    {currentUser.role === 'Staff' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF9900]" />
                    )}
                  </button>
                </div>

                <div className="pt-1.5 mt-1 border-t border-[#D5D9D9] px-2">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenLogin();
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2 px-3 rounded-[8px] text-[14px] font-semibold text-[#007185] hover:bg-[#EAEDED] cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Switch Account / Login</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Collapsible Menu */}
      {showMobileMenu && (
        <div className="lg:hidden bg-[#232F3E] border-t border-[#37475A] px-4 py-3 space-y-3">
          {/* Mobile Search */}
          <div className="md:hidden relative">
            <Search className="w-4 h-4 text-[#565959] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search store..."
              aria-label="Search store"
              className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-white text-[#131921] placeholder-[#565959] border border-[#D5D9D9] rounded-[8px] text-[15px]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {primaryTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setShowMobileMenu(false);
                  }}
                  className={`min-h-[44px] px-3 rounded-[8px] flex items-center justify-between text-[14px] cursor-pointer ${
                    isActive
                      ? 'bg-[#131921] text-white font-semibold border-b-2 border-[#FF9900]'
                      : 'text-[#D5D9D9] hover:bg-[#131921]/60 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#FF9900] text-[#131921]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#37475A]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#D5D9D9] px-1 mb-1.5">
              More
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {moreTabs.map((item) => {
                const isItemActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectMoreItem(item.id)}
                    className={`min-h-[44px] px-3 rounded-[8px] flex items-center gap-2 text-[14px] cursor-pointer ${
                      isItemActive
                        ? 'bg-[#131921] text-white font-semibold border-b-2 border-[#FF9900]'
                        : 'text-[#D5D9D9] hover:bg-[#131921]/60 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
