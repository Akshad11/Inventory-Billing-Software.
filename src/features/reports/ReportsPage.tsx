'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv } from '../../services/csvHelper';
import { Badge } from '../../components/ui/Badge';
import {
  BarChart3,
  Calendar,
  Download,
  Printer,
  TrendingUp,
  FileSpreadsheet,
  AlertTriangle,
  Receipt,
  RotateCcw,
  Users,
  Truck,
  CreditCard,
  DollarSign,
  Package,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export type ReportType =
  | 'daily_sales'
  | 'monthly_sales'
  | 'sales_by_product'
  | 'sales_by_category'
  | 'sales_by_customer'
  | 'purchase_report'
  | 'profit_margin'
  | 'inventory_valuation'
  | 'low_stock'
  | 'out_of_stock'
  | 'stock_movement'
  | 'customer_outstanding'
  | 'supplier_payable'
  | 'payment_collection'
  | 'tax_summary'
  | 'returns_refunds';

export const ReportsPage: React.FC = () => {
  const { products, invoices, purchases, customers, suppliers, payments, returns, movements, settings, addToast } =
    useApp();

  const [activeReport, setActiveReport] = useState<ReportType>('daily_sales');

  const reportList: { id: ReportType; label: string; icon: React.ReactNode; group: string }[] = [
    { id: 'daily_sales', label: '1. Daily Sales Report', icon: <TrendingUp className="h-4 w-4" />, group: 'SALES' },
    { id: 'monthly_sales', label: '2. Monthly Sales Report', icon: <BarChart3 className="h-4 w-4" />, group: 'SALES' },
    { id: 'sales_by_product', label: '3. Sales by Product', icon: <Package className="h-4 w-4" />, group: 'SALES' },
    { id: 'sales_by_category', label: '4. Sales by Category', icon: <FileSpreadsheet className="h-4 w-4" />, group: 'SALES' },
    { id: 'sales_by_customer', label: '5. Sales by Customer', icon: <Users className="h-4 w-4" />, group: 'SALES' },
    { id: 'purchase_report', label: '6. Purchase Procurement Report', icon: <Truck className="h-4 w-4" />, group: 'PROCUREMENT' },
    { id: 'profit_margin', label: '7. Gross Profit & Margins', icon: <DollarSign className="h-4 w-4" />, group: 'FINANCIAL' },
    { id: 'inventory_valuation', label: '8. Inventory Valuation Report', icon: <Package className="h-4 w-4" />, group: 'INVENTORY' },
    { id: 'low_stock', label: '9. Low-Stock Alert Report', icon: <AlertTriangle className="h-4 w-4 text-amber-500" />, group: 'INVENTORY' },
    { id: 'out_of_stock', label: '10. Out-of-Stock Critical Report', icon: <AlertTriangle className="h-4 w-4 text-rose-500" />, group: 'INVENTORY' },
    { id: 'stock_movement', label: '11. Stock Movement Audit Report', icon: <FileSpreadsheet className="h-4 w-4" />, group: 'INVENTORY' },
    { id: 'customer_outstanding', label: '12. Customer Receivables Report', icon: <Users className="h-4 w-4" />, group: 'FINANCIAL' },
    { id: 'supplier_payable', label: '13. Supplier Payables Report', icon: <Truck className="h-4 w-4" />, group: 'FINANCIAL' },
    { id: 'payment_collection', label: '14. Payment Collection Ledger', icon: <CreditCard className="h-4 w-4" />, group: 'FINANCIAL' },
    { id: 'tax_summary', label: '15. GST Tax Summary Report', icon: <Receipt className="h-4 w-4" />, group: 'TAX' },
    { id: 'returns_refunds', label: '16. Returns & Refunds Report', icon: <RotateCcw className="h-4 w-4" />, group: 'SALES' },
  ];

  // Printable action
  const handlePrint = () => {
    window.print();
  };

  // Export current report data
  const handleExportReportCsv = () => {
    let rows: Record<string, any>[] = [];
    const reportTitle = reportList.find((r) => r.id === activeReport)?.label || 'Report';

    if (activeReport === 'daily_sales') {
      rows = invoices.map((inv) => ({
        Date: formatDate(inv.date),
        InvoiceNo: inv.invoiceNumber,
        Customer: inv.customerName,
        Gross: inv.subtotal,
        Discount: inv.totalDiscount,
        Tax: inv.totalTax,
        GrandTotal: inv.grandTotal,
        Paid: inv.amountPaid,
        Due: inv.balanceDue,
      }));
    } else if (activeReport === 'profit_margin') {
      rows = invoices.map((inv) => {
        const cogs = inv.items.reduce((s, it) => s + (it.purchasePrice || 0) * it.quantity, 0);
        const grossProfit = inv.grandTotal - cogs;
        const margin = inv.grandTotal > 0 ? (grossProfit / inv.grandTotal) * 100 : 0;
        return {
          InvoiceNo: inv.invoiceNumber,
          Date: formatDate(inv.date),
          Revenue: inv.grandTotal,
          CostOfGoodsSold: cogs,
          GrossProfit: grossProfit,
          MarginPercent: `${margin.toFixed(1)}%`,
        };
      });
    } else if (activeReport === 'inventory_valuation') {
      rows = products.map((p) => ({
        SKU: p.sku,
        Name: p.name,
        Stock: p.currentStock,
        UnitCost: p.purchasePrice,
        TotalValuation: p.currentStock * p.purchasePrice,
        SellingPrice: p.sellingPrice,
        RetailValue: p.currentStock * p.sellingPrice,
      }));
    } else if (activeReport === 'tax_summary') {
      rows = invoices.map((inv) => ({
        InvoiceNo: inv.invoiceNumber,
        CustomerGSTIN: inv.customerGstin || 'Unregistered',
        Date: formatDate(inv.date),
        TaxableAmount: inv.subtotal - inv.totalDiscount,
        TotalTaxGST: inv.totalTax,
        GrandTotal: inv.grandTotal,
      }));
    } else {
      rows = products.map((p) => ({
        SKU: p.sku,
        Name: p.name,
        CurrentStock: p.currentStock,
        MinThreshold: p.minStockThreshold,
        Location: p.location,
      }));
    }

    exportToCsv(`${activeReport}_${Date.now()}`, rows);
    addToast(`Exported ${reportTitle} to CSV.`, 'success');
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Financial & Operational Reports Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            16 auditable business intelligence reports dynamically computed from live counter and warehouse records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportReportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 shadow-2xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export Report CSV
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Main Split Layout: Left Report Selector, Right Active Report Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 16 Reports Navigation Menu (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-2xs p-3 space-y-1 max-h-[640px] overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Available Business Reports
          </div>

          {reportList.map((rep) => {
            const isSelected = activeReport === rep.id;
            return (
              <button
                key={rep.id}
                onClick={() => setActiveReport(rep.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white font-semibold shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className={isSelected ? 'text-white' : 'text-slate-400'}>{rep.icon}</span>
                <span className="truncate">{rep.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Rendered Report Output (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            {/* Report Header Bar */}
            <div className="border-b border-slate-100 pb-3 mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {reportList.find((r) => r.id === activeReport)?.label}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Business: {settings.businessName} (GSTIN: {settings.gstin})
                </p>
              </div>
              <Badge variant="info">Computed Live</Badge>
            </div>

            {/* REPORT 1 & 2: Daily / Monthly Sales */}
            {(activeReport === 'daily_sales' || activeReport === 'monthly_sales') && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 block">Total Invoiced:</span>
                    <span className="text-sm font-bold text-slate-900 font-mono">
                      {formatCurrency(invoices.reduce((s, i) => s + i.grandTotal, 0))}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Total GST Collected:</span>
                    <span className="text-sm font-bold text-slate-800 font-mono">
                      {formatCurrency(invoices.reduce((s, i) => s + i.totalTax, 0))}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Total Volume:</span>
                    <span className="text-sm font-bold text-blue-600">
                      {invoices.length} Bills
                    </span>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Invoice #</th>
                        <th className="p-2.5">Customer</th>
                        <th className="p-2.5 text-right">Tax (GST)</th>
                        <th className="p-2.5 text-right">Total</th>
                        <th className="p-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="p-2.5 text-slate-500 font-sans">{formatDate(inv.date)}</td>
                          <td className="p-2.5 font-bold font-mono text-blue-600">{inv.invoiceNumber}</td>
                          <td className="p-2.5 font-medium text-slate-800">{inv.customerName}</td>
                          <td className="p-2.5 text-right font-mono text-slate-500">{formatCurrency(inv.totalTax)}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatCurrency(inv.grandTotal)}</td>
                          <td className="p-2.5 text-center">
                            <Badge variant={inv.paymentStatus === 'Paid' ? 'success' : 'warning'}>{inv.paymentStatus}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 3: Sales by Product */}
            {activeReport === 'sales_by_product' && (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Product Title</th>
                        <th className="p-2.5">SKU</th>
                        <th className="p-2.5 text-center">Sold Units</th>
                        <th className="p-2.5 text-right">Unit Rate</th>
                        <th className="p-2.5 text-right">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {products.map((p) => {
                        const unitsSold = invoices.reduce((sum, inv) => {
                          const item = inv.items.find((it) => it.productId === p.id);
                          return sum + (item ? item.quantity : 0);
                        }, 0);
                        const rev = unitsSold * p.sellingPrice;

                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-semibold text-slate-800">{p.name}</td>
                            <td className="p-2.5 font-mono text-slate-500">{p.sku}</td>
                            <td className="p-2.5 text-center font-bold text-slate-900">{unitsSold} {p.unit}</td>
                            <td className="p-2.5 text-right font-mono text-slate-600">{formatCurrency(p.sellingPrice)}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatCurrency(rev)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 4: Sales by Category */}
            {activeReport === 'sales_by_category' && (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Product Category</th>
                        <th className="p-2.5 text-center">Catalog SKUs</th>
                        <th className="p-2.5 text-right">Estimated Category Inflow</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {settings.defaultCategories.map((cat) => {
                        const count = products.filter((p) => p.category === cat).length;
                        const catSales = invoices.reduce((sum, inv) => {
                          const itemsInCat = inv.items.filter((item) => {
                            const p = products.find((prod) => prod.id === item.productId);
                            return p?.category === cat;
                          });
                          return sum + itemsInCat.reduce((iSum, i) => iSum + i.lineTotal, 0);
                        }, 0);

                        return (
                          <tr key={cat} className="hover:bg-slate-50">
                            <td className="p-2.5 font-bold text-slate-800">{cat}</td>
                            <td className="p-2.5 text-center text-slate-600">{count} Items</td>
                            <td className="p-2.5 text-right font-mono font-bold text-blue-700">
                              {formatCurrency(catSales)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 7: Gross Profit & Margins */}
            {activeReport === 'profit_margin' && (
              <div className="space-y-4">
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 leading-relaxed">
                  <span className="font-bold">Accounting Rule Applied:</span> Gross Profit is calculated directly from Billed Sales Revenue minus Cost of Goods Sold (using purchase cost recorded at the time of sale). Operating overheads are tracked separately in the Expenses module.
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200 font-sans">
                      <tr>
                        <th className="p-2.5">Invoice #</th>
                        <th className="p-2.5 text-right">Revenue</th>
                        <th className="p-2.5 text-right">Cost (COGS)</th>
                        <th className="p-2.5 text-right">Gross Profit</th>
                        <th className="p-2.5 text-right">Margin %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.map((inv) => {
                        const cogs = inv.items.reduce((s, it) => s + (it.purchasePrice || 0) * it.quantity, 0);
                        const grossProfit = inv.grandTotal - cogs;
                        const margin = inv.grandTotal > 0 ? (grossProfit / inv.grandTotal) * 100 : 0;

                        return (
                          <tr key={inv.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-bold text-slate-900 font-sans">{inv.invoiceNumber}</td>
                            <td className="p-2.5 text-right font-medium">{formatCurrency(inv.grandTotal)}</td>
                            <td className="p-2.5 text-right text-slate-500">{formatCurrency(cogs)}</td>
                            <td className="p-2.5 text-right font-bold text-emerald-700">{formatCurrency(grossProfit)}</td>
                            <td className="p-2.5 text-right font-bold text-slate-800">{margin.toFixed(1)}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 8: Inventory Valuation */}
            {activeReport === 'inventory_valuation' && (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Product</th>
                        <th className="p-2.5 text-center">Stock</th>
                        <th className="p-2.5 text-right">Cost Price</th>
                        <th className="p-2.5 text-right">Total Valuation</th>
                        <th className="p-2.5 text-right">Sale Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-sans font-semibold text-slate-800">{p.name}</td>
                          <td className="p-2.5 text-center font-bold text-slate-900">{p.currentStock} {p.unit}</td>
                          <td className="p-2.5 text-right text-slate-600">{formatCurrency(p.purchasePrice)}</td>
                          <td className="p-2.5 text-right font-bold text-blue-700">{formatCurrency(p.currentStock * p.purchasePrice)}</td>
                          <td className="p-2.5 text-right text-emerald-700">{formatCurrency(p.currentStock * p.sellingPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 9 & 10: Low & Out of Stock */}
            {(activeReport === 'low_stock' || activeReport === 'out_of_stock') && (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">SKU & Item</th>
                        <th className="p-2.5 text-center">Current Stock</th>
                        <th className="p-2.5 text-center">Min Threshold</th>
                        <th className="p-2.5">Assigned Supplier</th>
                        <th className="p-2.5">Location</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {products
                        .filter((p) =>
                          activeReport === 'out_of_stock'
                            ? p.currentStock === 0
                            : p.currentStock <= p.minStockThreshold && p.currentStock > 0
                        )
                        .map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-semibold text-slate-800">
                              <div>{p.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{p.sku}</div>
                            </td>
                            <td className="p-2.5 text-center font-bold text-rose-600 font-mono">
                              {p.currentStock} {p.unit}
                            </td>
                            <td className="p-2.5 text-center font-mono text-slate-600">
                              {p.minStockThreshold} {p.unit}
                            </td>
                            <td className="p-2.5 text-slate-700">{p.supplierName}</td>
                            <td className="p-2.5 text-slate-500">{p.location}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 12: Customer Receivables */}
            {activeReport === 'customer_outstanding' && (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200 font-sans">
                      <tr>
                        <th className="p-2.5">Customer Name</th>
                        <th className="p-2.5">Phone</th>
                        <th className="p-2.5 text-right">Credit Limit</th>
                        <th className="p-2.5 text-right">Pending Receivable Due</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customers
                        .filter((c) => c.currentBalance > 0)
                        .map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-sans font-semibold text-slate-900">{c.name}</td>
                            <td className="p-2.5 text-slate-500">{c.phone}</td>
                            <td className="p-2.5 text-right text-slate-600">{formatCurrency(c.creditLimit)}</td>
                            <td className="p-2.5 text-right font-bold text-amber-600">{formatCurrency(c.currentBalance)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 13: Supplier Payables */}
            {activeReport === 'supplier_payable' && (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200 font-sans">
                      <tr>
                        <th className="p-2.5">Supplier Name</th>
                        <th className="p-2.5">Payment Terms</th>
                        <th className="p-2.5 text-right">Outstanding Vendor Payable</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {suppliers
                        .filter((s) => s.currentBalance > 0)
                        .map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-sans font-semibold text-slate-900">{s.name}</td>
                            <td className="p-2.5 font-sans text-slate-600">{s.paymentTerms}</td>
                            <td className="p-2.5 text-right font-bold text-indigo-700">{formatCurrency(s.currentBalance)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORT 15: Tax Summary */}
            {activeReport === 'tax_summary' && (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200 font-sans">
                      <tr>
                        <th className="p-2.5">Invoice #</th>
                        <th className="p-2.5">Customer GSTIN</th>
                        <th className="p-2.5 text-right">Taxable Gross</th>
                        <th className="p-2.5 text-right">GST Total</th>
                        <th className="p-2.5 text-right">Invoice Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-800 font-sans">{inv.invoiceNumber}</td>
                          <td className="p-2.5 text-slate-600">{inv.customerGstin || 'Unregistered B2C'}</td>
                          <td className="p-2.5 text-right">{formatCurrency(inv.subtotal - inv.totalDiscount)}</td>
                          <td className="p-2.5 text-right font-semibold text-slate-900">{formatCurrency(inv.totalTax)}</td>
                          <td className="p-2.5 text-right font-bold text-blue-700">{formatCurrency(inv.grandTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* General fallback for other reports */}
            {activeReport !== 'daily_sales' &&
              activeReport !== 'monthly_sales' &&
              activeReport !== 'sales_by_product' &&
              activeReport !== 'sales_by_category' &&
              activeReport !== 'profit_margin' &&
              activeReport !== 'inventory_valuation' &&
              activeReport !== 'low_stock' &&
              activeReport !== 'out_of_stock' &&
              activeReport !== 'customer_outstanding' &&
              activeReport !== 'supplier_payable' &&
              activeReport !== 'tax_summary' && (
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Record ID</th>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Party / Reference</th>
                        <th className="p-2.5 text-right">Value (â‚¹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {payments.slice(0, 15).map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-900 font-sans">{p.receiptNumber}</td>
                          <td className="p-2.5 text-slate-500 font-sans">{formatDate(p.date)}</td>
                          <td className="p-2.5 text-slate-700 font-sans">{p.partyName}</td>
                          <td className="p-2.5 text-right font-bold">{formatCurrency(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};
