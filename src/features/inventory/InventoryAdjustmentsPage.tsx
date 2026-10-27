'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { StockMovementType } from '../../types';
import { formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import {
  Layers,
  ArrowRightLeft,
  Sliders,
  History,
  Download,
  AlertTriangle,
  Plus,
  Minus,
  Check,
} from 'lucide-react';

export const InventoryAdjustmentsPage: React.FC = () => {
  const { products, movements, settings, addStockAdjustment, transferStock, addToast } = useApp();

  // Active Tab: 'audit' | 'adjust' | 'transfer'
  const [activeTab, setActiveTab] = useState<'audit' | 'adjust' | 'transfer'>('audit');

  // Filter Movements
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [searchMovement, setSearchMovement] = useState<string>('');

  // Manual Adjustment Form
  const [adjProductId, setAdjProductId] = useState<string>(products[0]?.id || '');
  const [adjDirection, setAdjDirection] = useState<'add' | 'reduce'>('reduce');
  const [adjQty, setAdjQty] = useState<number>(1);
  const [adjReasonType, setAdjReasonType] = useState<string>('Damaged / Defective Stock');
  const [adjCustomNotes, setAdjCustomNotes] = useState<string>('');

  // Warehouse Transfer Form
  const [transferProductId, setTransferProductId] = useState<string>(products[0]?.id || '');
  const [transferQty, setTransferQty] = useState<number>(1);
  const [fromWarehouse, setFromWarehouse] = useState<string>(settings.defaultWarehouses[0] || 'Main Warehouse - Bay A');
  const [toWarehouse, setToWarehouse] = useState<string>(settings.defaultWarehouses[2] || 'Front Store Billing Counter');
  const [transferNotes, setTransferNotes] = useState<string>('');

  const selectedAdjProduct = products.find((p) => p.id === adjProductId);
  const selectedTransferProduct = products.find((p) => p.id === transferProductId);

  // Filtered Movements
  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      const matchType = typeFilter === 'All' || m.type === typeFilter;
      const matchSearch =
        !searchMovement ||
        m.productName.toLowerCase().includes(searchMovement.toLowerCase()) ||
        m.sku.toLowerCase().includes(searchMovement.toLowerCase()) ||
        (m.referenceDoc && m.referenceDoc.toLowerCase().includes(searchMovement.toLowerCase()));
      return matchType && matchSearch;
    });
  }, [movements, typeFilter, searchMovement]);

  // Submit Manual Adjustment
  const handlePerformAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdjProduct) return;
    if (adjQty <= 0) {
      addToast('Quantity must be greater than 0', 'error');
      return;
    }

    const delta = adjDirection === 'add' ? adjQty : -adjQty;
    const finalReason = `${adjReasonType}${adjCustomNotes ? `: ${adjCustomNotes}` : ''}`;

    const ok = addStockAdjustment(selectedAdjProduct.id, delta, finalReason, selectedAdjProduct.location);
    if (ok) {
      setActiveTab('audit');
      setAdjQty(1);
      setAdjCustomNotes('');
    }
  };

  // Submit Warehouse Transfer
  const handlePerformTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTransferProduct) return;
    if (fromWarehouse === toWarehouse) {
      addToast('Source and destination warehouses cannot be the same.', 'warning');
      return;
    }
    if (transferQty <= 0) {
      addToast('Transfer quantity must be greater than 0', 'error');
      return;
    }

    const ok = transferStock(
      selectedTransferProduct.id,
      transferQty,
      fromWarehouse,
      toWarehouse,
      transferNotes
    );
    if (ok) {
      setActiveTab('audit');
      setTransferQty(1);
      setTransferNotes('');
    }
  };

  const handleExportMovements = () => {
    const rows = filteredMovements.map((m) => ({
      MovementID: m.id,
      Date: formatDate(m.date),
      Product: m.productName,
      SKU: m.sku,
      Type: m.type,
      Delta: m.quantityDelta,
      ResultingStock: m.resultingStock,
      Reason: m.reason,
      ReferenceDoc: m.referenceDoc || '',
      Location: m.location || '',
    }));
    exportToCsv(`Stock_Movement_Audit_${Date.now()}`, rows);
    addToast('Audit log exported to CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Inventory Adjustments & Stock Movement
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Log damage write-offs, physical count discrepancies, and track inter-store location transfers.
          </p>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'audit'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Stock Audit Log
          </button>
          <button
            onClick={() => setActiveTab('adjust')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'adjust'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            Manual Adjustment
          </button>
          <button
            onClick={() => setActiveTab('transfer')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'transfer'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Warehouse Transfer
          </button>
        </div>
      </div>

      {/* Tab 1: Audit Movements Table */}
      {activeTab === 'audit' && (
        <div className="space-y-3">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 flex-1 min-w-[280px]">
              <input
                type="text"
                value={searchMovement}
                onChange={(e) => setSearchMovement(e.target.value)}
                placeholder="Search audit trail by product, SKU or invoice #..."
                className="w-full pl-3 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
              >
                <option value="All">All Movement Types</option>
                <option value="Sale">Sale (Outflow)</option>
                <option value="Purchase">Purchase (Inflow)</option>
                <option value="Manual Adjustment">Manual Adjustment</option>
                <option value="Transfer">Inter-Warehouse Transfer</option>
                <option value="Sale Return">Sales Return Restock</option>
              </select>
            </div>

            <button
              onClick={handleExportMovements}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Audit CSV
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-2.5 px-4">Date & Time</th>
                    <th className="py-2.5 px-4">Product Details</th>
                    <th className="py-2.5 px-3">Movement Type</th>
                    <th className="py-2.5 px-3 text-right">Qty Change</th>
                    <th className="py-2.5 px-3 text-right">Resulting Stock</th>
                    <th className="py-2.5 px-4">Reason / Reference Doc</th>
                    <th className="py-2.5 px-3">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {formatDate(m.date)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{m.productName}</div>
                        <div className="text-[10px] text-slate-400 font-mono font-normal">{m.sku}</div>
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={
                            m.type === 'Purchase'
                              ? 'success'
                              : m.type === 'Sale'
                              ? 'info'
                              : m.type === 'Transfer'
                              ? 'purple'
                              : m.type === 'Manual Adjustment'
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {m.type}
                        </Badge>
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono font-bold ${
                          m.quantityDelta > 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900">
                        {m.resultingStock}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        <span>{m.reason}</span>
                        {m.referenceDoc && (
                          <span className="ml-1 text-slate-400 font-mono">[{m.referenceDoc}]</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px] truncate max-w-[120px]">
                        {m.location || 'Main Warehouse'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Manual Stock Adjustment Form */}
      {activeTab === 'adjust' && (
        <div className="max-w-2xl bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Record Stock Adjustment</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust stock for damaged, expired, found, or missing inventory with mandatory reason tagging.
            </p>
          </div>

          <form onSubmit={handlePerformAdjustment} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Select Product *</label>
              <select
                value={adjProductId}
                onChange={(e) => setAdjProductId(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) â€” Current Stock: {p.currentStock} {p.unit}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Direction</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjDirection('reduce')}
                    className={`py-2 rounded-lg font-semibold border flex items-center justify-center gap-1.5 ${
                      adjDirection === 'reduce'
                        ? 'bg-rose-50 text-rose-700 border-rose-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    <Minus className="h-3.5 w-3.5" /> Deduct Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjDirection('add')}
                    className={`py-2 rounded-lg font-semibold border flex items-center justify-center gap-1.5 ${
                      adjDirection === 'add'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Stock
                  </button>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Quantity *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjQty}
                  onChange={(e) => setAdjQty(parseInt(e.target.value) || 1)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Adjustment Reason *</label>
              <select
                value={adjReasonType}
                onChange={(e) => setAdjReasonType(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Damaged / Defective Stock">Damaged / Defective in Storage</option>
                <option value="Expired Product Write-off">Expired Shelf Life</option>
                <option value="Inventory Discrepancy (Missing)">Physical Count Discrepancy (Missing)</option>
                <option value="Inventory Discrepancy (Found Surplus)">Physical Count Discrepancy (Found Surplus)</option>
                <option value="Sample / Showroom Display">Sample / Counter Display Use</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Additional Notes</label>
              <input
                type="text"
                value={adjCustomNotes}
                onChange={(e) => setAdjCustomNotes(e.target.value)}
                placeholder="Optional explanation for internal audit..."
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            {selectedAdjProduct && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-500">Summary:</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  Stock for {selectedAdjProduct.name} will change from {selectedAdjProduct.currentStock} to{' '}
                  <span className="text-blue-600 font-bold">
                    {adjDirection === 'add'
                      ? selectedAdjProduct.currentStock + adjQty
                      : Math.max(0, selectedAdjProduct.currentStock - adjQty)}{' '}
                    {selectedAdjProduct.unit}
                  </span>
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-xs"
              >
                Apply Adjustment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: Warehouse Transfer Form */}
      {activeTab === 'transfer' && (
        <div className="max-w-2xl bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Transfer Stock Between Locations</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Move inventory between warehouse bays and the retail billing counter without altering total company stock.
            </p>
          </div>

          <form onSubmit={handlePerformTransfer} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Select Product *</label>
              <select
                value={transferProductId}
                onChange={(e) => setTransferProductId(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) â€” Available: {p.currentStock} {p.unit}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">From Location *</label>
                <select
                  value={fromWarehouse}
                  onChange={(e) => setFromWarehouse(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {settings.defaultWarehouses.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">To Location *</label>
                <select
                  value={toWarehouse}
                  onChange={(e) => setToWarehouse(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {settings.defaultWarehouses.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Transfer Quantity *</label>
              <input
                type="number"
                min="1"
                required
                value={transferQty}
                onChange={(e) => setTransferQty(parseInt(e.target.value) || 1)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Internal Reference / Notes</label>
              <input
                type="text"
                value={transferNotes}
                onChange={(e) => setTransferNotes(e.target.value)}
                placeholder="e.g. Counter morning restocking"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-xs"
              >
                Confirm Transfer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
