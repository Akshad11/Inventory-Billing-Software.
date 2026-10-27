'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Product, StockMovement } from '../../types';
import { formatCurrency, formatDate } from '../../services/calculations';
import { exportToCsv, parseCsv } from '../../services/csvHelper';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import {
  Package,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  Edit,
  Trash2,
  Eye,
  History,
  AlertTriangle,
  ArrowUpDown,
  CheckSquare,
  Square,
  FileSpreadsheet,
} from 'lucide-react';

export const ProductsPage: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    bulkImportProducts,
    movements,
    suppliers,
    settings,
    addToast,
  } = useApp();

  // Search & Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState<'All' | 'in_stock' | 'low_stock' | 'out_of_stock'>('All');
  const [brandFilter, setBrandFilter] = useState('All');

  // Sorting
  const [sortField, setSortField] = useState<keyof Product>('name');
  const [sortAsc, setSortAsc] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isCsvImportModalOpen, setIsCsvImportModalOpen] = useState(false);

  // CSV Import State
  const [csvPreviewData, setCsvPreviewData] = useState<Record<string, string>[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    sku: '',
    barcode: '',
    name: '',
    description: '',
    category: settings.defaultCategories[0] || 'Computer Peripherals',
    brand: settings.defaultBrands[0] || 'Logitech',
    unit: 'Pcs',
    purchasePrice: 0,
    sellingPrice: 0,
    mrp: 0,
    taxRate: settings.defaultTaxRate,
    openingStock: 0,
    currentStock: 0,
    minStockThreshold: 10,
    supplierId: suppliers[0]?.id || '',
    supplierName: suppliers[0]?.name || '',
    location: settings.defaultWarehouses[0] || 'Front Store Billing Counter',
    status: 'active' as Product['status'],
  });

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchesSearch =
          !search ||
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.sku.toLowerCase().includes(search.toLowerCase()) ||
          p.barcode.includes(search);
        const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
        const matchesBrand = brandFilter === 'All' || p.brand === brandFilter;

        let matchesStock = true;
        if (stockFilter === 'out_of_stock') matchesStock = p.currentStock === 0;
        else if (stockFilter === 'low_stock')
          matchesStock = p.currentStock <= p.minStockThreshold && p.currentStock > 0;
        else if (stockFilter === 'in_stock') matchesStock = p.currentStock > p.minStockThreshold;

        return matchesSearch && matchesCategory && matchesBrand && matchesStock;
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];
        if (typeof valA === 'string') {
          valA = (valA as string).toLowerCase();
          valB = ((valB as string) || '').toLowerCase();
        }
        if (valA < valB) return sortAsc ? -1 : 1;
        if (valA > valB) return sortAsc ? 1 : -1;
        return 0;
      });
  }, [products, search, categoryFilter, brandFilter, stockFilter, sortField, sortAsc]);

  // Paginated Slice
  const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Valuation metrics
  const totalValuation = useMemo(() => {
    return products.reduce((sum, p) => sum + p.currentStock * p.purchasePrice, 0);
  }, [products]);

  const totalRetailPotential = useMemo(() => {
    return products.reduce((sum, p) => sum + p.currentStock * p.sellingPrice, 0);
  }, [products]);

  // Categories & Brands list
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.category && set.add(p.category));
    return ['All', ...Array.from(set)];
  }, [products]);

  const brandOptions = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.brand && set.add(p.brand));
    return ['All', ...Array.from(set)];
  }, [products]);

  // Open Add Product
  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      sku: `NX-SKU-${String(products.length + 1).padStart(4, '0')}`,
      barcode: `89010300${String(products.length + 1001).slice(-5)}`,
      name: '',
      description: '',
      category: settings.defaultCategories[0] || 'Computer Peripherals',
      brand: settings.defaultBrands[0] || 'Logitech',
      unit: 'Pcs',
      purchasePrice: 100,
      sellingPrice: 150,
      mrp: 199,
      taxRate: settings.defaultTaxRate,
      openingStock: 20,
      currentStock: 20,
      minStockThreshold: 5,
      supplierId: suppliers[0]?.id || '',
      supplierName: suppliers[0]?.name || '',
      location: settings.defaultWarehouses[0] || 'Front Store Billing Counter',
      status: 'active',
    });
    setIsAddEditModalOpen(true);
  };

  // Open Edit Product
  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      sku: p.sku,
      barcode: p.barcode,
      name: p.name,
      description: p.description,
      category: p.category,
      brand: p.brand,
      unit: p.unit,
      purchasePrice: p.purchasePrice,
      sellingPrice: p.sellingPrice,
      mrp: p.mrp,
      taxRate: p.taxRate,
      openingStock: p.openingStock,
      currentStock: p.currentStock,
      minStockThreshold: p.minStockThreshold,
      supplierId: p.supplierId,
      supplierName: p.supplierName,
      location: p.location,
      status: p.status,
    });
    setIsAddEditModalOpen(true);
  };

  // Submit Add / Edit
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      addToast('Product name is required', 'error');
      return;
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        ...formData,
        purchasePrice: Number(formData.purchasePrice),
        sellingPrice: Number(formData.sellingPrice),
        mrp: Number(formData.mrp),
        taxRate: Number(formData.taxRate),
        currentStock: Number(formData.currentStock),
        minStockThreshold: Number(formData.minStockThreshold),
      });
    } else {
      addProduct({
        ...formData,
        purchasePrice: Number(formData.purchasePrice),
        sellingPrice: Number(formData.sellingPrice),
        mrp: Number(formData.mrp),
        taxRate: Number(formData.taxRate),
        openingStock: Number(formData.currentStock),
        currentStock: Number(formData.currentStock),
        minStockThreshold: Number(formData.minStockThreshold),
      });
    }

    setIsAddEditModalOpen(false);
  };

  // Handle Sort
  const toggleSort = (field: keyof Product) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Bulk Selection toggle
  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedProducts.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export CSV
  const handleExportCsv = () => {
    const rows = filteredProducts.map((p) => ({
      ID: p.id,
      SKU: p.sku,
      Barcode: p.barcode,
      Name: p.name,
      Category: p.category,
      Brand: p.brand,
      Unit: p.unit,
      PurchasePrice: p.purchasePrice,
      SellingPrice: p.sellingPrice,
      MRP: p.mrp,
      GST_Percent: p.taxRate,
      CurrentStock: p.currentStock,
      MinThreshold: p.minStockThreshold,
      Supplier: p.supplierName,
      Location: p.location,
      Status: p.status,
    }));
    exportToCsv(`Nexo_Products_${Date.now()}`, rows);
    addToast('Products exported to CSV.', 'success');
  };

  // CSV File Upload & Parsing
  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = parseCsv(text);
        if (parsed.rows.length === 0) {
          setCsvError('Uploaded CSV is empty or has no data rows.');
          return;
        }
        setCsvHeaders(parsed.headers);
        setCsvPreviewData(parsed.rows);
        setCsvError(null);
      } catch (err) {
        setCsvError('Failed to parse CSV file. Ensure valid comma-delimited format.');
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmCsvImport = () => {
    if (csvPreviewData.length === 0) return;

    const formatted = csvPreviewData.map((row) => ({
      name: row['Name'] || row['name'] || row['Product Name'],
      sku: row['SKU'] || row['sku'],
      barcode: row['Barcode'] || row['barcode'],
      category: row['Category'] || row['category'],
      brand: row['Brand'] || row['brand'],
      unit: row['Unit'] || row['unit'] || 'Pcs',
      purchasePrice: parseFloat(row['PurchasePrice'] || row['purchasePrice'] || '0'),
      sellingPrice: parseFloat(row['SellingPrice'] || row['sellingPrice'] || '0'),
      mrp: parseFloat(row['MRP'] || row['mrp'] || '0'),
      taxRate: parseFloat(row['GST_Percent'] || row['taxRate'] || '18'),
      currentStock: parseInt(row['CurrentStock'] || row['stock'] || '0', 10),
      minStockThreshold: parseInt(row['MinThreshold'] || row['minStock'] || '5', 10),
      location: row['Location'] || 'Main Warehouse',
      status: 'active' as const,
    }));

    bulkImportProducts(formatted);
    setIsCsvImportModalOpen(false);
    setCsvPreviewData([]);
    setCsvHeaders([]);
  };

  return (
    <div className="space-y-5">
      {/* Page Header & Valuation Metric Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Products & Inventory Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Full catalog, real-time stock levels, SKU barcodes, pricing tiers, and inventory valuation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCsvImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </button>
        </div>
      </div>

      {/* Valuation Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
              Total Stock Valuation (Cost)
            </span>
            <div className="text-lg font-bold text-slate-900 font-mono mt-1">
              {formatCurrency(totalValuation)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Based on purchase cost</div>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
            <Package className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
              Retail Realizable Value
            </span>
            <div className="text-lg font-bold text-emerald-700 font-mono mt-1">
              {formatCurrency(totalRetailPotential)}
            </div>
            <div className="text-[11px] text-emerald-600 font-medium mt-0.5">
              +{formatCurrency(totalRetailPotential - totalValuation)} potential margin
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
              Stock Health Status
            </span>
            <div className="text-sm font-semibold text-slate-800 mt-1 flex items-center gap-2">
              <span className="text-emerald-600 font-bold">
                {products.filter((p) => p.currentStock > p.minStockThreshold).length} Healthy
              </span>
              <span>â€¢</span>
              <span className="text-amber-600 font-bold">
                {products.filter((p) => p.currentStock <= p.minStockThreshold && p.currentStock > 0).length} Low
              </span>
              <span>â€¢</span>
              <span className="text-rose-600 font-bold">
                {products.filter((p) => p.currentStock === 0).length} Empty
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{products.length} unique active SKUs</div>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[300px]">
          {/* Search box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search product name, SKU or barcode..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>

          {/* Brand Filter */}
          <select
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {brandOptions.map((brand) => (
              <option key={brand} value={brand}>
                Brand: {brand}
              </option>
            ))}
          </select>

          {/* Stock Level Filter */}
          <select
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value as any);
              setCurrentPage(1);
            }}
            className="py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">Stock: All Statuses</option>
            <option value="in_stock">In Stock (Healthy)</option>
            <option value="low_stock">Low Stock (Under Min)</option>
            <option value="out_of_stock">Out of Stock (Zero)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-slate-500">
          <span>Showing {filteredProducts.length} items</span>
        </div>
      </div>

      {/* Products Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold select-none">
              <tr>
                <th className="py-2.5 px-3 w-8 text-center">
                  <button
                    onClick={toggleSelectAll}
                    aria-label="Select all products"
                    className="text-slate-400 hover:text-slate-600"
                  >
                    {selectedIds.length === paginatedProducts.length && paginatedProducts.length > 0 ? (
                      <CheckSquare className="h-4 w-4 text-blue-600" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </th>
                <th
                  onClick={() => toggleSort('name')}
                  className="py-2.5 px-4 cursor-pointer hover:text-slate-900"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Product Name</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-2.5 px-3">SKU & Barcode</th>
                <th className="py-2.5 px-3">Category</th>
                <th
                  onClick={() => toggleSort('purchasePrice')}
                  className="py-2.5 px-3 text-right cursor-pointer hover:text-slate-900"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Cost</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </div>
                </th>
                <th
                  onClick={() => toggleSort('sellingPrice')}
                  className="py-2.5 px-3 text-right cursor-pointer hover:text-slate-900"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Sale Price</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-2.5 px-2 text-right">GST</th>
                <th
                  onClick={() => toggleSort('currentStock')}
                  className="py-2.5 px-3 text-center cursor-pointer hover:text-slate-900"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Stock</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <Package className="h-8 w-8 mx-auto text-slate-300 stroke-1" />
                    <p className="mt-2 text-xs font-semibold text-slate-600">No products found</p>
                    <p className="text-[11px] text-slate-400">
                      Try altering your search filters or add a new product.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => {
                  const isSelected = selectedIds.includes(p.id);
                  const isOut = p.currentStock === 0;
                  const isLow = p.currentStock <= p.minStockThreshold && !isOut;

                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isSelected ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => toggleSelectOne(p.id)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div className="truncate max-w-[240px]">{p.name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">{p.brand}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        <div>{p.sku}</div>
                        <div className="text-[10px] text-slate-400">{p.barcode}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        <span className="px-2 py-0.5 bg-slate-100 rounded text-[11px] font-medium text-slate-700">
                          {p.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600">
                        {formatCurrency(p.purchasePrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(p.sellingPrice)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-slate-500">{p.taxRate}%</td>
                      <td className="py-3 px-3 text-center">
                        <Badge variant={isOut ? 'danger' : isLow ? 'warning' : 'success'}>
                          {p.currentStock} {p.unit}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px] truncate max-w-[130px]">
                        {p.location}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewingProduct(p)}
                            title="View details & movement history"
                            aria-label={`View movement history for ${p.name}`}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(p)}
                            title="Edit product"
                            aria-label={`Edit ${p.name}`}
                            className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTargetId(p.id)}
                            title="Delete product"
                            aria-label={`Delete ${p.name}`}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Page Size Footer */}
        <div className="p-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <span>Show rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="py-1 px-2 border border-slate-300 rounded bg-white text-xs"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span>
              Page {currentPage} of {totalPages}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded bg-white border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
            >
              Previous
            </button>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded bg-white border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isAddEditModalOpen}
        onClose={() => setIsAddEditModalOpen(false)}
        title={editingProduct ? `Edit Product: ${editingProduct.sku}` : 'Add New Product to Inventory'}
        subtitle="Configure pricing, tax brackets, and store threshold"
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Product Title *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Logitech Wireless Mouse M170"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">SKU Code *</label>
              <input
                type="text"
                required
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Barcode / EAN</label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                {settings.defaultCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Brand</label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Description / Specs</label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Product technical details or packaging notes..."
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Purchase Cost (â‚¹) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={formData.purchasePrice}
                onChange={(e) =>
                  setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Selling Price (â‚¹) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={formData.sellingPrice}
                onChange={(e) =>
                  setFormData({ ...formData, sellingPrice: parseFloat(e.target.value) || 0 })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold text-blue-600"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">MRP (â‚¹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.mrp}
                onChange={(e) => setFormData({ ...formData, mrp: parseFloat(e.target.value) || 0 })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">GST Tax Rate (%)</label>
              <select
                value={formData.taxRate}
                onChange={(e) =>
                  setFormData({ ...formData, taxRate: parseFloat(e.target.value) || 0 })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-semibold"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18% (Standard)</option>
                <option value={28}>28%</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Current Stock Qty</label>
              <input
                type="number"
                min="0"
                value={formData.currentStock}
                onChange={(e) =>
                  setFormData({ ...formData, currentStock: parseInt(e.target.value) || 0 })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Unit of Measure</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                {settings.defaultUnits.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Min Threshold Alert</label>
              <input
                type="number"
                min="1"
                value={formData.minStockThreshold}
                onChange={(e) =>
                  setFormData({ ...formData, minStockThreshold: parseInt(e.target.value) || 1 })
                }
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Store Location</label>
              <select
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white truncate"
              >
                {settings.defaultWarehouses.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddEditModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-700 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Product Details & Stock History Modal */}
      <Modal
        isOpen={!!viewingProduct}
        onClose={() => setViewingProduct(null)}
        title={viewingProduct ? `${viewingProduct.name}` : ''}
        subtitle={viewingProduct ? `SKU: ${viewingProduct.sku} | Barcode: ${viewingProduct.barcode}` : ''}
        maxWidth="3xl"
      >
        {viewingProduct && (
          <div className="space-y-5 text-xs">
            {/* Spec summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block">Current Stock:</span>
                <span className="text-sm font-bold text-slate-900 font-mono">
                  {viewingProduct.currentStock} {viewingProduct.unit}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Purchase Cost:</span>
                <span className="text-sm font-bold text-slate-700 font-mono">
                  {formatCurrency(viewingProduct.purchasePrice)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Selling Price:</span>
                <span className="text-sm font-bold text-blue-700 font-mono">
                  {formatCurrency(viewingProduct.sellingPrice)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Gross Margin:</span>
                <span className="text-sm font-bold text-emerald-700 font-mono">
                  {Math.round(
                    ((viewingProduct.sellingPrice - viewingProduct.purchasePrice) /
                      viewingProduct.sellingPrice) *
                      100
                  )}
                  %
                </span>
              </div>
            </div>

            {/* Movement Audit Trail */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2">Audit Stock Movement History</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3 text-right">Change</th>
                      <th className="py-2 px-3 text-right">Balance</th>
                      <th className="py-2 px-3">Reason / Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements
                      .filter((m) => m.productId === viewingProduct.id)
                      .map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-slate-500">{formatDate(m.date)}</td>
                          <td className="py-2 px-3 font-semibold text-slate-800">{m.type}</td>
                          <td
                            className={`py-2 px-3 text-right font-mono font-bold ${
                              m.quantityDelta > 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-700 font-medium">
                            {m.resultingStock}
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {m.reason} {m.referenceDoc ? `(${m.referenceDoc})` : ''}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* CSV Import Modal with Preview and Duplicate Check */}
      <Modal
        isOpen={isCsvImportModalOpen}
        onClose={() => setIsCsvImportModalOpen(false)}
        title="Import Products from CSV"
        subtitle="Upload a CSV with headers: Name, SKU, Barcode, Category, Brand, PurchasePrice, SellingPrice, CurrentStock"
        maxWidth="3xl"
      >
        <div className="space-y-4 text-xs">
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:bg-slate-50 transition-colors">
            <Upload className="h-8 w-8 mx-auto text-slate-400 stroke-1" />
            <p className="mt-2 text-xs font-semibold text-slate-700">Choose a CSV file to import</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Existing products with matching SKU or barcode will be safely updated; new ones will be appended.
            </p>
            <input
              type="file"
              accept=".csv"
              onChange={handleCsvFileUpload}
              className="mt-3 block mx-auto text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {csvError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {csvError}
            </div>
          )}

          {csvPreviewData.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">
                  Data Preview ({csvPreviewData.length} records detected)
                </span>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-48">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      {csvHeaders.slice(0, 7).map((h) => (
                        <th key={h} className="p-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {csvPreviewData.slice(0, 5).map((row, idx) => (
                      <tr key={idx}>
                        {csvHeaders.slice(0, 7).map((h) => (
                          <td key={h} className="p-2 text-slate-600 truncate max-w-[120px]">
                            {row[h]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsCsvImportModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmCsvImport}
                  className="px-4 py-1.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700"
                >
                  Confirm & Import {csvPreviewData.length} Products
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteProduct(deleteTargetId);
        }}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone. If this product has historical invoices, deletion will be guarded."
        confirmLabel="Delete Product"
        variant="danger"
      />
    </div>
  );
};
