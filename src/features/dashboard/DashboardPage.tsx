'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency, formatDate } from '../../services/calculations';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Truck,
  Users,
  AlertTriangle,
  Package,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  Calendar,
  ChevronRight,
  Eye,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const { products, invoices, purchases, customers, suppliers, expenses, setActiveInvoiceForPrint } =
    useApp();
  const router = useRouter();
  const navigate = (path: string) => router.push(path);

  const [dateRange, setDateRange] = useState<'today' | '7days' | '30days' | 'all'>('30days');

  // Filter transactions based on date range
  const filteredInvoices = useMemo(() => {
    const now = new Date();
    return invoices.filter((inv) => {
      if (inv.paymentStatus === 'Cancelled') return false;
      const invDate = new Date(inv.date);
      if (dateRange === 'today') {
        return (
          invDate.getDate() === now.getDate() &&
          invDate.getMonth() === now.getMonth() &&
          invDate.getFullYear() === now.getFullYear()
        );
      }
      if (dateRange === '7days') {
        const diffDays = (now.getTime() - invDate.getTime()) / (1000 * 3600 * 24);
        return diffDays <= 7;
      }
      if (dateRange === '30days') {
        const diffDays = (now.getTime() - invDate.getTime()) / (1000 * 3600 * 24);
        return diffDays <= 30;
      }
      return true;
    });
  }, [invoices, dateRange]);

  // Aggregate Metrics derived from real mock state
  const totalSalesRevenue = filteredInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  const totalCostOfGoodsSold = filteredInvoices.reduce((sum, inv) => {
    return (
      sum +
      inv.items.reduce((iSum, item) => iSum + (item.purchasePrice || 0) * item.quantity, 0)
    );
  }, 0);
  const estimatedGrossProfit = Math.max(0, totalSalesRevenue - totalCostOfGoodsSold);

  // Outstanding receivables & payables
  const totalReceivables = customers.reduce((sum, c) => sum + Math.max(0, c.currentBalance), 0);
  const totalPayables = suppliers.reduce((sum, s) => sum + Math.max(0, s.currentBalance), 0);

  // Inventory stats
  const totalProductsCount = products.length;
  const lowStockProducts = products.filter(
    (p) => p.currentStock <= p.minStockThreshold && p.currentStock > 0
  );
  const outOfStockProducts = products.filter((p) => p.currentStock === 0);
  const inventoryValuation = products.reduce(
    (sum, p) => sum + p.currentStock * p.purchasePrice,
    0
  );

  // Recent Purchases in month
  const totalPurchasesMonth = purchases
    .filter((p) => p.status !== 'Cancelled')
    .reduce((sum, p) => sum + p.grandTotal, 0);

  // Sales Trend Chart Data (group by date)
  const salesTrendData = useMemo(() => {
    const map: Record<string, { date: string; sales: number; count: number }> = {};
    // Last 7 or 14 points
    filteredInvoices.forEach((inv) => {
      const d = formatDate(inv.date);
      if (!map[d]) {
        map[d] = { date: d, sales: 0, count: 0 };
      }
      map[d].sales += inv.grandTotal;
      map[d].count += 1;
    });

    const arr = Object.values(map);
    if (arr.length === 0) {
      return [{ date: 'Today', sales: 0, count: 0 }];
    }
    return arr;
  }, [filteredInvoices]);

  // Sales by Payment Method
  const paymentMethodData = useMemo(() => {
    const map: Record<string, number> = {};
    filteredInvoices.forEach((inv) => {
      const method = inv.paymentMethod || 'Other';
      map[method] = (map[method] || 0) + inv.grandTotal;
    });
    const colors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];
    return Object.entries(map).map(([name, value], idx) => ({
      name,
      value,
      color: colors[idx % colors.length],
    }));
  }, [filteredInvoices]);

  // Top Selling Products
  const topProducts = useMemo(() => {
    const productMap: Record<
      string,
      { id: string; name: string; sku: string; qty: number; revenue: number }
    > = {};

    filteredInvoices.forEach((inv) => {
      inv.items.forEach((item) => {
        if (!productMap[item.productId]) {
          productMap[item.productId] = {
            id: item.productId,
            name: item.productName,
            sku: item.sku,
            qty: 0,
            revenue: 0,
          };
        }
        productMap[item.productId].qty += item.quantity;
        productMap[item.productId].revenue += item.lineTotal;
      });
    });

    return Object.values(productMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredInvoices]);

  return (
    <div className="space-y-6">
      {/* Header and Date Range Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Business Performance Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time sales, inventory valuation, receivables, and store counters overview.
          </p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs self-start">
          <button
            onClick={() => setDateRange('today')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              dateRange === 'today'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setDateRange('7days')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              dateRange === '7days'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => setDateRange('30days')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              dateRange === '30days'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 30 Days
          </button>
          <button
            onClick={() => setDateRange('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              dateRange === 'all'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Records
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales Revenue"
          value={formatCurrency(totalSalesRevenue)}
          subtitle={`${filteredInvoices.length} invoices generated`}
          change="+14.2% vs last cycle"
          isPositive={true}
          icon={<DollarSign className="h-5 w-5 text-blue-600" />}
          iconBg="bg-blue-50"
          onClick={() => navigate('/sales')}
        />

        <StatCard
          title="Est. Gross Profit"
          value={formatCurrency(estimatedGrossProfit)}
          subtitle={`${
            totalSalesRevenue > 0
              ? Math.round((estimatedGrossProfit / totalSalesRevenue) * 100)
              : 0
          }% gross margin`}
          change="+8.6% margin"
          isPositive={true}
          icon={<TrendingUp className="h-5 w-5 text-emerald-600" />}
          iconBg="bg-emerald-50"
          onClick={() => navigate('/reports')}
        />

        <StatCard
          title="Customer Receivables"
          value={formatCurrency(totalReceivables)}
          subtitle="Pending customer credit balances"
          change="Collect Soon"
          isPositive={false}
          icon={<Users className="h-5 w-5 text-amber-600" />}
          iconBg="bg-amber-50"
          onClick={() => navigate('/customers')}
        />

        <StatCard
          title="Supplier Payables"
          value={formatCurrency(totalPayables)}
          subtitle="Outstanding payables to vendors"
          icon={<Truck className="h-5 w-5 text-indigo-600" />}
          iconBg="bg-indigo-50"
          onClick={() => navigate('/suppliers')}
        />
      </div>

      {/* Secondary Operational Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div
          onClick={() => navigate('/products')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-blue-400 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Inventory Valuation</span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <div className="text-lg font-bold text-slate-900 mt-2 font-mono">
            {formatCurrency(inventoryValuation)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">{totalProductsCount} Catalog Items</div>
        </div>

        <div
          onClick={() => navigate('/products')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-amber-400 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Low Stock Items</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-lg font-bold text-amber-600 mt-2">
            {lowStockProducts.length} Products
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Below minimum threshold</div>
        </div>

        <div
          onClick={() => navigate('/products')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-rose-400 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Out of Stock</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="text-lg font-bold text-rose-600 mt-2">
            {outOfStockProducts.length} Items
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Immediate reorder required</div>
        </div>

        <div
          onClick={() => navigate('/purchases')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-blue-400 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Monthly Purchases</span>
            <Truck className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-lg font-bold text-slate-900 mt-2 font-mono">
            {formatCurrency(totalPurchasesMonth)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">{purchases.length} Purchase Orders</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend Area Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Sales Inflow Trend</h3>
              <p className="text-xs text-slate-500">Daily gross revenue trajectory</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600"></span>
              <span className="text-xs text-slate-600 font-medium">Billed Amount (â‚¹)</span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickFormatter={(v) => `â‚¹${v}`} />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(Number(val)), 'Sales']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="sales" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales by Payment Method Pie Chart */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Sales by Payment Mode</h3>
            <p className="text-xs text-slate-500">Channel distribution</p>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentMethodData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {paymentMethodData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => formatCurrency(Number(val))} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-auto space-y-2 pt-2 border-t border-slate-100">
            {paymentMethodData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 font-medium">{item.name}</span>
                </div>
                <span className="font-semibold text-slate-900 font-mono">
                  {formatCurrency(item.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Sales & Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Sales Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Sales Transactions</h3>
              <p className="text-xs text-slate-500">Latest completed counter bills & invoices</p>
            </div>
            <button
              onClick={() => navigate('/sales')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              View All <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Invoice #</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Payment</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.slice(0, 5).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-blue-600 font-mono">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{inv.customerName}</td>
                    <td className="py-3 px-3 text-slate-500">{formatDate(inv.date)}</td>
                    <td className="py-3 px-3 text-slate-600">{inv.paymentMethod}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                      {formatCurrency(inv.grandTotal)}
                    </td>
                    <td className="py-3 px-3 text-center">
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
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => setActiveInvoiceForPrint(inv)}
                        aria-label={`View invoice ${inv.invoiceNumber}`}
                        className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Products Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Top-Selling Products</h3>
              <p className="text-xs text-slate-500">Highest grossing items</p>
            </div>
            <button
              onClick={() => navigate('/products')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              Inventory <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3.5">
            {topProducts.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No sales recorded yet.</p>
            ) : (
              topProducts.map((p, i) => (
                <div key={p.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-6 w-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] shrink-0">
                      {i + 1}
                    </span>
                    <div className="truncate">
                      <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {p.qty} units sold
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-bold text-slate-900 font-mono shrink-0 pl-2">
                    {formatCurrency(p.revenue)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
