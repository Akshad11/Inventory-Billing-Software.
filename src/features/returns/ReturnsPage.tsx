'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { SalesInvoice, ReturnItem, SalesReturn } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import {
  RotateCcw,
  Search,
  Plus,
  Download,
  AlertCircle,
  CheckCircle2,
  FileText,
  Printer,
  PackageCheck,
  PackageX,
} from 'lucide-react';

export const ReturnsPage: React.FC = () => {
  const { invoices, returns, processSalesReturn, settings, addToast } = useApp();

  const [search, setSearch] = useState('');
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');

  // Return Form State
  const [returnItemsState, setReturnItemsState] = useState<
    {
      productId: string;
      productName: string;
      unit: string;
      unitPrice: number;
      maxQty: number;
      returnQty: number;
      condition: 'Restockable' | 'Damaged/Defective';
    }[]
  >([]);

  const [refundType, setRefundType] = useState<'Store Credit / Credit Note' | 'Cash Refund' | 'Bank Refund'>(
    'Store Credit / Credit Note'
  );
  const [returnReason, setReturnReason] = useState<
    'Defective' | 'Wrong Item' | 'Customer Changed Mind' | 'Expired' | 'Damaged in Transit'
  >('Customer Changed Mind');
  const [returnNotes, setReturnNotes] = useState('');

  // Selected invoice for processing
  const selectedInvoice = useMemo(
    () => invoices.find((i) => i.id === selectedInvoiceId),
    [invoices, selectedInvoiceId]
  );

  // When selected invoice changes, initialize return items state
  const handleSelectInvoiceToReturn = (invId: string) => {
    setSelectedInvoiceId(invId);
    const inv = invoices.find((i) => i.id === invId);
    if (!inv) return;

    // Check past returns for this invoice to calculate max allowable returned quantities
    const pastReturns = returns.filter((r) => r.invoiceId === inv.id);

    const items = inv.items.map((item) => {
      const alreadyReturned = pastReturns.reduce((sum, r) => {
        const matching = r.items.find((ri) => ri.productId === item.productId);
        return sum + (matching ? matching.quantity : 0);
      }, 0);

      const remainingAvailableToReturn = Math.max(0, item.quantity - alreadyReturned);

      return {
        productId: item.productId,
        productName: item.productName,
        unit: item.unit,
        unitPrice: item.unitPrice,
        maxQty: remainingAvailableToReturn,
        returnQty: 0,
        condition: 'Restockable' as const,
      };
    });

    setReturnItemsState(items);
  };

  // Calculate total refund amount
  const calculatedRefundTotal = useMemo(() => {
    return returnItemsState.reduce((sum, it) => sum + it.returnQty * it.unitPrice, 0);
  }, [returnItemsState]);

  // Handle Return Submission
  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const itemsToReturn: ReturnItem[] = returnItemsState
      .filter((it) => it.returnQty > 0)
      .map((it) => ({
        productId: it.productId,
        productName: it.productName,
        unit: it.unit,
        quantity: it.returnQty,
        unitPrice: it.unitPrice,
        refundAmount: it.returnQty * it.unitPrice,
        condition: it.condition,
      }));

    if (itemsToReturn.length === 0) {
      addToast('Please enter return quantities greater than 0 for at least one item.', 'warning');
      return;
    }

    processSalesReturn(
      selectedInvoice.id,
      itemsToReturn,
      calculatedRefundTotal,
      refundType,
      returnReason,
      returnNotes
    );

    setIsProcessModalOpen(false);
    setSelectedInvoiceId('');
    setReturnItemsState([]);
  };

  // Filtered Returns history
  const filteredReturns = useMemo(() => {
    return returns.filter((r) => {
      return (
        !search ||
        r.returnNumber.toLowerCase().includes(search.toLowerCase()) ||
        r.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        r.customerName.toLowerCase().includes(search.toLowerCase())
      );
    });
  }, [returns, search]);

  const totalRefundsProcessed = returns.reduce((sum, r) => sum + r.totalRefundAmount, 0);

  const handleExportCsv = () => {
    const rows = filteredReturns.map((r) => ({
      ReturnNumber: r.returnNumber,
      InvoiceNumber: r.invoiceNumber,
      Date: formatDate(r.date),
      Customer: r.customerName,
      RefundAmount: r.totalRefundAmount,
      RefundType: r.refundType,
      Reason: r.reason,
      Notes: r.notes || '',
    }));
    exportToCsv(`Sales_Returns_${Date.now()}`, rows);
    addToast('Returns exported to CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Sales Returns, Refunds & Credit Notes
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Process customer item returns with stock restock rules, reason tags, and automated credit note adjustments.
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
            onClick={() => {
              const eligible = invoices.find((i) => i.paymentStatus !== 'Cancelled');
              if (eligible) handleSelectInvoiceToReturn(eligible.id);
              setIsProcessModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Process New Return
          </button>
        </div>
      </div>

      {/* Aggregate Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Total Returned Value
          </span>
          <div className="text-lg font-bold text-slate-900 font-mono mt-1">
            {formatCurrency(totalRefundsProcessed)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{returns.length} return events processed</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Restocked Units
          </span>
          <div className="text-lg font-bold text-emerald-700 font-mono mt-1">
            {returns.reduce((sum, r) => {
              return (
                sum +
                r.items
                  .filter((i) => i.condition === 'Restockable')
                  .reduce((iSum, i) => iSum + i.quantity, 0)
              );
            }, 0)}{' '}
            Items
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-0.5">Safely restored to sellable inventory</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Damaged Write-offs
          </span>
          <div className="text-lg font-bold text-rose-600 font-mono mt-1">
            {returns.reduce((sum, r) => {
              return (
                sum +
                r.items
                  .filter((i) => i.condition === 'Damaged/Defective')
                  .reduce((iSum, i) => iSum + i.quantity, 0)
              );
            }, 0)}{' '}
            Items
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Written off (not restocked)</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search return #, original invoice # or customer..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
          />
        </div>

        <span className="text-slate-500">{filteredReturns.length} return records</span>
      </div>

      {/* Returns History Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Credit Note #</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Invoice Ref</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-3">Return Reason</th>
                <th className="py-2.5 px-3">Refund Settlement</th>
                <th className="py-2.5 px-4 text-right">Refund Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReturns.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                    {r.returnNumber}
                  </td>
                  <td className="py-3 px-3 text-slate-500">{formatDate(r.date)}</td>
                  <td className="py-3 px-3 font-mono text-blue-600 font-semibold">
                    {r.invoiceNumber}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{r.customerName}</td>
                  <td className="py-3 px-3 text-slate-700">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium">
                      {r.reason}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{r.refundType}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-700">
                    {formatCurrency(r.totalRefundAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Process Return Modal */}
      <Modal
        isOpen={isProcessModalOpen}
        onClose={() => setIsProcessModalOpen(false)}
        title="Process Sales Return & Credit Note"
        subtitle="Validate returned item quantities against the original bill to maintain stock integrity"
        maxWidth="3xl"
      >
        <form onSubmit={handleSubmitReturn} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Select Completed Sales Invoice *
            </label>
            <select
              value={selectedInvoiceId}
              onChange={(e) => handleSelectInvoiceToReturn(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              {invoices
                .filter((inv) => inv.paymentStatus !== 'Cancelled')
                .map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} â€” {inv.customerName} ({formatDate(inv.date)}) [Total: â‚¹{inv.grandTotal}]
                  </option>
                ))}
            </select>
          </div>

          {selectedInvoice && (
            <div className="space-y-3">
              <span className="font-bold text-slate-800 block">
                Invoice Products (Specify Return Quantities):
              </span>

              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                {returnItemsState.map((it, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 flex items-center justify-between gap-3 text-xs">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{it.productName}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        Rate: {formatCurrency(it.unitPrice)} | Eligible: {it.maxQty} {it.unit}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div>
                        <label className="text-[10px] text-slate-500 block">Return Qty</label>
                        <input
                          type="number"
                          min="0"
                          max={it.maxQty}
                          value={it.returnQty}
                          onChange={(e) => {
                            const val = Math.min(it.maxQty, Math.max(0, parseInt(e.target.value) || 0));
                            setReturnItemsState((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, returnQty: val } : item))
                            );
                          }}
                          className="w-16 p-1 border border-slate-300 rounded font-mono font-bold bg-white text-center"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-500 block">Condition</label>
                        <select
                          value={it.condition}
                          onChange={(e) => {
                            const val = e.target.value as any;
                            setReturnItemsState((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, condition: val } : item))
                            );
                          }}
                          className="p-1 border border-slate-300 rounded bg-white text-[11px]"
                        >
                          <option value="Restockable">Restockable (Put back on shelf)</option>
                          <option value="Damaged/Defective">Damaged / Defective (Write-off)</option>
                        </select>
                      </div>

                      <div className="w-20 text-right font-bold text-slate-900 font-mono pt-3">
                        {formatCurrency(it.returnQty * it.unitPrice)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Return Reason *</label>
                  <select
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value as any)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Customer Changed Mind">Customer Changed Mind</option>
                    <option value="Defective">Defective / Manufacturing Issue</option>
                    <option value="Wrong Item">Wrong Item Dispatched</option>
                    <option value="Damaged in Transit">Damaged in Transit</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Refund Settlement *</label>
                  <select
                    value={refundType}
                    onChange={(e) => setRefundType(e.target.value as any)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    <option value="Store Credit / Credit Note">Store Credit / Credit Note (Account)</option>
                    <option value="Cash Refund">Instant Cash Refund</option>
                    <option value="Bank Refund">Bank Transfer / UPI Reversal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Return Notes</label>
                <input
                  type="text"
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Optional notes for credit note document..."
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex justify-between items-center font-bold font-mono text-sm">
                <span>Calculated Refund Total:</span>
                <span className="text-rose-700">{formatCurrency(calculatedRefundTotal)}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsProcessModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={calculatedRefundTotal <= 0}
              className="px-5 py-2 bg-blue-600 disabled:opacity-40 text-white font-bold rounded-lg hover:bg-blue-700 shadow-xs"
            >
              Confirm Return & Credit Note
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
