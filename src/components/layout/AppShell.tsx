'use client';

import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { ToastContainer } from '../ui/ToastContainer';
import { PrintableInvoiceModal } from '../invoices/PrintableInvoiceModal';
import { ThermalReceiptModal } from '../invoices/ThermalReceiptModal';
import { useApp } from '../../context/AppContext';

export const AppShell: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    activeInvoiceForPrint,
    setActiveInvoiceForPrint,
    activeReceiptForPrint,
    setActiveReceiptForPrint,
  } = useApp();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Layout Area */}
      <div className="lg:pl-64 flex flex-col flex-1 min-h-screen">
        <Topbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Persistent System Toasts */}
      <ToastContainer />

      {/* Global Invoice Preview & Print Modal */}
      <PrintableInvoiceModal
        invoice={activeInvoiceForPrint}
        onClose={() => setActiveInvoiceForPrint(null)}
      />

      {/* Global Thermal Receipt Modal */}
      <ThermalReceiptModal
        invoice={activeReceiptForPrint}
        onClose={() => setActiveReceiptForPrint(null)}
      />
    </div>
  );
};
