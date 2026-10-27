'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Customer, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import {
  Users,
  Plus,
  Search,
  Download,
  CreditCard,
  Edit,
  Trash2,
  BookOpen,
  AlertTriangle,
  Receipt,
  FileText,
} from 'lucide-react';

export const CustomersPage: React.FC = () => {
  const {
    customers,
    invoices,
    payments,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    recordCustomerPayment,
    setActiveInvoiceForPrint,
    addToast,
  } = useApp();

  // Filters
  const [search, setSearch] = useState('');
  const [balanceFilter, setBalanceFilter] = useState<'All' | 'due' | 'zero'>('All');

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [ledgerCustomer, setLedgerCustomer] = useState<Customer | null>(null);
  const [paymentCustomer, setPaymentCustomer] = useState<Customer | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Payment Form state
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>('Cash');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: 'Panaji',
    state: 'Goa',
    gstin: '',
    creditLimit: 50000,
    paymentTerms: 'Net 30',
    openingBalance: 0,
    status: 'active' as Customer['status'],
  });

  // Filtered Customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search) ||
        (c.gstin && c.gstin.toLowerCase().includes(search.toLowerCase()));

      let matchBalance = true;
      if (balanceFilter === 'due') matchBalance = c.currentBalance > 0;
      else if (balanceFilter === 'zero') matchBalance = c.currentBalance <= 0;

      return matchSearch && matchBalance;
    });
  }, [customers, search, balanceFilter]);

  // Aggregate Metrics
  const totalReceivables = customers.reduce((sum, c) => sum + Math.max(0, c.currentBalance), 0);
  const customersWithDues = customers.filter((c) => c.currentBalance > 0).length;

  // Open Add
  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      address: '',
      city: 'Panaji',
      state: 'Goa',
      gstin: '',
      creditLimit: 50000,
      paymentTerms: 'Net 30',
      openingBalance: 0,
      status: 'active',
    });
    setIsAddEditOpen(true);
  };

  // Open Edit
  const handleOpenEdit = (c: Customer) => {
    setEditingCustomer(c);
    setFormData({
      name: c.name,
      phone: c.phone,
      email: c.email,
      address: c.address,
      city: c.city,
      state: c.state,
      gstin: c.gstin || '',
      creditLimit: c.creditLimit,
      paymentTerms: c.paymentTerms,
      openingBalance: c.openingBalance,
      status: c.status,
    });
    setIsAddEditOpen(true);
  };

  // Submit Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      addToast('Customer name is required', 'error');
      return;
    }

    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        ...formData,
        creditLimit: Number(formData.creditLimit),
      });
    } else {
      addCustomer({
        ...formData,
        creditLimit: Number(formData.creditLimit),
        openingBalance: Number(formData.openingBalance),
      });
    }

    setIsAddEditOpen(false);
  };

  // Open Payment modal
  const openPaymentModal = (c: Customer) => {
    setPaymentCustomer(c);
    setPaymentAmount(c.currentBalance);
    setPaymentMode('Cash');
    setPaymentRef('');
    setPaymentNotes('');
  };

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentCustomer || paymentAmount <= 0) return;

    recordCustomerPayment(
      paymentCustomer.id,
      paymentAmount,
      paymentMode,
      paymentRef,
      paymentNotes
    );
    setPaymentCustomer(null);
  };

  // Export CSV
  const handleExportCsv = () => {
    const rows = filteredCustomers.map((c) => ({
      CustomerID: c.id,
      Name: c.name,
      Phone: c.phone,
      Email: c.email,
      City: c.city,
      GSTIN: c.gstin || '',
      CreditLimit: c.creditLimit,
      PaymentTerms: c.paymentTerms,
      OutstandingBalance: c.currentBalance,
      Status: c.status,
    }));
    exportToCsv(`Customers_${Date.now()}`, rows);
    addToast('Customers exported to CSV.', 'success');
  };

  // Customer Ledger Data
  const ledgerData = useMemo(() => {
    if (!ledgerCustomer) return { invoices: [], payments: [] };
    const custInvoices = invoices.filter((i) => i.customerId === ledgerCustomer.id);
    const custPayments = payments.filter((p) => p.partyId === ledgerCustomer.id);
    return { invoices: custInvoices, payments: custPayments };
  }, [ledgerCustomer, invoices, payments]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Customers CRM & Account Ledgers
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain commercial and retail customer accounts, credit limits, outstanding balances, and payment receipts.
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
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Aggregate Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Total Customer Receivables
          </span>
          <div className="text-lg font-bold text-amber-600 font-mono mt-1">
            {formatCurrency(totalReceivables)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {customersWithDues} accounts with pending balance
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Active Registered Customers
          </span>
          <div className="text-lg font-bold text-slate-900 font-mono mt-1">
            {customers.length} Accounts
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Commercial & Retail contacts</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Over Credit Limit Risk
          </span>
          <div className="text-lg font-bold text-rose-600 font-mono mt-1">
            {
              customers.filter((c) => c.creditLimit > 0 && c.currentBalance > c.creditLimit).length
            }{' '}
            Accounts
          </div>
          <div className="text-[11px] text-rose-500 font-medium mt-0.5">Credit review recommended</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer name, phone, or GSTIN..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>

          <select
            value={balanceFilter}
            onChange={(e) => setBalanceFilter(e.target.value as any)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="All">All Customer Accounts</option>
            <option value="due">Accounts with Pending Dues</option>
            <option value="zero">Zero Balance / Cleared</option>
          </select>
        </div>

        <span className="text-slate-500">{filteredCustomers.length} customers listed</span>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Customer Name</th>
                <th className="py-2.5 px-3">Contact</th>
                <th className="py-2.5 px-3">City & State</th>
                <th className="py-2.5 px-3">GSTIN</th>
                <th className="py-2.5 px-3 text-right">Credit Limit</th>
                <th className="py-2.5 px-4 text-right">Outstanding Due</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map((c) => {
                const isOverLimit = c.creditLimit > 0 && c.currentBalance > c.creditLimit;

                return (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{c.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono font-normal">{c.id}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      <div>{c.phone}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                        {c.email}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {c.city}, {c.state}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-700">
                      {c.gstin || <span className="text-slate-400 italic">Unregistered</span>}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600">
                      {c.creditLimit > 0 ? formatCurrency(c.creditLimit) : 'No Limit'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {c.currentBalance > 0 ? (
                        <div className="flex items-center justify-end gap-1 text-amber-600">
                          {isOverLimit && <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />}
                          <span>{formatCurrency(c.currentBalance)}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">â‚¹0.00</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge variant={c.status === 'active' ? 'success' : 'neutral'}>
                        {c.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setLedgerCustomer(c)}
                          title="View Customer Ledger & History"
                          aria-label={`View ledger for ${c.name}`}
                          className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                        >
                          <BookOpen className="h-4 w-4" />
                        </button>

                        {c.currentBalance > 0 && (
                          <button
                            onClick={() => openPaymentModal(c)}
                            title="Record Payment Received"
                            aria-label={`Record payment from ${c.name}`}
                            className="p-1 rounded text-emerald-600 hover:bg-emerald-50"
                          >
                            <CreditCard className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          onClick={() => handleOpenEdit(c)}
                          title="Edit Customer"
                          aria-label={`Edit ${c.name}`}
                          className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                        >
                          <Edit className="h-4 w-4" />
                        </button>

                        <button
                          onClick={() => setDeleteTargetId(c.id)}
                          title="Delete Customer"
                          aria-label={`Delete ${c.name}`}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Ledger Modal */}
      <Modal
        isOpen={!!ledgerCustomer}
        onClose={() => setLedgerCustomer(null)}
        title={ledgerCustomer ? `Customer Ledger: ${ledgerCustomer.name}` : ''}
        subtitle={
          ledgerCustomer
            ? `Phone: ${ledgerCustomer.phone} | Outstanding Balance: ${formatCurrency(
                ledgerCustomer.currentBalance
              )}`
            : ''
        }
        maxWidth="3xl"
      >
        {ledgerCustomer && (
          <div className="space-y-4 text-xs">
            {/* Quick Ledger Summary */}
            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block">Credit Limit:</span>
                <span className="font-bold text-slate-800 font-mono">
                  {ledgerCustomer.creditLimit > 0
                    ? formatCurrency(ledgerCustomer.creditLimit)
                    : 'Uncapped'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Payment Terms:</span>
                <span className="font-semibold text-slate-800">
                  {ledgerCustomer.paymentTerms}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Current Balance:</span>
                <span
                  className={`font-bold font-mono text-sm ${
                    ledgerCustomer.currentBalance > 0 ? 'text-amber-600' : 'text-emerald-700'
                  }`}
                >
                  {formatCurrency(ledgerCustomer.currentBalance)}
                </span>
              </div>
            </div>

            {/* Invoices List */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2">Billed Sales Invoices</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2">Invoice #</th>
                      <th className="p-2">Date</th>
                      <th className="p-2 text-right">Grand Total</th>
                      <th className="p-2 text-right">Paid</th>
                      <th className="p-2 text-right">Due</th>
                      <th className="p-2 text-center">Status</th>
                      <th className="p-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {ledgerData.invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="p-2 font-bold text-blue-600">{inv.invoiceNumber}</td>
                        <td className="p-2 text-slate-500 font-sans">{formatDate(inv.date)}</td>
                        <td className="p-2 text-right">{formatCurrency(inv.grandTotal)}</td>
                        <td className="p-2 text-right text-emerald-700 font-medium">
                          {formatCurrency(inv.amountPaid)}
                        </td>
                        <td className="p-2 text-right font-bold text-amber-600">
                          {formatCurrency(inv.balanceDue)}
                        </td>
                        <td className="p-2 text-center font-sans">
                          <Badge
                            variant={
                              inv.paymentStatus === 'Paid'
                                ? 'success'
                                : inv.paymentStatus === 'Partially Paid'
                                ? 'warning'
                                : 'danger'
                            }
                          >
                            {inv.paymentStatus}
                          </Badge>
                        </td>
                        <td className="p-2 text-center">
                          <button
                            onClick={() => {
                              setLedgerCustomer(null);
                              setActiveInvoiceForPrint(inv);
                            }}
                            className="text-blue-600 hover:underline font-semibold font-sans text-[11px]"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payments List */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2">Payments Received from Customer</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2">Receipt #</th>
                      <th className="p-2">Date</th>
                      <th className="p-2">Mode</th>
                      <th className="p-2 text-right">Amount Received</th>
                      <th className="p-2">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {ledgerData.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="p-2 font-bold text-slate-800">{p.receiptNumber}</td>
                        <td className="p-2 text-slate-500 font-sans">{formatDate(p.date)}</td>
                        <td className="p-2 text-slate-600 font-sans">{p.paymentMethod}</td>
                        <td className="p-2 text-right text-emerald-700 font-bold">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="p-2 text-slate-500">{p.referenceNo || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Customer Modal */}
      <Modal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        title={editingCustomer ? `Edit Customer: ${editingCustomer.name}` : 'Add New Customer'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Customer / Entity Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Mandovi Marine Logistics LLP"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="10-digit mobile"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="account@company.com"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Billing Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Building, Street, Landmark"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">GSTIN (Optional)</label>
              <input
                type="text"
                value={formData.gstin}
                onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                placeholder="e.g. 30AAACN1234F1Z8"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Credit Limit (â‚¹)</label>
              <input
                type="number"
                min="0"
                value={formData.creditLimit}
                onChange={(e) =>
                  setFormData({ ...formData, creditLimit: parseFloat(e.target.value) || 0 })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Payment Terms</label>
              <select
                value={formData.paymentTerms}
                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Immediate">Immediate / Counter Sale</option>
                <option value="Net 15">Net 15 Days</option>
                <option value="Net 30">Net 30 Days</option>
                <option value="Net 60">Net 60 Days</option>
              </select>
            </div>

            {!editingCustomer && (
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Opening Balance Due (â‚¹)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.openingBalance}
                  onChange={(e) =>
                    setFormData({ ...formData, openingBalance: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddEditOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs"
            >
              {editingCustomer ? 'Update Customer' : 'Save Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Direct Customer Payment Modal */}
      <Modal
        isOpen={!!paymentCustomer}
        onClose={() => setPaymentCustomer(null)}
        title={`Receive Payment from ${paymentCustomer?.name}`}
        subtitle={`Current Ledger Due: ${formatCurrency(paymentCustomer?.currentBalance || 0)}`}
        maxWidth="md"
      >
        <form onSubmit={handleRecordPaymentSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Received Amount (â‚¹) *</label>
            <input
              type="number"
              step="0.01"
              max={paymentCustomer?.currentBalance}
              required
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
              className="w-full p-2.5 font-bold font-mono text-base border border-slate-300 rounded-lg bg-white text-emerald-700"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as any)}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
              <option value="Cheque">Cheque</option>
              <option value="Card">Debit / Credit Card</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Reference / UTR / Cheque No</label>
            <input
              type="text"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="e.g. UPI-UTR-90123"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPaymentCustomer(null)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 shadow-xs"
            >
              Record Payment Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteCustomer(deleteTargetId);
        }}
        title="Delete Customer Account"
        message="Are you sure you want to delete this customer? This action will be prevented if this customer has historical invoices."
        confirmLabel="Delete Customer"
        variant="danger"
      />
    </div>
  );
};
