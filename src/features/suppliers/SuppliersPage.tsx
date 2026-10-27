'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Supplier, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import {
  Building2,
  Plus,
  Search,
  Download,
  CreditCard,
  Edit,
  Trash2,
  BookOpen,
  Truck,
} from 'lucide-react';

export const SuppliersPage: React.FC = () => {
  const {
    suppliers,
    purchases,
    payments,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    recordSupplierPayment,
    addToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [payableFilter, setPayableFilter] = useState<'All' | 'due' | 'zero'>('All');

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [ledgerSupplier, setLedgerSupplier] = useState<Supplier | null>(null);
  const [paymentSupplier, setPaymentSupplier] = useState<Supplier | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Payment Form
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>('Bank Transfer');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    companyName: '',
    phone: '',
    email: '',
    address: '',
    city: 'Panaji',
    state: 'Goa',
    gstin: '',
    paymentTerms: 'Net 30',
    openingBalance: 0,
    status: 'active' as Supplier['status'],
  });

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      const matchSearch =
        !search ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.companyName.toLowerCase().includes(search.toLowerCase()) ||
        s.phone.includes(search) ||
        s.gstin.toLowerCase().includes(search.toLowerCase());

      let matchPayable = true;
      if (payableFilter === 'due') matchPayable = s.currentBalance > 0;
      else if (payableFilter === 'zero') matchPayable = s.currentBalance <= 0;

      return matchSearch && matchPayable;
    });
  }, [suppliers, search, payableFilter]);

  // Aggregate stats
  const totalPayables = suppliers.reduce((sum, s) => sum + Math.max(0, s.currentBalance), 0);
  const vendorsWithPayables = suppliers.filter((s) => s.currentBalance > 0).length;

  // Open Add
  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormData({
      name: '',
      companyName: '',
      phone: '',
      email: '',
      address: '',
      city: 'Panaji',
      state: 'Goa',
      gstin: '30AAACG0000Z1Z1',
      paymentTerms: 'Net 30',
      openingBalance: 0,
      status: 'active',
    });
    setIsAddEditOpen(true);
  };

  // Open Edit
  const handleOpenEdit = (s: Supplier) => {
    setEditingSupplier(s);
    setFormData({
      name: s.name,
      companyName: s.companyName,
      phone: s.phone,
      email: s.email,
      address: s.address,
      city: s.city,
      state: s.state,
      gstin: s.gstin,
      paymentTerms: s.paymentTerms,
      openingBalance: s.openingBalance,
      status: s.status,
    });
    setIsAddEditOpen(true);
  };

  // Submit Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      addToast('Supplier contact name is required', 'error');
      return;
    }

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, {
        ...formData,
      });
    } else {
      addSupplier({
        ...formData,
        openingBalance: Number(formData.openingBalance),
      });
    }

    setIsAddEditOpen(false);
  };

  // Open Payment modal
  const openPaymentModal = (s: Supplier) => {
    setPaymentSupplier(s);
    setPaymentAmount(s.currentBalance);
    setPaymentMode('Bank Transfer');
    setPaymentRef('');
    setPaymentNotes('');
  };

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentSupplier || paymentAmount <= 0) return;

    recordSupplierPayment(
      paymentSupplier.id,
      paymentAmount,
      paymentMode,
      paymentRef,
      paymentNotes
    );
    setPaymentSupplier(null);
  };

  // Export CSV
  const handleExportCsv = () => {
    const rows = filteredSuppliers.map((s) => ({
      SupplierID: s.id,
      Name: s.name,
      CompanyName: s.companyName,
      Phone: s.phone,
      Email: s.email,
      City: s.city,
      GSTIN: s.gstin,
      PaymentTerms: s.paymentTerms,
      OutstandingPayable: s.currentBalance,
      Status: s.status,
    }));
    exportToCsv(`Suppliers_${Date.now()}`, rows);
    addToast('Suppliers exported to CSV.', 'success');
  };

  // Supplier Ledger Data
  const ledgerData = useMemo(() => {
    if (!ledgerSupplier) return { orders: [], payments: [] };
    const supPOs = purchases.filter((p) => p.supplierId === ledgerSupplier.id);
    const supPayments = payments.filter((p) => p.partyId === ledgerSupplier.id);
    return { orders: supPOs, payments: supPayments };
  }, [ledgerSupplier, purchases, payments]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Suppliers & Vendor Accounts
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage distributor directories, purchase order histories, vendor ledgers, and outgoing supplier payments.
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
            Add Supplier
          </button>
        </div>
      </div>

      {/* Aggregate Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Total Outstanding Vendor Payables
          </span>
          <div className="text-lg font-bold text-indigo-700 font-mono mt-1">
            {formatCurrency(totalPayables)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {vendorsWithPayables} suppliers pending disbursement
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Active Supplier Partners
          </span>
          <div className="text-lg font-bold text-slate-900 font-mono mt-1">
            {suppliers.length} Vendors
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Distributors, Wholesalers & Mills</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Procurement Health
          </span>
          <div className="text-sm font-semibold text-emerald-700 mt-1">
            All vendor credit lines in good standing
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Average payment term: Net 30</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by supplier name, company or GSTIN..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>

          <select
            value={payableFilter}
            onChange={(e) => setPayableFilter(e.target.value as any)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="All">All Suppliers</option>
            <option value="due">Vendors with Pending Payables</option>
            <option value="zero">Cleared Balance</option>
          </select>
        </div>

        <span className="text-slate-500">{filteredSuppliers.length} suppliers listed</span>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Supplier / Firm Name</th>
                <th className="py-2.5 px-3">Contact</th>
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3">GSTIN</th>
                <th className="py-2.5 px-3">Payment Terms</th>
                <th className="py-2.5 px-4 text-right">Outstanding Payable</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSuppliers.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    <div>{s.companyName || s.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono font-normal">
                      Attn: {s.name} ({s.id})
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    <div>{s.phone}</div>
                    <div className="text-[10px] text-slate-400 truncate max-w-[140px]">{s.email}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    {s.city}, {s.state}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-800 font-medium">
                    {s.gstin}
                  </td>
                  <td className="py-3 px-3 text-slate-700">{s.paymentTerms}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold">
                    {s.currentBalance > 0 ? (
                      <span className="text-indigo-700 font-bold">{formatCurrency(s.currentBalance)}</span>
                    ) : (
                      <span className="text-slate-400">â‚¹0.00</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <Badge variant={s.status === 'active' ? 'success' : 'neutral'}>
                      {s.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setLedgerSupplier(s)}
                        title="View Vendor Ledger & Orders"
                        aria-label={`View ledger for ${s.name}`}
                        className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                      >
                        <BookOpen className="h-4 w-4" />
                      </button>

                      {s.currentBalance > 0 && (
                        <button
                          onClick={() => openPaymentModal(s)}
                          title="Record Supplier Payment"
                          aria-label={`Record payment to ${s.name}`}
                          className="p-1 rounded text-emerald-600 hover:bg-emerald-50"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                      )}

                      <button
                        onClick={() => handleOpenEdit(s)}
                        title="Edit Supplier"
                        aria-label={`Edit ${s.name}`}
                        className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                      >
                        <Edit className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => setDeleteTargetId(s.id)}
                        title="Delete Supplier"
                        aria-label={`Delete ${s.name}`}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supplier Ledger Modal */}
      <Modal
        isOpen={!!ledgerSupplier}
        onClose={() => setLedgerSupplier(null)}
        title={ledgerSupplier ? `Supplier Ledger: ${ledgerSupplier.companyName || ledgerSupplier.name}` : ''}
        subtitle={
          ledgerSupplier
            ? `GSTIN: ${ledgerSupplier.gstin} | Outstanding Payable: ${formatCurrency(
                ledgerSupplier.currentBalance
              )}`
            : ''
        }
        maxWidth="3xl"
      >
        {ledgerSupplier && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block">Payment Terms:</span>
                <span className="font-semibold text-slate-800">{ledgerSupplier.paymentTerms}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Phone / Contact:</span>
                <span className="font-semibold text-slate-800">{ledgerSupplier.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Current Balance Payable:</span>
                <span className="font-bold font-mono text-sm text-indigo-700">
                  {formatCurrency(ledgerSupplier.currentBalance)}
                </span>
              </div>
            </div>

            {/* Orders list */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2">Purchase Orders & Shipments</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2">PO #</th>
                      <th className="p-2">Date</th>
                      <th className="p-2 text-right">Grand Total</th>
                      <th className="p-2 text-right">Paid</th>
                      <th className="p-2 text-right">Due</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {ledgerData.orders.map((po) => (
                      <tr key={po.id}>
                        <td className="p-2 font-bold text-blue-600">{po.poNumber}</td>
                        <td className="p-2 text-slate-500 font-sans">{formatDate(po.date)}</td>
                        <td className="p-2 text-right">{formatCurrency(po.grandTotal)}</td>
                        <td className="p-2 text-right text-emerald-700 font-medium">
                          {formatCurrency(po.amountPaid)}
                        </td>
                        <td className="p-2 text-right font-bold text-indigo-700">
                          {formatCurrency(po.balanceDue)}
                        </td>
                        <td className="p-2 text-center font-sans">
                          <Badge variant={po.status === 'Received' ? 'success' : 'warning'}>
                            {po.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payments list */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2">Payments Made to Supplier</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2">Payment Ref #</th>
                      <th className="p-2">Date</th>
                      <th className="p-2">Mode</th>
                      <th className="p-2 text-right">Amount Paid</th>
                      <th className="p-2">Bank Reference</th>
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

      {/* Add / Edit Supplier Modal */}
      <Modal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        title={editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : 'Add New Supplier'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Company / Firm Name</label>
            <input
              type="text"
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
              placeholder="e.g. Western Digital Storage Distributors"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Contact Person *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Manager name"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">GSTIN *</label>
              <input
                type="text"
                required
                value={formData.gstin}
                onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Address & Location</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Industrial estate, plot, city"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Payment Terms</label>
              <select
                value={formData.paymentTerms}
                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Net 15">Net 15 Days</option>
                <option value="Net 30">Net 30 Days</option>
                <option value="Net 45">Net 45 Days</option>
                <option value="Advance">Immediate / Advance</option>
              </select>
            </div>

            {!editingSupplier && (
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Opening Payable Due (â‚¹)</label>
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
              {editingSupplier ? 'Update Supplier' : 'Save Supplier'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Direct Supplier Payment Modal */}
      <Modal
        isOpen={!!paymentSupplier}
        onClose={() => setPaymentSupplier(null)}
        title={`Disburse Payment to ${paymentSupplier?.name}`}
        subtitle={`Outstanding Payable: ${formatCurrency(paymentSupplier?.currentBalance || 0)}`}
        maxWidth="md"
      >
        <form onSubmit={handleRecordPaymentSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Amount (â‚¹) *</label>
            <input
              type="number"
              step="0.01"
              max={paymentSupplier?.currentBalance}
              required
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
              className="w-full p-2.5 font-bold font-mono text-base border border-slate-300 rounded-lg bg-white text-indigo-700"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as any)}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
              <option value="UPI">UPI</option>
              <option value="Cheque">Cheque</option>
              <option value="Cash">Cash</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Bank Reference / UTR Number</label>
            <input
              type="text"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="e.g. IMPS-SBI-991283"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPaymentSupplier(null)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-xs"
            >
              Record Outgoing Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteSupplier(deleteTargetId);
        }}
        title="Delete Supplier Account"
        message="Are you sure you want to delete this supplier? This action will be guarded if this supplier has historical purchase orders."
        confirmLabel="Delete Supplier"
        variant="danger"
      />
    </div>
  );
};
