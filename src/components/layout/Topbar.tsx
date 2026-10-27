'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../services/calculations';
import {
  Menu,
  Search,
  Bell,
  PlusCircle,
  AlertTriangle,
  FileText,
  User,
  ExternalLink,
  X,
} from 'lucide-react';

interface TopbarProps {
  onToggleSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar }) => {
  const { products, invoices, settings, setActiveInvoiceForPrint } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const navigate = (path: string) => router.push(path);
  const location = { pathname };

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target as Node)) {
        setIsNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter products and invoices based on search
  const filteredProducts = searchQuery.trim()
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.barcode.includes(searchQuery)
        )
        .slice(0, 5)
    : [];

  const filteredInvoices = searchQuery.trim()
    ? invoices
        .filter(
          (i) =>
            i.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
            i.customerName.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 4)
    : [];

  // Notifications calculation
  const lowStockAlerts = products.filter((p) => p.currentStock <= p.minStockThreshold);
  const unpaidInvoices = invoices.filter(
    (i) => i.paymentStatus === 'Unpaid' || i.paymentStatus === 'Partially Paid'
  );
  const totalNotifications = lowStockAlerts.length + unpaidInvoices.length;

  // Breadcrumb mapper
  const getBreadcrumb = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard';
    if (path === '/billing') return 'POS Billing Counter';
    if (path === '/products') return 'Products & Inventory';
    if (path === '/inventory') return 'Stock Adjustments & Movements';
    if (path === '/sales') return 'Sales Invoices & Billing';
    if (path === '/purchases') return 'Purchase Orders & Stock In';
    if (path === '/customers') return 'Customers Directory (CRM)';
    if (path === '/suppliers') return 'Suppliers Directory';
    if (path === '/payments') return 'Payments & Cash Book';
    if (path === '/returns') return 'Sales Returns & Credit Notes';
    if (path === '/expenses') return 'Operating Expenses';
    if (path === '/reports') return 'Reports & Financial Analytics';
    if (path === '/settings') return 'Business Configuration & Settings';
    return 'Management';
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/90 shadow-2xs flex items-center justify-between px-4 sm:px-6">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2 text-xs">
          <span className="text-slate-600 font-medium">{settings.businessName}</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900">{getBreadcrumb()}</span>
        </div>
      </div>

      {/* Middle: Global Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md mx-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            placeholder="Search products, SKU, barcodes, or invoices..."
            className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-slate-800 placeholder-slate-400"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                setIsSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Search Results Dropdown */}
        {isSearchOpen && searchQuery.trim() && (
          <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50 animate-in fade-in max-h-96 overflow-y-auto">
            {filteredProducts.length === 0 && filteredInvoices.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No matching products or invoices found for "{searchQuery}".
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredProducts.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      Products
                    </div>
                    {filteredProducts.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => {
                          setIsSearchOpen(false);
                          setSearchQuery('');
                          navigate('/products');
                        }}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">{p.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            SKU: {p.sku} | Barcode: {p.barcode}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900 font-mono">{formatCurrency(p.sellingPrice)}</div>
                          <div
                            className={`text-[10px] font-medium ${
                              p.currentStock === 0
                                ? 'text-rose-600 font-bold'
                                : p.currentStock <= p.minStockThreshold
                                ? 'text-amber-600 font-bold'
                                : 'text-slate-500'
                            }`}
                          >
                            Stock: {p.currentStock} {p.unit}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {filteredInvoices.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      Invoices
                    </div>
                    {filteredInvoices.map((inv) => (
                      <div
                        key={inv.id}
                        onClick={() => {
                          setIsSearchOpen(false);
                          setSearchQuery('');
                          setActiveInvoiceForPrint(inv);
                        }}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">{inv.invoiceNumber}</div>
                          <div className="text-[10px] text-slate-400">{inv.customerName}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900 font-mono">{formatCurrency(inv.grandTotal)}</div>
                          <div className="text-[10px] text-slate-500">{formatDate(inv.date)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Quick POS Action, Notifications, User Avatar */}
      <div className="flex items-center gap-2.5">
        {/* Quick New Bill CTA */}
        <button
          onClick={() => navigate('/billing')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Bill</span>
        </button>

        {/* Notifications Dropdown */}
        <div ref={notificationRef} className="relative">
          <button
            onClick={() => setIsNotificationOpen(!isNotificationOpen)}
            aria-label="View notifications"
            className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <Bell className="h-4 w-4" />
            {totalNotifications > 0 && (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
            )}
          </button>

          {isNotificationOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in">
              <div className="flex items-center justify-between p-3 border-b border-slate-100 bg-slate-50/70">
                <span className="text-xs font-bold text-slate-800">Notifications & Alerts</span>
                <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-bold font-mono">
                  {totalNotifications}
                </span>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 text-xs">
                {lowStockAlerts.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setIsNotificationOpen(false);
                      navigate('/products');
                    }}
                    className="p-3 hover:bg-amber-50/50 cursor-pointer flex items-start gap-2.5"
                  >
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-slate-800">
                        {p.currentStock === 0 ? 'Out of Stock:' : 'Low Stock Alert:'} {p.name}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Current: <span className="font-bold text-rose-600">{p.currentStock} {p.unit}</span> (Min: {p.minStockThreshold})
                      </div>
                    </div>
                  </div>
                ))}

                {unpaidInvoices.slice(0, 3).map((inv) => (
                  <div
                    key={inv.id}
                    onClick={() => {
                      setIsNotificationOpen(false);
                      navigate('/sales');
                    }}
                    className="p-3 hover:bg-blue-50/50 cursor-pointer flex items-start gap-2.5"
                  >
                    <FileText className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-slate-800">Pending Due: {inv.invoiceNumber}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {inv.customerName} owes <span className="font-bold text-amber-700 font-mono">{formatCurrency(inv.balanceDue)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-2 border-t border-slate-100 bg-slate-50 text-center">
                <button
                  onClick={() => {
                    setIsNotificationOpen(false);
                    navigate('/reports');
                  }}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                >
                  View full analytics & reports <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile menu */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <div className="h-7 w-7 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
              AD
            </div>
            <div className="hidden md:block text-left text-xs leading-tight">
              <div className="font-semibold text-slate-800">Akshad Dhole</div>
              <div className="text-[10px] text-slate-400">Store Manager</div>
            </div>
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2 text-xs animate-in fade-in">
              <div className="p-2 border-b border-slate-100 mb-1">
                <div className="font-semibold text-slate-900">Akshad Dhole</div>
                <div className="text-[10px] text-slate-500 truncate">{settings.email}</div>
              </div>
              <button
                onClick={() => {
                  setIsProfileOpen(false);
                  navigate('/settings');
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 font-medium"
              >
                Store Profile & Tax Settings
              </button>
              <button
                onClick={() => {
                  setIsProfileOpen(false);
                  navigate('/reports');
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 font-medium"
              >
                Daily Financial Summary
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
