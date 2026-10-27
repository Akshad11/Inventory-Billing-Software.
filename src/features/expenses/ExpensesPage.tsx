'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Expense, ExpenseCategory, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Download,
  Edit,
  Trash2,
  DollarSign,
  PieChart as PieIcon,
  TrendingDown,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

export const ExpensesPage: React.FC = () => {
  const { expenses, addExpense, updateExpense, deleteExpense, addToast } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    date: '',
    category: 'Rent' as ExpenseCategory,
    description: '',
    amount: 1000,
    paymentMethod: 'Bank Transfer' as PaymentMethod,
    referenceNumber: '',
    notes: '',
  });

  const categories: ExpenseCategory[] = [
    'Rent',
    'Electricity & Water',
    'Staff Salary',
    'Packaging',
    'Logistics',
    'Maintenance',
    'Marketing',
    'Office Supplies',
    'Software & Subscriptions',
    'Miscellaneous',
  ];

  // Filtered Expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const matchSearch =
        !search ||
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.expenseNumber.toLowerCase().includes(search.toLowerCase()) ||
        (e.referenceNumber && e.referenceNumber.toLowerCase().includes(search.toLowerCase()));

      const matchCategory = categoryFilter === 'All' || e.category === categoryFilter;

      return matchSearch && matchCategory;
    });
  }, [expenses, search, categoryFilter]);

  const totalExpenseAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Category distribution for Pie Chart
  const categoryStats = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    const colors = [
      '#2563eb',
      '#10b981',
      '#f59e0b',
      '#ef4444',
      '#8b5cf6',
      '#ec4899',
      '#06b6d4',
      '#84cc16',
      '#64748b',
      '#d97706',
    ];
    return Object.entries(map).map(([name, value], idx) => ({
      name,
      value,
      color: colors[idx % colors.length],
    }));
  }, [expenses]);

  // Open Add
  const handleOpenAdd = () => {
    setEditingExpense(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      category: 'Rent',
      description: '',
      amount: 1500,
      paymentMethod: 'Bank Transfer',
      referenceNumber: '',
      notes: '',
    });
    setIsAddEditOpen(true);
  };

  // Open Edit
  const handleOpenEdit = (e: Expense) => {
    setEditingExpense(e);
    setFormData({
      date: e.date.split('T')[0],
      category: e.category,
      description: e.description,
      amount: e.amount,
      paymentMethod: e.paymentMethod,
      referenceNumber: e.referenceNumber || '',
      notes: e.notes || '',
    });
    setIsAddEditOpen(true);
  };

  // Submit Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.description.trim()) {
      addToast('Description is required', 'error');
      return;
    }
    if (formData.amount <= 0) {
      addToast('Amount must be greater than 0', 'error');
      return;
    }

    if (editingExpense) {
      updateExpense(editingExpense.id, {
        ...formData,
        date: new Date(formData.date).toISOString(),
        amount: Number(formData.amount),
      });
    } else {
      addExpense({
        ...formData,
        date: new Date(formData.date).toISOString(),
        amount: Number(formData.amount),
      });
    }

    setIsAddEditOpen(false);
  };

  const handleExportCsv = () => {
    const rows = filteredExpenses.map((e) => ({
      ExpenseNumber: e.expenseNumber,
      Date: formatDate(e.date),
      Category: e.category,
      Description: e.description,
      Amount: e.amount,
      PaymentMethod: e.paymentMethod,
      Reference: e.referenceNumber || '',
      Notes: e.notes || '',
    }));
    exportToCsv(`Operating_Expenses_${Date.now()}`, rows);
    addToast('Expenses exported to CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Operating Expenses & Overhead Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track business utilities, monthly warehouse rent, packaging consumables, salaries, and store maintenance.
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
            Record Expense
          </button>
        </div>
      </div>

      {/* Aggregate Cards & Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
              Total Recorded Operating Expenses
            </span>
            <div className="text-2xl font-bold text-slate-900 font-mono mt-1">
              {formatCurrency(totalExpenseAmount)}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Kept strictly separate from Cost of Goods Sold (COGS) to preserve genuine gross margins.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600">
            <TrendingDown className="h-4 w-4 text-rose-500" />
            <span>{expenses.length} overhead vouchers logged</span>
          </div>
        </div>

        {/* Category Pie Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center gap-6">
          <div className="h-44 w-44 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={68}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {categoryStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => formatCurrency(Number(val))} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex-1 grid grid-cols-2 gap-2 text-xs w-full">
            {categoryStats.slice(0, 6).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-1.5 rounded bg-slate-50">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 truncate">{item.name}</span>
                </div>
                <span className="font-semibold text-slate-900 font-mono pl-1">
                  {formatCurrency(item.value)}
                </span>
              </div>
            ))}
          </div>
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
              placeholder="Search expenses by description or ref #..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <span className="text-slate-500">{filteredExpenses.length} expenses listed</span>
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Voucher #</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-3">Payment Method</th>
                <th className="py-2.5 px-3">Reference #</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                    {e.expenseNumber}
                  </td>
                  <td className="py-3 px-3 text-slate-500 font-sans">{formatDate(e.date)}</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-700">
                      {e.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800 max-w-sm truncate">
                    {e.description}
                  </td>
                  <td className="py-3 px-3 text-slate-600 font-medium">{e.paymentMethod}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                    {e.referenceNumber || '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-700">
                    {formatCurrency(e.amount)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(e)}
                        title="Edit Expense"
                        aria-label={`Edit expense ${e.expenseNumber}`}
                        className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTargetId(e.id)}
                        title="Delete Expense"
                        aria-label={`Delete expense ${e.expenseNumber}`}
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

      {/* Add / Edit Expense Modal */}
      <Modal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        title={editingExpense ? `Edit Expense: ${editingExpense.expenseNumber}` : 'Record New Expense'}
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Expense Description *</label>
            <input
              type="text"
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="e.g. Monthly electricity bill for warehouse"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Amount (â‚¹) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Date</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
              <select
                value={formData.paymentMethod}
                onChange={(e) =>
                  setFormData({ ...formData, paymentMethod: e.target.value as any })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium"
              >
                <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Debit / Credit Card</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Reference / Voucher Number</label>
            <input
              type="text"
              value={formData.referenceNumber}
              onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
              placeholder="e.g. EBILL-99120"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Notes</label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Optional notes..."
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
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
              {editingExpense ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteExpense(deleteTargetId);
        }}
        title="Delete Expense Record"
        message="Are you sure you want to delete this expense record?"
        confirmLabel="Delete Expense"
        variant="danger"
      />
    </div>
  );
};
