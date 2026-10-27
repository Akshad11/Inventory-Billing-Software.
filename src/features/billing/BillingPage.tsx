'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Product, Customer, InvoiceItem, PaymentMethod, SalesInvoice } from '../../types';
import {
  calculateLineItem,
  calculateInvoiceTotals,
  formatCurrency,
  formatDate,
} from '../../services/calculations';
import { Modal } from '../../components/ui/Modal';
import {
  ShoppingCart,
  Search,
  Barcode,
  Plus,
  Minus,
  Trash2,
  UserPlus,
  CreditCard,
  Banknote,
  Smartphone,
  Building,
  CheckCircle2,
  Printer,
  Download,
  Receipt,
  RotateCcw,
  AlertCircle,
  FileText,
} from 'lucide-react';

export const BillingPage: React.FC = () => {
  const {
    products,
    customers,
    settings,
    createInvoice,
    addCustomer,
    setActiveInvoiceForPrint,
    setActiveReceiptForPrint,
    addToast,
  } = useApp();

  // Selected Customer (default to Walk-in Retail Customer)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(() => {
    const walkin = customers.find((c) => c.name.toLowerCase().includes('walk-in'));
    return walkin ? walkin.id : customers[0]?.id || '';
  });

  // Cart State
  const [cart, setCart] = useState<InvoiceItem[]>([]);
  const [additionalDiscountPercent, setAdditionalDiscountPercent] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [amountTendered, setAmountTendered] = useState<string>('');
  const [paymentReference, setPaymentReference] = useState<string>('');

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [barcodeInput, setBarcodeInput] = useState('');

  // Modals & submission state
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState<SalesInvoice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Customer Form State
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustGstin, setNewCustGstin] = useState('');

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const [currentDateFormatted, setCurrentDateFormatted] = useState('');

  useEffect(() => {
    setCurrentDateFormatted(formatDate(new Date()));
  }, []);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Selected Customer Object
  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId),
    [customers, selectedCustomerId]
  );

  // Filter products for POS quick-picker
  const availableProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.status !== 'active') return false;
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchQuery =
        !searchQuery ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode.includes(searchQuery);
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['All', ...Array.from(set)];
  }, [products]);

  // Invoice calculations
  const invoiceTotals = useMemo(() => {
    return calculateInvoiceTotals(cart, additionalDiscountPercent, false);
  }, [cart, additionalDiscountPercent]);

  // Auto set amount tendered for default calculation
  useEffect(() => {
    if (paymentMethod !== 'Cash' && paymentMethod !== 'Credit') {
      setAmountTendered(String(invoiceTotals.grandTotal));
    } else if (paymentMethod === 'Cash' && !amountTendered) {
      setAmountTendered(String(invoiceTotals.grandTotal));
    } else if (paymentMethod === 'Credit') {
      setAmountTendered('0');
    }
  }, [invoiceTotals.grandTotal, paymentMethod]);

  const tenderedNumber = parseFloat(amountTendered) || 0;
  const changeDue = paymentMethod === 'Cash' ? Math.max(0, tenderedNumber - invoiceTotals.grandTotal) : 0;
  const actualPaid =
    paymentMethod === 'Credit'
      ? 0
      : paymentMethod === 'Cash'
      ? Math.min(tenderedNumber, invoiceTotals.grandTotal)
      : invoiceTotals.grandTotal;
  const balanceDue = Math.max(0, invoiceTotals.grandTotal - actualPaid);

  // Add product to cart
  const addToCart = (product: Product) => {
    if (product.currentStock <= 0) {
      addToast(`Cannot add "${product.name}". Item is out of stock.`, 'warning');
      return;
    }

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.productId === product.id);
      if (existingIndex >= 0) {
        const existingItem = prevCart[existingIndex];
        const newQty = existingItem.quantity + 1;
        if (newQty > product.currentStock) {
          addToast(`Maximum stock available for "${product.name}" is ${product.currentStock}.`, 'warning');
          return prevCart;
        }

        const calculated = calculateLineItem(
          newQty,
          existingItem.unitPrice,
          existingItem.discountPercent,
          existingItem.taxRate
        );

        const updated = [...prevCart];
        updated[existingIndex] = {
          ...existingItem,
          quantity: newQty,
          discountAmount: calculated.discountAmount,
          taxAmount: calculated.taxAmount,
          lineTotal: calculated.lineTotal,
        };
        return updated;
      } else {
        const calculated = calculateLineItem(
          1,
          product.sellingPrice,
          0,
          product.taxRate || settings.defaultTaxRate
        );

        const newItem: InvoiceItem = {
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          barcode: product.barcode,
          unit: product.unit,
          quantity: 1,
          unitPrice: product.sellingPrice,
          purchasePrice: product.purchasePrice,
          discountPercent: 0,
          discountAmount: calculated.discountAmount,
          taxRate: product.taxRate || settings.defaultTaxRate,
          taxAmount: calculated.taxAmount,
          lineTotal: calculated.lineTotal,
        };
        return [...prevCart, newItem];
      }
    });
  };

  // Change cart quantity
  const updateQuantity = (productId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    const product = products.find((p) => p.id === productId);
    if (product && newQty > product.currentStock) {
      addToast(`Only ${product.currentStock} units available in stock.`, 'warning');
      newQty = product.currentStock;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          const calculated = calculateLineItem(
            newQty,
            item.unitPrice,
            item.discountPercent,
            item.taxRate
          );
          return {
            ...item,
            quantity: newQty,
            discountAmount: calculated.discountAmount,
            taxAmount: calculated.taxAmount,
            lineTotal: calculated.lineTotal,
          };
        }
        return item;
      })
    );
  };

  // Change item discount
  const updateItemDiscount = (productId: string, discPercent: number) => {
    const validPercent = Math.max(0, Math.min(100, discPercent));
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          const calculated = calculateLineItem(
            item.quantity,
            item.unitPrice,
            validPercent,
            item.taxRate
          );
          return {
            ...item,
            discountPercent: validPercent,
            discountAmount: calculated.discountAmount,
            taxAmount: calculated.taxAmount,
            lineTotal: calculated.lineTotal,
          };
        }
        return item;
      })
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setAdditionalDiscountPercent(0);
    setNotes('');
    setAmountTendered('');
    setPaymentReference('');
  };

  // Handle barcode scanner input
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    const matchedProduct = products.find(
      (p) => p.barcode === barcodeInput.trim() || p.sku.toLowerCase() === barcodeInput.trim().toLowerCase()
    );

    if (matchedProduct) {
      addToCart(matchedProduct);
      setBarcodeInput('');
      addToast(`Added: ${matchedProduct.name}`, 'info');
    } else {
      addToast(`No product matching barcode "${barcodeInput}"`, 'error');
    }
  };

  // Handle Quick Customer Add
  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) {
      addToast('Customer name is required', 'error');
      return;
    }

    const created = addCustomer({
      name: newCustName.trim(),
      phone: newCustPhone.trim() || '9876543210',
      email: newCustEmail.trim() || 'customer@retail.in',
      address: newCustAddress.trim() || 'Panaji, Goa',
      city: 'Panaji',
      state: 'Goa',
      gstin: newCustGstin.trim() || undefined,
      creditLimit: 50000,
      paymentTerms: 'Immediate',
      openingBalance: 0,
      status: 'active',
    });

    setSelectedCustomerId(created.id);
    setIsCustomerModalOpen(false);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustEmail('');
    setNewCustAddress('');
    setNewCustGstin('');
  };

  // Finalize Sale
  const handleCompleteSale = () => {
    if (cart.length === 0) {
      addToast('Cannot checkout with an empty cart.', 'warning');
      return;
    }
    if (isSubmitting) return;

    // Credit limit validation for credit sales
    if (paymentMethod === 'Credit' && selectedCustomer) {
      const projectedBalance = selectedCustomer.currentBalance + invoiceTotals.grandTotal;
      if (selectedCustomer.creditLimit > 0 && projectedBalance > selectedCustomer.creditLimit) {
        addToast(
          `Warning: Customer exceeds credit limit of ${formatCurrency(selectedCustomer.creditLimit)}. Current: ${formatCurrency(selectedCustomer.currentBalance)}.`,
          'warning'
        );
      }
    }

    setIsSubmitting(true);

    try {
      const paymentStatus =
        balanceDue === 0 ? 'Paid' : actualPaid > 0 ? 'Partially Paid' : 'Unpaid';

      const newInvoice = createInvoice({
        date: new Date().toISOString(),
        customerId: selectedCustomer?.id || 'CUST-001',
        customerName: selectedCustomer?.name || 'Walk-in Retail Customer',
        customerPhone: selectedCustomer?.phone || '',
        customerGstin: selectedCustomer?.gstin,
        customerAddress: selectedCustomer?.address || 'Panaji, Goa',
        items: cart,
        subtotal: invoiceTotals.subtotal,
        itemDiscountTotal: invoiceTotals.itemDiscountTotal,
        additionalDiscountPercent: additionalDiscountPercent,
        additionalDiscountAmount: invoiceTotals.additionalDiscountAmount,
        totalDiscount: invoiceTotals.totalDiscount,
        taxSummary: invoiceTotals.taxSummary,
        totalTax: invoiceTotals.totalTax,
        roundOff: invoiceTotals.roundOff,
        grandTotal: invoiceTotals.grandTotal,
        amountPaid: actualPaid,
        balanceDue: balanceDue,
        paymentMethod: paymentMethod,
        paymentReference: paymentReference || (paymentMethod === 'Cash' ? 'CASH' : undefined),
        paymentStatus: paymentStatus,
        notes: notes,
      });

      setCompletedInvoice(newInvoice);
      setIsSuccessModalOpen(true);
      clearCart();
    } catch (err) {
      console.error('Error creating invoice:', err);
      addToast('An error occurred during billing submission.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar Status Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <ShoppingCart className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">Retail & Commercial Billing Counter</h1>
            <p className="text-xs text-slate-500">
              Terminal: POS-01 (Panaji Branch) | Date: {currentDateFormatted || 'Today'}
            </p>
          </div>
        </div>

        {/* Barcode Fast Input */}
        <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Barcode className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              ref={barcodeInputRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan Barcode / SKU [Enter]..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-800 placeholder-slate-400 w-52 sm:w-64"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-2xs"
          >
            Add
          </button>
        </form>
      </div>

      {/* Main Billing Split View: Left Catalog Picker, Right Cart & Checkout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Product Catalog & Fast Shortcuts (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          {/* Search and Category Filters */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by title or brand..."
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder-slate-400"
              />
            </div>

            {/* Category horizontal scroll shortcuts */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === cat
                      ? 'bg-blue-600 text-white font-semibold shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {availableProducts.map((p) => {
              const inCartItem = cart.find((item) => item.productId === p.id);
              const isOut = p.currentStock === 0;

              return (
                <div
                  key={p.id}
                  onClick={() => !isOut && addToCart(p)}
                  className={`bg-white p-3 rounded-xl border transition-all text-left flex flex-col justify-between ${
                    isOut
                      ? 'opacity-60 border-slate-200 cursor-not-allowed bg-slate-50'
                      : inCartItem
                      ? 'border-blue-500 ring-2 ring-blue-500/10 shadow-xs cursor-pointer hover:border-blue-600'
                      : 'border-slate-200 hover:border-blue-400 hover:shadow-md cursor-pointer'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>{p.sku}</span>
                      <span
                        className={`font-semibold ${
                          isOut
                            ? 'text-rose-600'
                            : p.currentStock <= p.minStockThreshold
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {isOut ? 'Out of stock' : `${p.currentStock} ${p.unit}`}
                      </span>
                    </div>

                    <h4 className="text-xs font-semibold text-slate-900 mt-1 line-clamp-2 leading-snug">
                      {p.name}
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">{p.brand}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 font-mono">
                      {formatCurrency(p.sellingPrice)}
                    </span>
                    {inCartItem ? (
                      <span className="bg-blue-600 text-white font-bold text-[10px] px-1.5 py-0.5 rounded-full">
                        {inCartItem.quantity} in cart
                      </span>
                    ) : (
                      <span className="text-[11px] text-blue-600 font-semibold hover:underline">
                        + Add
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Cart, Customer Selector & Financial Settlement (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          {/* Customer Selection Bar */}
          <div className="p-4 border-b border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2">
            <div className="flex-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Customer / Billed To
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full text-xs font-semibold bg-white border border-slate-300 rounded-lg py-1.5 px-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                    {c.currentBalance > 0 ? ` [Due: â‚¹${c.currentBalance}]` : ''}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setIsCustomerModalOpen(true)}
              title="Add New Customer"
              className="mt-4 p-2 bg-white border border-slate-300 hover:bg-slate-100 text-blue-600 rounded-lg transition-colors shadow-2xs"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </div>

          {/* Cart Items Table */}
          <div className="flex-1 p-3 overflow-y-auto max-h-[290px] divide-y divide-slate-100">
            {cart.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <ShoppingCart className="h-10 w-10 mx-auto text-slate-300 stroke-1" />
                <p className="text-xs font-medium mt-2 text-slate-500">Cart is empty</p>
                <p className="text-[11px] text-slate-400">Click products or scan barcode to add items</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.productId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex-1 min-w-0">
                    <h5 className="font-semibold text-slate-900 truncate">{item.productName}</h5>
                    <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span className="font-mono">{formatCurrency(item.unitPrice)}</span>
                      <span>GST: {item.taxRate}%</span>
                      {item.discountPercent > 0 && (
                        <span className="text-emerald-600 font-semibold">
                          -{item.discountPercent}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        updateQuantity(item.productId, parseInt(e.target.value) || 1)
                      }
                      className="w-10 text-center font-bold text-xs bg-slate-50 border border-slate-200 rounded py-0.5 text-slate-900"
                    />
                    <button
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Line Total */}
                  <div className="w-20 text-right font-bold text-slate-900 font-mono">
                    {formatCurrency(item.lineTotal)}
                  </div>

                  {/* Remove Item */}
                  <button
                    onClick={() => removeFromCart(item.productId)}
                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Totals & Settlement Box */}
          <div className="p-4 bg-slate-50/80 border-t border-slate-200 space-y-3">
            {/* Discount and notes inputs */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-500 font-medium block">
                  Bill Discount (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={additionalDiscountPercent}
                  onChange={(e) => setAdditionalDiscountPercent(parseFloat(e.target.value) || 0)}
                  className="w-full mt-0.5 px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-medium block">
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional billing note..."
                  className="w-full mt-0.5 px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-1 text-xs text-slate-600 border-t border-slate-200/70 pt-2">
              <div className="flex justify-between">
                <span>Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} items):</span>
                <span className="font-mono">{formatCurrency(invoiceTotals.subtotal)}</span>
              </div>
              {invoiceTotals.totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Total Discount:</span>
                  <span className="font-mono">-{formatCurrency(invoiceTotals.totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Total Tax (GST):</span>
                <span className="font-mono">{formatCurrency(invoiceTotals.totalTax)}</span>
              </div>
              {invoiceTotals.roundOff !== 0 && (
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Round Off:</span>
                  <span className="font-mono">{formatCurrency(invoiceTotals.roundOff)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-300">
                <span>Grand Total:</span>
                <span className="font-mono text-blue-700">
                  {formatCurrency(invoiceTotals.grandTotal)}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Payment Method
              </label>
              <div className="grid grid-cols-5 gap-1 text-[11px]">
                {(['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit'] as PaymentMethod[]).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-1.5 px-1 rounded-lg font-medium border text-center transition-all truncate ${
                        paymentMethod === method
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs font-semibold'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {method}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Tendered and Change Calculation */}
            {paymentMethod === 'Cash' && (
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div>
                  <label className="text-[10px] font-semibold text-slate-600 block">
                    Cash Tendered (â‚¹)
                  </label>
                  <input
                    type="number"
                    value={amountTendered}
                    onChange={(e) => setAmountTendered(e.target.value)}
                    placeholder="Enter amount..."
                    className="w-full mt-0.5 px-2.5 py-1.5 font-bold font-mono bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-600 block">
                    Change Return (â‚¹)
                  </label>
                  <div className="mt-0.5 px-2.5 py-1.5 font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-xs">
                    {formatCurrency(changeDue)}
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'UPI' && (
              <div className="text-xs">
                <label className="text-[10px] font-semibold text-slate-600 block">
                  UPI Ref / UTR Number
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="e.g. 4098129034"
                  className="w-full mt-0.5 px-2.5 py-1 bg-white border border-slate-300 rounded text-xs font-mono"
                />
              </div>
            )}

            {/* Actions: Complete Sale & Reset */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={clearCart}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
              >
                Clear
              </button>

              <button
                type="button"
                disabled={cart.length === 0 || isSubmitting}
                onClick={handleCompleteSale}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4" />
                {isSubmitting ? 'Processing Sale...' : `Complete Sale (${formatCurrency(invoiceTotals.grandTotal)})`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Add Customer Modal */}
      <Modal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        title="Quick Add Customer"
        subtitle="Create a customer account directly at checkout"
        maxWidth="md"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Customer / Entity Name *</label>
            <input
              type="text"
              required
              value={newCustName}
              onChange={(e) => setNewCustName(e.target.value)}
              placeholder="e.g. Miramar Beach Resort"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Phone Number</label>
              <input
                type="text"
                value={newCustPhone}
                onChange={(e) => setNewCustPhone(e.target.value)}
                placeholder="10 digit mobile"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">GSTIN (Optional)</label>
              <input
                type="text"
                value={newCustGstin}
                onChange={(e) => setNewCustGstin(e.target.value)}
                placeholder="e.g. 30AAACN1234F1Z8"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Billing Address</label>
            <input
              type="text"
              value={newCustAddress}
              onChange={(e) => setNewCustAddress(e.target.value)}
              placeholder="Street, City, Goa"
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCustomerModalOpen(false)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700"
            >
              Save Customer
            </button>
          </div>
        </form>
      </Modal>

      {/* Sale Complete Success Modal */}
      <Modal
        isOpen={isSuccessModalOpen}
        onClose={() => setIsSuccessModalOpen(false)}
        title="Sale Completed Successfully!"
        maxWidth="md"
      >
        {completedInvoice && (
          <div className="space-y-4 text-center">
            <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-7 w-7" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Invoice {completedInvoice.invoiceNumber}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Billed to <span className="font-semibold text-slate-800">{completedInvoice.customerName}</span>
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1.5 text-left font-mono">
              <div className="flex justify-between text-slate-600">
                <span>Grand Total:</span>
                <span className="font-bold text-slate-900">{formatCurrency(completedInvoice.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Paid via {completedInvoice.paymentMethod}:</span>
                <span className="font-semibold text-emerald-700">{formatCurrency(completedInvoice.amountPaid)}</span>
              </div>
              {completedInvoice.balanceDue > 0 && (
                <div className="flex justify-between text-rose-700 font-bold border-t border-slate-200 pt-1">
                  <span>Balance Outstanding:</span>
                  <span>{formatCurrency(completedInvoice.balanceDue)}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => {
                  setIsSuccessModalOpen(false);
                  setActiveReceiptForPrint(completedInvoice);
                }}
                className="py-2 px-3 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-800 flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Receipt className="h-4 w-4" />
                Thermal Receipt
              </button>

              <button
                onClick={() => {
                  setIsSuccessModalOpen(false);
                  setActiveInvoiceForPrint(completedInvoice);
                }}
                className="py-2 px-3 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 flex items-center justify-center gap-1.5 shadow-xs"
              >
                <FileText className="h-4 w-4" />
                A4 Tax Invoice
              </button>
            </div>

            <button
              onClick={() => setIsSuccessModalOpen(false)}
              className="text-xs text-blue-600 hover:underline font-semibold block mx-auto pt-2"
            >
              Start Next Bill
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
