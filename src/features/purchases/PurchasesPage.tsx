'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { PurchaseOrder, PurchaseItem, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import {
  Truck,
  Plus,
  Search,
  Filter,
  Download,
  PackageCheck,
  CreditCard,
  Ban,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';

export const PurchasesPage: React.FC = () => {
  const {
    purchases,
    suppliers,
    products,
    createPurchaseOrder,
    receivePurchase,
    cancelPurchaseOrder,
    recordPurchasePayment,
    addToast,
  } = useApp();

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [supplierFilter, setSupplierFilter] = useState('All');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [viewingPO, setViewingPO] = useState<PurchaseOrder | null>(null);
  const [paymentPO, setPaymentPO] = useState<PurchaseOrder | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  // Payment Form state
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [paymentRef, setPaymentRef] = useState<string>('');

  // Create PO Form State
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id || '');
  const [expectedDate, setExpectedDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().split('T')[0];
  });
  const [poStatus, setPoStatus] = useState<'Draft' | 'Ordered' | 'Received'>('Ordered');
  const [freightCharges, setFreightCharges] = useState<number>(0);
  const [discountTotal, setDiscountTotal] = useState<number>(0);
  const [poNotes, setPoNotes] = useState<string>('');

  // PO Line Items
  const [poItems, setPoItems] = useState<
    { productId: string; quantity: number; unitCost: number }[]
  >([{ productId: products[0]?.id || '', quantity: 10, unitCost: products[0]?.purchasePrice || 100 }]);

  // Filtered Purchases
  const filteredPurchases = useMemo(() => {
    return purchases.filter((po) => {
      const matchSearch =
        !search ||
        po.poNumber.toLowerCase().includes(search.toLowerCase()) ||
        po.supplierName.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'All' || po.status === statusFilter;
      const matchSupplier = supplierFilter === 'All' || po.supplierId === supplierFilter;
      return matchSearch && matchStatus && matchSupplier;
    });
  }, [purchases, search, statusFilter, supplierFilter]);

  // Aggregate stats
  const totalPurchasesAmount = filteredPurchases.reduce((sum, p) => sum + p.grandTotal, 0);
  const totalPaidToSuppliers = filteredPurchases.reduce((sum, p) => sum + p.amountPaid, 0);
  const totalPayableDue = filteredPurchases.reduce((sum, p) => sum + p.balanceDue, 0);

  // Add Item to PO Form
  const handleAddPoItemRow = () => {
    const firstProd = products[0];
    setPoItems((prev) => [
      ...prev,
      { productId: firstProd?.id || '', quantity: 10, unitCost: firstProd?.purchasePrice || 100 },
    ]);
  };

  const handleRemovePoItemRow = (index: number) => {
    if (poItems.length === 1) return;
    setPoItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdatePoItemRow = (
    index: number,
    field: 'productId' | 'quantity' | 'unitCost',
    val: any
  ) => {
    setPoItems((prev) => {
      const copy = [...prev];
      if (field === 'productId') {
        const prod = products.find((p) => p.id === val);
        copy[index] = {
          ...copy[index],
          productId: val,
          unitCost: prod ? prod.purchasePrice : copy[index].unitCost,
        };
      } else {
        copy[index] = {
          ...copy[index],
          [field]: val,
        };
      }
      return copy;
    });
  };

  // Submit PO
  const handleCreatePOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === selectedSupplierId);
    if (!sup) {
      addToast('Please select a supplier', 'error');
      return;
    }

    let subtotal = 0;
    let taxTotal = 0;

    const fullItems: PurchaseItem[] = poItems.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      const gross = item.quantity * item.unitCost;
      const taxRate = prod?.taxRate || 18;
      const tax = (gross * taxRate) / 100;
      subtotal += gross;
      taxTotal += tax;

      return {
        productId: item.productId,
        sku: prod?.sku || 'SKU',
        productName: prod?.name || 'Product',
        unit: prod?.unit || 'Pcs',
        quantity: item.quantity,
        unitCost: item.unitCost,
        taxRate,
        taxAmount: tax,
        lineTotal: gross + tax,
      };
    });

    const grandTotal = Math.round(subtotal + taxTotal + freightCharges - discountTotal);

    createPurchaseOrder({
      supplierId: sup.id,
      supplierName: sup.name,
      date: new Date().toISOString(),
      expectedDeliveryDate: new Date(expectedDate).toISOString(),
      items: fullItems,
      subtotal,
      taxTotal,
      discountTotal,
      freightCharges,
      grandTotal,
      amountPaid: 0,
      balanceDue: grandTotal,
      paymentMethod: 'Bank Transfer',
      status: poStatus,
      notes: poNotes,
    });

    setIsCreateModalOpen(false);
    // Reset form
    setPoItems([
      { productId: products[0]?.id || '', quantity: 10, unitCost: products[0]?.purchasePrice || 100 },
    ]);
  };

  // Handle Receive Inventory
  const handleReceiveStock = (po: PurchaseOrder) => {
    receivePurchase(po.id);
  };

  // Handle Payment Submit
  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentPO || paymentAmount <= 0) return;

    recordPurchasePayment(paymentPO.id, paymentAmount, paymentMethod, paymentRef);
    setPaymentPO(null);
    setPaymentAmount(0);
    setPaymentRef('');
  };

  const openPaymentModal = (po: PurchaseOrder) => {
    setPaymentPO(po);
    setPaymentAmount(po.balanceDue);
    setPaymentMethod('Bank Transfer');
    setPaymentRef('');
  };

  // Export CSV
  const handleExportCsv = () => {
    const rows = filteredPurchases.map((po) => ({
      PONumber: po.poNumber,
      Supplier: po.supplierName,
      Date: formatDate(po.date),
      ExpectedDelivery: formatDate(po.expectedDeliveryDate),
      ItemsCount: po.items.length,
      Subtotal: po.subtotal,
      TaxTotal: po.taxTotal,
      Freight: po.freightCharges,
      GrandTotal: po.grandTotal,
      Paid: po.amountPaid,
      BalanceDue: po.balanceDue,
      Status: po.status,
    }));
    exportToCsv(`Purchase_Orders_${Date.now()}`, rows);
    addToast('Purchases exported to CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Purchase Orders & Stock Procurement
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage vendor purchase orders, receive shipments into inventory, and record supplier payables.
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
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Purchase Order
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Total Procured Value
          </span>
          <div className="text-lg font-bold text-slate-900 font-mono mt-1">
            {formatCurrency(totalPurchasesAmount)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{filteredPurchases.length} Purchase Orders</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Paid to Suppliers
          </span>
          <div className="text-lg font-bold text-emerald-700 font-mono mt-1">
            {formatCurrency(totalPaidToSuppliers)}
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-0.5">Settled invoices</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
            Outstanding Vendor Payables
          </span>
          <div className="text-lg font-bold text-amber-600 font-mono mt-1">
            {formatCurrency(totalPayableDue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Due on receipt & credit terms</div>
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
              placeholder="Search PO # or supplier name..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Received">Received (In Stock)</option>
            <option value="Ordered">Ordered (In Transit)</option>
            <option value="Draft">Draft</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium truncate max-w-[200px]"
          >
            <option value="All">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <span className="text-slate-500">{filteredPurchases.length} POs found</span>
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-2.5 px-4">PO Number</th>
                <th className="py-2.5 px-4">Supplier</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Expected</th>
                <th className="py-2.5 px-2 text-center">Items</th>
                <th className="py-2.5 px-4 text-right">Grand Total</th>
                <th className="py-2.5 px-3 text-right">Paid</th>
                <th className="py-2.5 px-3 text-right">Balance Due</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-blue-600 font-mono">{po.poNumber}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    <div className="truncate max-w-[170px]">{po.supplierName}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-500">{formatDate(po.date)}</td>
                  <td className="py-3 px-3 text-slate-500">{formatDate(po.expectedDeliveryDate)}</td>
                  <td className="py-3 px-2 text-center text-slate-600 font-medium">
                    {po.items.length}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                    {formatCurrency(po.grandTotal)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 font-medium">
                    {formatCurrency(po.amountPaid)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold">
                    {po.balanceDue > 0 ? (
                      <span className="text-amber-600 font-bold">{formatCurrency(po.balanceDue)}</span>
                    ) : (
                      <span className="text-slate-400">â‚¹0.00</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <Badge
                      variant={
                        po.status === 'Received'
                          ? 'success'
                          : po.status === 'Ordered'
                          ? 'info'
                          : po.status === 'Draft'
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {po.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setViewingPO(po)}
                        title="View Purchase Details"
                        aria-label={`View details for ${po.poNumber}`}
                        className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      {po.status !== 'Received' && po.status !== 'Cancelled' && (
                        <button
                          onClick={() => handleReceiveStock(po)}
                          title="Receive Goods into Inventory"
                          aria-label={`Receive goods for ${po.poNumber}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold text-[11px]"
                        >
                          <PackageCheck className="h-3 w-3" />
                          Receive
                        </button>
                      )}

                      {po.balanceDue > 0 && po.status !== 'Cancelled' && (
                        <button
                          onClick={() => openPaymentModal(po)}
                          title="Record Payment to Supplier"
                          aria-label={`Record payment for ${po.poNumber}`}
                          className="p-1 rounded text-emerald-600 hover:bg-emerald-50"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                      )}

                      {po.status !== 'Received' && po.status !== 'Cancelled' && (
                        <button
                          onClick={() => setCancelTargetId(po.id)}
                          title="Cancel Purchase Order"
                          aria-label={`Cancel purchase order ${po.poNumber}`}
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

      {/* Create Purchase Order Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Purchase Order"
        subtitle="Stock increments strictly upon receiving goods, not merely when draft is saved."
        maxWidth="3xl"
      >
        <form onSubmit={handleCreatePOSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Supplier *</label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.companyName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Expected Delivery Date</label>
              <input
                type="date"
                required
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Initial Status</label>
              <select
                value={poStatus}
                onChange={(e) => setPoStatus(e.target.value as any)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-semibold"
              >
                <option value="Ordered">Ordered (Dispatched by Supplier)</option>
                <option value="Draft">Draft Order</option>
                <option value="Received">Received (Instant Stock Increment)</option>
              </select>
            </div>
          </div>

          {/* Line items section */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Order Line Items</span>
              <button
                type="button"
                onClick={handleAddPoItemRow}
                className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Product
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {poItems.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200"
                >
                  <div className="col-span-6">
                    <label className="text-[10px] text-slate-500 block mb-0.5">Product</label>
                    <select
                      value={item.productId}
                      onChange={(e) => handleUpdatePoItemRow(idx, 'productId', e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs truncate"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label className="text-[10px] text-slate-500 block mb-0.5">Qty</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={item.quantity}
                      onChange={(e) =>
                        handleUpdatePoItemRow(idx, 'quantity', parseInt(e.target.value) || 1)
                      }
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs font-mono font-bold"
                    />
                  </div>

                  <div className="col-span-3">
                    <label className="text-[10px] text-slate-500 block mb-0.5">Unit Cost (â‚¹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={item.unitCost}
                      onChange={(e) =>
                        handleUpdatePoItemRow(idx, 'unitCost', parseFloat(e.target.value) || 0)
                      }
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs font-mono"
                    />
                  </div>

                  <div className="col-span-1 pt-4 text-center">
                    <button
                      type="button"
                      disabled={poItems.length === 1}
                      onClick={() => handleRemovePoItemRow(idx)}
                      className="text-slate-400 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Freight / Shipping Charges (â‚¹)</label>
              <input
                type="number"
                min="0"
                value={freightCharges}
                onChange={(e) => setFreightCharges(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Vendor Discount (â‚¹)</label>
              <input
                type="number"
                min="0"
                value={discountTotal}
                onChange={(e) => setDiscountTotal(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Notes / Terms</label>
            <input
              type="text"
              value={poNotes}
              onChange={(e) => setPoNotes(e.target.value)}
              placeholder="e.g. Dispatched via VRL Logistics"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-xs"
            >
              Save Purchase Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Supplier Payment Modal */}
      <Modal
        isOpen={!!paymentPO}
        onClose={() => setPaymentPO(null)}
        title={`Record Payment for ${paymentPO?.poNumber}`}
        subtitle={`Supplier: ${paymentPO?.supplierName} | Outstanding: ${formatCurrency(paymentPO?.balanceDue || 0)}`}
        maxWidth="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Amount (â‚¹) *</label>
            <input
              type="number"
              step="0.01"
              max={paymentPO?.balanceDue}
              required
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
              className="w-full p-2.5 font-bold font-mono text-base border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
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
              placeholder="e.g. UTR-5501928"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPaymentPO(null)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 shadow-xs"
            >
              Record Supplier Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* View PO Details Modal */}
      <Modal
        isOpen={!!viewingPO}
        onClose={() => setViewingPO(null)}
        title={viewingPO ? `Purchase Order: ${viewingPO.poNumber}` : ''}
        subtitle={viewingPO ? `Supplier: ${viewingPO.supplierName}` : ''}
        maxWidth="2xl"
      >
        {viewingPO && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="text-slate-400 block">PO Date:</span>
                <span className="font-semibold text-slate-800">{formatDate(viewingPO.date)}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Expected Delivery:</span>
                <span className="font-semibold text-slate-800">
                  {formatDate(viewingPO.expectedDeliveryDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Status:</span>
                <span className="font-bold text-slate-900">{viewingPO.status}</span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 mb-2">Ordered Products</h4>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2">Product</th>
                      <th className="p-2 text-center">Qty</th>
                      <th className="p-2 text-right">Unit Cost</th>
                      <th className="p-2 text-right">Tax (GST)</th>
                      <th className="p-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {viewingPO.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="p-2 text-slate-800 font-sans font-medium">{it.productName}</td>
                        <td className="p-2 text-center">{it.quantity} {it.unit}</td>
                        <td className="p-2 text-right">{formatCurrency(it.unitCost)}</td>
                        <td className="p-2 text-right">{formatCurrency(it.taxAmount)}</td>
                        <td className="p-2 text-right font-bold text-slate-900">{formatCurrency(it.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex justify-between font-mono font-bold text-sm">
              <span>Grand Total:</span>
              <span className="text-blue-700">{formatCurrency(viewingPO.grandTotal)}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel PO Dialog */}
      <ConfirmDialog
        isOpen={!!cancelTargetId}
        onClose={() => setCancelTargetId(null)}
        onConfirm={() => {
          if (cancelTargetId) cancelPurchaseOrder(cancelTargetId, 'Supplier order cancelled');
        }}
        title="Cancel Purchase Order"
        message="Are you sure you want to cancel this purchase order? If this PO has already been received into stock, cancellation will be prohibited."
        confirmLabel="Cancel Purchase Order"
        variant="danger"
      />
    </div>
  );
};
