'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Layers,
  FileText,
  Truck,
  Users,
  Building2,
  CreditCard,
  RotateCcw,
  Receipt,
  BarChart3,
  Settings,
  ChevronRight,
  Boxes,
  X,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  highlight?: boolean;
  badge?: string;
  badgeColor?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { products, invoices, settings } = useApp();
  const pathname = usePathname();

  // Low stock count for badge
  const lowStockCount = products.filter(
    (p) => p.currentStock <= p.minStockThreshold && p.currentStock > 0
  ).length;
  const outOfStockCount = products.filter((p) => p.currentStock === 0).length;

  // Unpaid invoices count
  const unpaidCount = invoices.filter(
    (i) => i.paymentStatus === 'Unpaid' || i.paymentStatus === 'Partially Paid'
  ).length;

  const navGroups: NavGroup[] = [
    {
      title: 'PRIMARY',
      items: [
        {
          to: '/',
          label: 'Dashboard',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          to: '/billing',
          label: 'POS Billing Counter',
          icon: <ShoppingCart className="h-4 w-4" />,
          highlight: true,
        },
      ],
    },
    {
      title: 'INVENTORY & CATALOG',
      items: [
        {
          to: '/products',
          label: 'Products & Stock',
          icon: <Package className="h-4 w-4" />,
          badge: lowStockCount + outOfStockCount > 0 ? `${lowStockCount + outOfStockCount}` : undefined,
          badgeColor: outOfStockCount > 0 ? 'bg-rose-500' : 'bg-amber-500',
        },
        {
          to: '/inventory',
          label: 'Stock Adjustments',
          icon: <Layers className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'COMMERCIAL TRANSACTIONS',
      items: [
        {
          to: '/sales',
          label: 'Sales Invoices',
          icon: <FileText className="h-4 w-4" />,
          badge: unpaidCount > 0 ? `${unpaidCount} due` : undefined,
          badgeColor: 'bg-amber-500',
        },
        {
          to: '/purchases',
          label: 'Purchases & POs',
          icon: <Truck className="h-4 w-4" />,
        },
        {
          to: '/payments',
          label: 'Payments & Receipts',
          icon: <CreditCard className="h-4 w-4" />,
        },
        {
          to: '/returns',
          label: 'Returns & Credit Notes',
          icon: <RotateCcw className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'STAKEHOLDERS',
      items: [
        {
          to: '/customers',
          label: 'Customers CRM',
          icon: <Users className="h-4 w-4" />,
        },
        {
          to: '/suppliers',
          label: 'Suppliers Directory',
          icon: <Building2 className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'ANALYTICS & EXPENSES',
      items: [
        {
          to: '/reports',
          label: 'Reports & Analytics',
          icon: <BarChart3 className="h-4 w-4" />,
        },
        {
          to: '/expenses',
          label: 'Operating Expenses',
          icon: <Receipt className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'CONFIGURATION',
      items: [
        {
          to: '/settings',
          label: 'Business Settings',
          icon: <Settings className="h-4 w-4" />,
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-slate-950 text-slate-300 flex flex-col transition-transform duration-200 ease-in-out border-r border-slate-800 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80 bg-slate-950">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20 group-hover:bg-blue-500 transition-colors">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
                <span>Nexo POS</span>
                <span className="text-[10px] px-1.5 py-0.2 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded font-mono">
                  v2.4
                </span>
              </div>
              <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                {settings.businessName}
              </div>
            </div>
          </Link>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin">
          {navGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                {group.title}
              </div>
              {group.items.map((item) => {
                const isActive = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose();
                    }}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all group ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs font-semibold'
                        : item.highlight
                        ? 'text-blue-400 bg-blue-950/40 hover:bg-blue-900/50 hover:text-white border border-blue-900/40'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={isActive ? 'text-white' : item.highlight ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {item.badge && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full text-white font-mono font-bold ${item.badgeColor || 'bg-slate-700'}`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {isActive && <ChevronRight className="h-3.5 w-3.5 text-blue-200" />}
                    </div>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer Business Context */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/60">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <div className="flex-1 min-w-0">
              <div className="text-white font-medium truncate">Store: Panaji Main Branch</div>
              <div className="text-[10px] text-slate-400 font-mono truncate">GST: {settings.gstin}</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
