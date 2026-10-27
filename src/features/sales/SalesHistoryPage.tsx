'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import { SalesInvoice, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import {
  FileText,
  Search,
  Filter,
  Download,
  Eye,
  CreditCard,
  Ban,
  RotateCcw,
  Printer,
  Calendar,
  CheckCircle,
  AlertCircle,
  Receipt,
} from 'lucide-react';

export const SalesHistoryPage: React.FC = () => {
  const {
    invoices,
    customers,
    cancelInvoice,
    recordInvoicePayment,
    setActiveInvoiceForPrint,
    setActiveReceiptForPrint,
    addToast,
  } = useApp();
  const router = useRouter();
  const navigate = (path: string) => router.push(path);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [customerFilter, setCustomerFilter] = useState('All');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | 'today' | '30days'>('all');

  // Modals
  const [inspectInvoice, setInspectInvoice] = useState<SalesInvoice | null>(null);
  const [paymentInvoice, setPaymentInvoice] = useState<SalesInvoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>('Cash');
  const [paymentRef, setPaymentRef] = useState<string>('');

  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('Customer Request');

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    const now = new Date();
    return invoices.filter((inv) => {
      const matchSearch =
        !search ||
        inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        inv.customerName.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === 'All' || inv.paymentStatus === statusFilter;
      const matchCust = customerFilter === 'All' || inv.customerId === customerFilter;

      let matchDate = true;
      if (dateRangeFilter === 'today') {
        const d = new Date(inv.date);
        matchDate =
          d.getDate() === now.getDate() &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear();
      } else if (dateRangeFilter === '30days') {
        const diffDays = (now.getTime() - new Date(inv.date).getTime()) / (1000 * 3600 * 24);
        matchDate = diffDays <= 30;
      }

      return matchSearch && matchStatus && matchCust && matchDate;
    });
  }, [invoices, search, statusFilter, customerFilter, dateRangeFilter]);

  // Aggregate stats
  const totalBilled = filteredInvoices.reduce((sum, i) => sum + i.grandTotal, 0);
  const totalReceived = filteredInvoices.reduce((sum, i) => sum + i.amountPaid, 0);
  const totalOutstanding = filteredInvoices.reduce((sum, i) => sum + i.balanceDue, 0);

  // Record Payment
  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentInvoice || paymentAmount <= 0) return;

    recordInvoicePayment(paymentInvoice.id, paymentAmount, paymentMode, paymentRef);
    setPaymentInvoice(null);
    setPaymentAmount(0);
    setPaymentRef('');
  };

  // Open Payment modal
  const openPaymentModal = (inv: SalesInvoice) => {
    setPaymentInvoice(inv);
    setPaymentAmount(inv.balanceDue);
    setPaymentMode('Cash');
    setPaymentRef('');
  };

  // Handle Cancel
  const handleConfirmCancel = () => {
    if (cancelTargetId) {
      cancelInvoice(cancelTargetId, cancelReason);
      setCancelTargetId(null);
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const rows = filteredInvoices.map((inv) => ({
      InvoiceNumber: inv.invoiceNumber,
      Date: formatDate(inv.date),
      Customer: inv.customerName,
      ItemsCount: inv.items.length,
      Subtotal: inv.subtotal,
      Discount: inv.totalDiscount,
      Tax: inv.totalTax,
      GrandTotal: inv.grandTotal,
      Paid: inv.amountPaid,
      BalanceDue: inv.balanceDue,
      PaymentMethod: inv.paymentMethod,
      Status: inv.paymentStatus,
    }));
    exportToCsv(`Sales_Invoices_${Date.now()}`, rows);
    addToast('Sales invoices exported to CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Sales Invoices & Transactions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit sales receipts, manage credit balances, record customer payments, and print invoices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            onClick={() => navigate('/billing')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
          >
            + Create New Bill
          </button>
        </div>
      </div>

      {/* Aggregate Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Total Billed Revenue
          </span>
          <div className="text-lg font-bold text-slate-900 font-mono mt-1">
            {formatCurrency(totalBilled)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{filteredInvoices.length} Invoices</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Collected Cash / Bank
          </span>
          <div className="text-lg font-bold text-emerald-700 font-mono mt-1">
            {formatCurrency(totalReceived)}
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-0.5">Realized funds</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Outstanding Due Receivables
          </span>
          <div className="text-lg font-bold text-amber-600 font-mono mt-1">
            {formatCurrency(totalOutstanding)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Pending collection from accounts</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by invoice # or customer..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Unpaid">Unpaid (Credit)</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium truncate max-w-[180px]"
          >
            <option value="All">All Customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={dateRangeFilter}
            onChange={(e) => setDateRangeFilter(e.target.value as any)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="all">All Dates</option>
            <option value="today">Today Only</option>
            <option value="30days">Last 30 Days</option>
          </select>
        </div>

        <span className="text-slate-500">{filteredInvoices.length} invoices found</span>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Invoice #</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-2 text-center">Items</th>
                <th className="py-2.5 px-3 text-right">Tax (GST)</th>
                <th className="py-2.5 px-4 text-right">Grand Total</th>
                <th className="py-2.5 px-3 text-right">Paid</th>
                <th className="py-2.5 px-3 text-right">Balance Due</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-blue-600 font-mono">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3 px-3 text-slate-500">{formatDate(inv.date)}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    <div className="truncate max-w-[170px]">{inv.customerName}</div>
                    {inv.customerGstin && (
                      <div className="text-[10px] text-slate-400 font-mono font-normal">
                        GST: {inv.customerGstin}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-2 text-center text-slate-600 font-medium">
                    {inv.items.length}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-500">
                    {formatCurrency(inv.totalTax)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                    {formatCurrency(inv.grandTotal)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 font-medium">
                    {formatCurrency(inv.amountPaid)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold">
                    {inv.balanceDue > 0 ? (
                      <span className="text-rose-600 font-bold">{formatCurrency(inv.balanceDue)}</span>
                    ) : (
                      <span className="text-slate-400">â‚¹0.00</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-600">{inv.paymentMethod}</td>
                  <td className="py-3 px-3 text-center">
                    <Badge
                      variant={
                        inv.paymentStatus === 'Paid'
                          ? 'success'
                          : inv.paymentStatus === 'Partially Paid'
                          ? 'warning'
                          : inv.paymentStatus === 'Cancelled'
                          ? 'neutral'
                          : 'danger'
                      }
                    >
                      {inv.paymentStatus}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setActiveInvoiceForPrint(inv)}
                        title="View & Print A4 Invoice"
                        aria-label={`Print A4 invoice for ${inv.invoiceNumber}`}
                        className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => setActiveReceiptForPrint(inv)}
                        title="Print 80mm Thermal Slip"
                        aria-label={`Print thermal receipt for ${inv.invoiceNumber}`}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      >
                        <Receipt className="h-4 w-4" />
                      </button>

                      {inv.balanceDue > 0 && inv.paymentStatus !== 'Cancelled' && (
                        <button
                          onClick={() => openPaymentModal(inv)}
                          title="Record Payment"
                          aria-label={`Record payment for ${inv.invoiceNumber}`}
                          className="p-1 rounded text-emerald-600 hover:bg-emerald-50"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                      )}

                      {inv.paymentStatus !== 'Cancelled' && (
                        <button
                          onClick={() => setCancelTargetId(inv.id)}
                          title="Cancel Invoice & Restore Stock"
                          aria-label={`Cancel invoice ${inv.invoiceNumber}`}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      <Modal
        isOpen={!!paymentInvoice}
        onClose={() => setPaymentInvoice(null)}
        title={`Record Payment for ${paymentInvoice?.invoiceNumber}`}
        subtitle={`Outstanding Balance: ${formatCurrency(paymentInvoice?.balanceDue || 0)}`}
        maxWidth="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Amount (â‚¹) *</label>
            <input
              type="number"
              step="0.01"
              max={paymentInvoice?.balanceDue}
              required
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
              className="w-full p-2.5 font-bold font-mono text-base border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as any)}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Debit / Credit Card</option>
              <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Reference / UTR / Auth No</label>
            <input
              type="text"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="e.g. UTR-491029103"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPaymentInvoice(null)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 shadow-xs"
            >
              Save Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Confirmation Dialog */}
      <Modal
        isOpen={!!cancelTargetId}
        onClose={() => setCancelTargetId(null)}
        title="Cancel Invoice & Restore Inventory"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-800">
            <p className="font-bold">Controlled Cancellation Workflow:</p>
            <p className="mt-1">
              Cancelling this completed invoice will automatically restore all billed item quantities back into available stock, update the customer ledger, and adjust financial reports.
            </p>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Cancellation Reason *</label>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Customer Cancellation">Customer Requested Cancellation</option>
              <option value="Billed in Error">Billed in Error / Duplicate Bill</option>
              <option value="Payment Failure">Payment Verification Failed</option>
              <option value="Wrong Items Selected">Incorrect Products Selected</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCancelTargetId(null)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              className="px-4 py-1.5 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700 shadow-xs"
            >
              Confirm Cancellation
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
