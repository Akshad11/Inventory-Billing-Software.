'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { PaymentTransaction, PaymentMethod, TransactionType } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Badge } from '../../components/ui/Badge';
import {
  CreditCard,
  Search,
  Filter,
  Download,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Layers,
  Banknote,
  Smartphone,
  Building,
} from 'lucide-react';

export const PaymentsPage: React.FC = () => {
  const { payments, addToast } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [methodFilter, setMethodFilter] = useState<string>('All');

  // Filtered Payments
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        !search ||
        p.receiptNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.partyName.toLowerCase().includes(search.toLowerCase()) ||
        (p.referenceNo && p.referenceNo.toLowerCase().includes(search.toLowerCase())) ||
        (p.referenceDocNumber && p.referenceDocNumber.toLowerCase().includes(search.toLowerCase()));

      const matchType = typeFilter === 'All' || p.type === typeFilter;
      const matchMethod = methodFilter === 'All' || p.paymentMethod === methodFilter;

      return matchSearch && matchType && matchMethod;
    });
  }, [payments, search, typeFilter, methodFilter]);

  // Financial reconciliation totals
  const totalInflow = useMemo(() => {
    return payments
      .filter((p) => p.type === 'Customer Receipt')
      .reduce((sum, p) => sum + p.amount, 0);
  }, [payments]);

  const totalOutflow = useMemo(() => {
    return payments
      .filter((p) => p.type === 'Supplier Payment' || p.type === 'Customer Refund')
      .reduce((sum, p) => sum + p.amount, 0);
  }, [payments]);

  const netCashFlow = totalInflow - totalOutflow;

  // Breakdown by method
  const methodStats = useMemo(() => {
    const map: Record<string, number> = {};
    payments.forEach((p) => {
      map[p.paymentMethod] = (map[p.paymentMethod] || 0) + p.amount;
    });
    return map;
  }, [payments]);

  const handleExportCsv = () => {
    const rows = filteredPayments.map((p) => ({
      ReceiptNumber: p.receiptNumber,
      Date: formatDate(p.date),
      Type: p.type,
      PartyName: p.partyName,
      Amount: p.amount,
      Method: p.paymentMethod,
      ReferenceNo: p.referenceNo || '',
      LinkedDoc: p.referenceDocNumber || '',
      Notes: p.notes || '',
    }));
    exportToCsv(`Payment_Transactions_${Date.now()}`, rows);
    addToast('Payment transactions exported to CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Payments Ledger & Cash Reconciliation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Unified transaction audit of customer receipts, supplier disbursements, refunds, and bank reconciliations.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 self-start sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Financial Reconciliation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
              Total Inflows (Receipts)
            </span>
            <div className="text-lg font-bold text-emerald-700 font-mono mt-1">
              +{formatCurrency(totalInflow)}
            </div>
            <div className="text-[11px] text-emerald-600 font-medium mt-0.5">Customer payments & receipts</div>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <ArrowDownLeft className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
              Total Outflows (Disbursements)
            </span>
            <div className="text-lg font-bold text-rose-700 font-mono mt-1">
              -{formatCurrency(totalOutflow)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Supplier settlements & refunds</div>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-50 text-rose-600">
            <ArrowUpRight className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
              Net Reconciled Cash Position
            </span>
            <div
              className={`text-lg font-bold font-mono mt-1 ${
                netCashFlow >= 0 ? 'text-blue-700' : 'text-rose-700'
              }`}
            >
              {formatCurrency(netCashFlow)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Simulated demo liquidity balance</div>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt #, party name, or UTR/cheque #..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="All">All Transaction Types</option>
            <option value="Customer Receipt">Customer Receipt (+)</option>
            <option value="Supplier Payment">Supplier Payment (-)</option>
            <option value="Customer Refund">Customer Refund (-)</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="All">All Modes</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Card">Debit / Credit Card</option>
            <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
          </select>
        </div>

        <span className="text-slate-500">{filteredPayments.length} transactions</span>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Receipt / Ref #</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Transaction Type</th>
                <th className="py-2.5 px-4">Party Name</th>
                <th className="py-2.5 px-3">Payment Mode</th>
                <th className="py-2.5 px-3">Bank UTR / Auth</th>
                <th className="py-2.5 px-3">Linked Doc</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((p) => {
                const isInflow = p.type === 'Customer Receipt';

                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3 px-3 text-slate-500 font-sans">{formatDate(p.date)}</td>
                    <td className="py-3 px-3">
                      <Badge variant={isInflow ? 'success' : 'danger'}>
                        {isInflow ? '+ Inflow' : '- Outflow'} ({p.type})
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{p.partyName}</td>
                    <td className="py-3 px-3 text-slate-700 font-medium">{p.paymentMethod}</td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                      {p.referenceNo || '-'}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-blue-600 font-semibold">
                      {p.referenceDocNumber || '-'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-bold ${
                        isInflow ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isInflow ? '+' : '-'}
                      {formatCurrency(p.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
