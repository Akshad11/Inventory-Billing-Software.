'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Product,
  Customer,
  Supplier,
  SalesInvoice,
  PurchaseOrder,
  PaymentTransaction,
  SalesReturn,
  StockMovement,
  Expense,
  BusinessSettings,
  PaymentMethod,
  ReturnItem,
} from '../types';
import { StorageService } from '../services/storage';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
}

interface AppContextType {
  // Settings
  settings: BusinessSettings;
  updateSettings: (updates: Partial<BusinessSettings>) => void;
  resetDemoData: () => void;

  // Products
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'updatedAt'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => boolean;
  bulkImportProducts: (newProducts: Partial<Product>[]) => { added: number; updated: number; errors: string[] };

  // Customers
  customers: Customer[];
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt' | 'currentBalance'>) => Customer;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  deleteCustomer: (id: string) => boolean;
  recordCustomerPayment: (
    customerId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    referenceNo?: string,
    notes?: string
  ) => void;

  // Suppliers
  suppliers: Supplier[];
  addSupplier: (supplier: Omit<Supplier, 'id' | 'createdAt' | 'currentBalance'>) => Supplier;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => boolean;
  recordSupplierPayment: (
    supplierId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    referenceNo?: string,
    notes?: string
  ) => void;

  // Invoices & POS
  invoices: SalesInvoice[];
  createInvoice: (invoiceData: Omit<SalesInvoice, 'id' | 'invoiceNumber' | 'createdAt'>) => SalesInvoice;
  cancelInvoice: (invoiceId: string, reason: string) => boolean;
  recordInvoicePayment: (invoiceId: string, amount: number, paymentMethod: PaymentMethod, ref?: string) => void;

  // Purchases
  purchases: PurchaseOrder[];
  createPurchaseOrder: (poData: Omit<PurchaseOrder, 'id' | 'poNumber'>) => PurchaseOrder;
  updatePurchaseOrder: (id: string, updates: Partial<PurchaseOrder>) => void;
  receivePurchase: (poId: string) => boolean;
  cancelPurchaseOrder: (poId: string, reason: string) => boolean;
  recordPurchasePayment: (poId: string, amount: number, paymentMethod: PaymentMethod, ref?: string) => void;

  // Returns & Refunds
  returns: SalesReturn[];
  processSalesReturn: (
    invoiceId: string,
    items: ReturnItem[],
    totalRefundAmount: number,
    refundType: 'Store Credit / Credit Note' | 'Cash Refund' | 'Bank Refund',
    reason: 'Defective' | 'Wrong Item' | 'Customer Changed Mind' | 'Expired' | 'Damaged in Transit',
    notes?: string
  ) => SalesReturn | null;

  // Stock Movements & Adjustments
  movements: StockMovement[];
  addStockAdjustment: (
    productId: string,
    quantityDelta: number,
    reason: string,
    location?: string
  ) => boolean;
  transferStock: (
    productId: string,
    quantity: number,
    fromLocation: string,
    toLocation: string,
    notes?: string
  ) => boolean;

  // Expenses
  expenses: Expense[];
  addExpense: (expense: Omit<Expense, 'id' | 'expenseNumber'>) => Expense;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  deleteExpense: (id: string) => boolean;

  // Payments / Transactions
  payments: PaymentTransaction[];

  // Toasts
  toasts: ToastMessage[];
  addToast: (message: string, type?: 'success' | 'error' | 'warning' | 'info', title?: string) => void;
  removeToast: (id: string) => void;

  // Global modals
  activeInvoiceForPrint: SalesInvoice | null;
  setActiveInvoiceForPrint: (inv: SalesInvoice | null) => void;
  activeReceiptForPrint: SalesInvoice | null;
  setActiveReceiptForPrint: (inv: SalesInvoice | null) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize storage once
  StorageService.initializeSeedData();

  const [settings, setSettings] = useState<BusinessSettings>(() => StorageService.getSettings());
  const [products, setProducts] = useState<Product[]>(() => StorageService.getProducts());
  const [customers, setCustomers] = useState<Customer[]>(() => StorageService.getCustomers());
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => StorageService.getSuppliers());
  const [invoices, setInvoices] = useState<SalesInvoice[]>(() => StorageService.getInvoices());
  const [purchases, setPurchases] = useState<PurchaseOrder[]>(() => StorageService.getPurchases());
  const [payments, setPayments] = useState<PaymentTransaction[]>(() => StorageService.getPayments());
  const [expenses, setExpenses] = useState<Expense[]>(() => StorageService.getExpenses());
  const [returns, setReturns] = useState<SalesReturn[]>(() => StorageService.getReturns());
  const [movements, setMovements] = useState<StockMovement[]>(() => StorageService.getMovements());

  // UI state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [activeInvoiceForPrint, setActiveInvoiceForPrint] = useState<SalesInvoice | null>(null);
  const [activeReceiptForPrint, setActiveReceiptForPrint] = useState<SalesInvoice | null>(null);

  // Sync to storage whenever state updates
  useEffect(() => {
    StorageService.saveSettings(settings);
  }, [settings]);
  useEffect(() => {
    StorageService.saveProducts(products);
  }, [products]);
  useEffect(() => {
    StorageService.saveCustomers(customers);
  }, [customers]);
  useEffect(() => {
    StorageService.saveSuppliers(suppliers);
  }, [suppliers]);
  useEffect(() => {
    StorageService.saveInvoices(invoices);
  }, [invoices]);
  useEffect(() => {
    StorageService.savePurchases(purchases);
  }, [purchases]);
  useEffect(() => {
    StorageService.savePayments(payments);
  }, [payments]);
  useEffect(() => {
    StorageService.saveExpenses(expenses);
  }, [expenses]);
  useEffect(() => {
    StorageService.saveReturns(returns);
  }, [returns]);
  useEffect(() => {
    StorageService.saveMovements(movements);
  }, [movements]);

  // Toast helper
  const addToast = (
    message: string,
    type: 'success' | 'error' | 'warning' | 'info' = 'success',
    title?: string
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => [...prev, { id, message, type, title }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Reset all demo data
  const resetDemoData = () => {
    StorageService.resetAllData();
    setSettings(StorageService.getSettings());
    setProducts(StorageService.getProducts());
    setCustomers(StorageService.getCustomers());
    setSuppliers(StorageService.getSuppliers());
    setInvoices(StorageService.getInvoices());
    setPurchases(StorageService.getPurchases());
    setPayments(StorageService.getPayments());
    setExpenses(StorageService.getExpenses());
    setReturns(StorageService.getReturns());
    setMovements(StorageService.getMovements());
    addToast('Demo database successfully restored to default state.', 'info', 'Database Reset');
  };

  const updateSettings = (updates: Partial<BusinessSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
    addToast('Settings updated successfully.', 'success');
  };

  // PRODUCTS
  const addProduct = (prodData: Omit<Product, 'id' | 'updatedAt'>): Product => {
    const id = `PRD-${1000 + products.length + 1}`;
    const newProduct: Product = {
      ...prodData,
      id,
      updatedAt: new Date().toISOString(),
    };
    setProducts((prev) => [newProduct, ...prev]);

    // Record initial opening stock movement if > 0
    if (newProduct.currentStock > 0) {
      const movement: StockMovement = {
        id: `MOV-${Date.now()}`,
        date: new Date().toISOString(),
        productId: newProduct.id,
        productName: newProduct.name,
        sku: newProduct.sku,
        type: 'Opening Balance',
        quantityDelta: newProduct.currentStock,
        resultingStock: newProduct.currentStock,
        reason: 'Initial product stock creation',
        location: newProduct.location,
      };
      setMovements((prev) => [movement, ...prev]);
    }

    addToast(`Product "${newProduct.name}" created successfully.`, 'success');
    return newProduct;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return { ...p, ...updates, updatedAt: new Date().toISOString() };
        }
        return p;
      })
    );
    addToast('Product details updated.', 'success');
  };

  const deleteProduct = (id: string): boolean => {
    // Check if product is in any invoice
    const inInvoice = invoices.some((inv) => inv.items.some((item) => item.productId === id));
    if (inInvoice) {
      addToast('Cannot delete product because it exists in past sales transactions.', 'error');
      return false;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    addToast('Product deleted.', 'info');
    return true;
  };

  const bulkImportProducts = (
    newProducts: Partial<Product>[]
  ): { added: number; updated: number; errors: string[] } => {
    let added = 0;
    let updated = 0;
    const errors: string[] = [];

    setProducts((prev) => {
      const copy = [...prev];
      newProducts.forEach((item, index) => {
        if (!item.name || !item.sellingPrice) {
          errors.push(`Row ${index + 1}: Missing product name or selling price`);
          return;
        }

        const existingIdx = copy.findIndex(
          (p) => (item.sku && p.sku === item.sku) || (item.barcode && p.barcode === item.barcode)
        );

        if (existingIdx >= 0) {
          copy[existingIdx] = {
            ...copy[existingIdx],
            ...item,
            updatedAt: new Date().toISOString(),
          };
          updated++;
        } else {
          const newId = `PRD-${1000 + copy.length + 1}`;
          copy.push({
            id: newId,
            sku: item.sku || `SKU-${Date.now().toString().slice(-4)}`,
            barcode: item.barcode || `${Date.now()}`,
            name: item.name,
            description: item.description || '',
            category: item.category || 'General',
            brand: item.brand || 'Generic',
            unit: item.unit || 'Pcs',
            purchasePrice: Number(item.purchasePrice) || 0,
            sellingPrice: Number(item.sellingPrice) || 0,
            mrp: Number(item.mrp) || Number(item.sellingPrice) || 0,
            taxRate: Number(item.taxRate) || settings.defaultTaxRate,
            openingStock: Number(item.currentStock) || 0,
            currentStock: Number(item.currentStock) || 0,
            minStockThreshold: Number(item.minStockThreshold) || 5,
            supplierId: item.supplierId || '',
            supplierName: item.supplierName || 'General Supplier',
            location: item.location || 'Main Warehouse',
            status: 'active',
            updatedAt: new Date().toISOString(),
          });
          added++;
        }
      });
      return copy;
    });

    addToast(`CSV Import Complete: ${added} added, ${updated} updated.`, 'success');
    return { added, updated, errors };
  };

  // CUSTOMERS
  const addCustomer = (custData: Omit<Customer, 'id' | 'createdAt' | 'currentBalance'>): Customer => {
    const id = `CUST-${String(customers.length + 1).padStart(3, '0')}`;
    const newCustomer: Customer = {
      ...custData,
      id,
      currentBalance: custData.openingBalance || 0,
      createdAt: new Date().toISOString(),
    };
    setCustomers((prev) => [newCustomer, ...prev]);
    addToast(`Customer "${newCustomer.name}" added.`, 'success');
    return newCustomer;
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    addToast('Customer details saved.', 'success');
  };

  const deleteCustomer = (id: string): boolean => {
    const hasInvoices = invoices.some((inv) => inv.customerId === id);
    if (hasInvoices) {
      addToast('Cannot delete customer with historical sales invoices.', 'error');
      return false;
    }
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    addToast('Customer removed.', 'info');
    return true;
  };

  const recordCustomerPayment = (
    customerId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    referenceNo?: string,
    notes?: string
  ) => {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return;

    const receiptNo = `REC-2026-${String(payments.length + 101).padStart(4, '0')}`;
    const newTxn: PaymentTransaction = {
      id: `TXN-${Date.now()}`,
      receiptNumber: receiptNo,
      type: 'Customer Receipt',
      partyId: customer.id,
      partyName: customer.name,
      date: new Date().toISOString(),
      amount,
      paymentMethod,
      referenceNo,
      notes: notes || `Direct ledger payment received from ${customer.name}`,
    };

    setPayments((prev) => [newTxn, ...prev]);

    // Reduce customer balance
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, currentBalance: c.currentBalance - amount } : c))
    );

    addToast(`Payment of ₹${amount} recorded for ${customer.name}.`, 'success');
  };

  // SUPPLIERS
  const addSupplier = (supData: Omit<Supplier, 'id' | 'createdAt' | 'currentBalance'>): Supplier => {
    const id = `SUP-${String(suppliers.length + 1).padStart(3, '0')}`;
    const newSupplier: Supplier = {
      ...supData,
      id,
      currentBalance: supData.openingBalance || 0,
      createdAt: new Date().toISOString(),
    };
    setSuppliers((prev) => [newSupplier, ...prev]);
    addToast(`Supplier "${newSupplier.name}" added.`, 'success');
    return newSupplier;
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    addToast('Supplier details saved.', 'success');
  };

  const deleteSupplier = (id: string): boolean => {
    const hasPOs = purchases.some((po) => po.supplierId === id);
    if (hasPOs) {
      addToast('Cannot delete supplier with existing purchase records.', 'error');
      return false;
    }
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
    addToast('Supplier deleted.', 'info');
    return true;
  };

  const recordSupplierPayment = (
    supplierId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    referenceNo?: string,
    notes?: string
  ) => {
    const supplier = suppliers.find((s) => s.id === supplierId);
    if (!supplier) return;

    const payNo = `PAY-2026-${String(payments.length + 51).padStart(4, '0')}`;
    const newTxn: PaymentTransaction = {
      id: `TXN-${Date.now()}`,
      receiptNumber: payNo,
      type: 'Supplier Payment',
      partyId: supplier.id,
      partyName: supplier.name,
      date: new Date().toISOString(),
      amount,
      paymentMethod,
      referenceNo,
      notes: notes || `Payment to supplier ${supplier.name}`,
    };

    setPayments((prev) => [newTxn, ...prev]);

    // Reduce supplier balance
    setSuppliers((prev) =>
      prev.map((s) => (s.id === supplierId ? { ...s, currentBalance: s.currentBalance - amount } : s))
    );

    addToast(`Payment of ₹${amount} recorded for ${supplier.name}.`, 'success');
  };

  // INVOICES & BILLING (POS)
  const createInvoice = (
    invoiceData: Omit<SalesInvoice, 'id' | 'invoiceNumber' | 'createdAt'>
  ): SalesInvoice => {
    const invCount = invoices.length + 1;
    const invoiceNumber = `${settings.invoicePrefix}${String(invCount).padStart(4, '0')}`;
    const id = invoiceNumber;
    const createdAt = new Date().toISOString();

    const newInvoice: SalesInvoice = {
      ...invoiceData,
      id,
      invoiceNumber,
      createdAt,
    };

    // 1. Deduct stock and record audit movements
    const newMovements: StockMovement[] = [];
    setProducts((prev) => {
      const updated = [...prev];
      newInvoice.items.forEach((item) => {
        const pIndex = updated.findIndex((p) => p.id === item.productId);
        if (pIndex >= 0) {
          const current = updated[pIndex];
          const resulting = Math.max(0, current.currentStock - item.quantity);
          updated[pIndex] = {
            ...current,
            currentStock: resulting,
            updatedAt: createdAt,
          };

          newMovements.push({
            id: `MOV-${Date.now()}-${item.productId}`,
            date: createdAt,
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            type: 'Sale',
            quantityDelta: -item.quantity,
            resultingStock: resulting,
            reason: `Billed on counter under ${invoiceNumber}`,
            referenceDoc: invoiceNumber,
            location: current.location,
          });
        }
      });
      return updated;
    });

    if (newMovements.length > 0) {
      setMovements((prev) => [...newMovements, ...prev]);
    }

    // 2. Record payment if money paid
    if (newInvoice.amountPaid > 0) {
      const receiptNo = `REC-2026-${String(payments.length + 1).padStart(4, '0')}`;
      const paymentTxn: PaymentTransaction = {
        id: `TXN-${Date.now()}`,
        receiptNumber: receiptNo,
        type: 'Customer Receipt',
        partyId: newInvoice.customerId,
        partyName: newInvoice.customerName,
        referenceInvoiceOrPoId: newInvoice.id,
        referenceDocNumber: newInvoice.invoiceNumber,
        date: createdAt,
        amount: newInvoice.amountPaid,
        paymentMethod: newInvoice.paymentMethod,
        referenceNo: newInvoice.paymentReference,
        notes: `Bill payment for ${newInvoice.invoiceNumber}`,
      };
      setPayments((prev) => [paymentTxn, ...prev]);
    }

    // 3. Update customer outstanding balance if balance due > 0
    if (newInvoice.balanceDue > 0 && newInvoice.customerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === newInvoice.customerId
            ? { ...c, currentBalance: c.currentBalance + newInvoice.balanceDue }
            : c
        )
      );
    }

    setInvoices((prev) => [newInvoice, ...prev]);
    addToast(`Invoice ${invoiceNumber} completed successfully!`, 'success');
    return newInvoice;
  };

  const cancelInvoice = (invoiceId: string, reason: string): boolean => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return false;
    if (inv.paymentStatus === 'Cancelled') {
      addToast('Invoice is already cancelled.', 'warning');
      return false;
    }

    const now = new Date().toISOString();

    // 1. Restore product stock and log movements
    const restoreMovements: StockMovement[] = [];
    setProducts((prev) => {
      const copy = [...prev];
      inv.items.forEach((item) => {
        const idx = copy.findIndex((p) => p.id === item.productId);
        if (idx >= 0) {
          const resulting = copy[idx].currentStock + item.quantity;
          copy[idx] = {
            ...copy[idx],
            currentStock: resulting,
            updatedAt: now,
          };
          restoreMovements.push({
            id: `MOV-${Date.now()}-${item.productId}`,
            date: now,
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            type: 'Manual Adjustment',
            quantityDelta: item.quantity,
            resultingStock: resulting,
            reason: `Restored from cancelled invoice ${inv.invoiceNumber} (${reason})`,
            referenceDoc: inv.invoiceNumber,
            location: copy[idx].location,
          });
        }
      });
      return copy;
    });

    if (restoreMovements.length > 0) {
      setMovements((prev) => [...restoreMovements, ...prev]);
    }

    // 2. Adjust customer balance if credit was pending
    if (inv.balanceDue > 0 && inv.customerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === inv.customerId
            ? { ...c, currentBalance: Math.max(0, c.currentBalance - inv.balanceDue) }
            : c
        )
      );
    }

    // 3. Mark invoice cancelled
    setInvoices((prev) =>
      prev.map((i) =>
        i.id === invoiceId
          ? {
              ...i,
              paymentStatus: 'Cancelled',
              notes: `${i.notes ? i.notes + ' | ' : ''}CANCELLED: ${reason}`,
            }
          : i
      )
    );

    addToast(`Invoice ${inv.invoiceNumber} has been cancelled and stock restored.`, 'info');
    return true;
  };

  const recordInvoicePayment = (
    invoiceId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    ref?: string
  ) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;

    const receiptNo = `REC-2026-${String(payments.length + 1).padStart(4, '0')}`;
    const newTxn: PaymentTransaction = {
      id: `TXN-${Date.now()}`,
      receiptNumber: receiptNo,
      type: 'Customer Receipt',
      partyId: inv.customerId,
      partyName: inv.customerName,
      referenceInvoiceOrPoId: inv.id,
      referenceDocNumber: inv.invoiceNumber,
      date: new Date().toISOString(),
      amount,
      paymentMethod,
      referenceNo: ref,
      notes: `Balance payment against ${inv.invoiceNumber}`,
    };
    setPayments((prev) => [newTxn, ...prev]);

    // Update invoice paid & balance due
    setInvoices((prev) =>
      prev.map((i) => {
        if (i.id === invoiceId) {
          const newPaid = i.amountPaid + amount;
          const newBalance = Math.max(0, i.grandTotal - newPaid);
          const newStatus = newBalance === 0 ? 'Paid' : 'Partially Paid';
          return {
            ...i,
            amountPaid: newPaid,
            balanceDue: newBalance,
            paymentStatus: newStatus,
          };
        }
        return i;
      })
    );

    // Update customer outstanding balance
    if (inv.customerId) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === inv.customerId ? { ...c, currentBalance: Math.max(0, c.currentBalance - amount) } : c))
      );
    }

    addToast(`Payment of ₹${amount} recorded for ${inv.invoiceNumber}.`, 'success');
  };

  // PURCHASES
  const createPurchaseOrder = (poData: Omit<PurchaseOrder, 'id' | 'poNumber'>): PurchaseOrder => {
    const poNumber = `${settings.poPrefix}${String(purchases.length + 1).padStart(4, '0')}`;
    const newPO: PurchaseOrder = {
      ...poData,
      id: poNumber,
      poNumber,
    };

    setPurchases((prev) => [newPO, ...prev]);

    // Update supplier payable balance if there is balance due
    if (newPO.balanceDue > 0 && newPO.supplierId) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === newPO.supplierId ? { ...s, currentBalance: s.currentBalance + newPO.balanceDue } : s))
      );
    }

    // If already marked 'Received' on creation, increment stock immediately
    if (newPO.status === 'Received') {
      const now = new Date().toISOString();
      const newMovements: StockMovement[] = [];
      setProducts((prev) => {
        const copy = [...prev];
        newPO.items.forEach((item) => {
          const pIndex = copy.findIndex((p) => p.id === item.productId);
          if (pIndex >= 0) {
            const current = copy[pIndex];
            const resulting = current.currentStock + item.quantity;
            copy[pIndex] = {
              ...current,
              currentStock: resulting,
              updatedAt: now,
            };
            newMovements.push({
              id: `MOV-${Date.now()}-${item.productId}`,
              date: now,
              productId: item.productId,
              productName: item.productName,
              sku: item.sku,
              type: 'Purchase',
              quantityDelta: item.quantity,
              resultingStock: resulting,
              reason: `Received shipment under ${newPO.poNumber}`,
              referenceDoc: newPO.poNumber,
              location: current.location,
            });
          }
        });
        return copy;
      });
      if (newMovements.length) {
        setMovements((prev) => [...newMovements, ...prev]);
      }
    }

    addToast(`Purchase Order ${poNumber} created.`, 'success');
    return newPO;
  };

  const updatePurchaseOrder = (id: string, updates: Partial<PurchaseOrder>) => {
    setPurchases((prev) => prev.map((po) => (po.id === id ? { ...po, ...updates } : po)));
    addToast('Purchase order updated.', 'success');
  };

  const receivePurchase = (poId: string): boolean => {
    const po = purchases.find((p) => p.id === poId);
    if (!po) return false;
    if (po.status === 'Received') {
      addToast('Shipment has already been marked as received.', 'warning');
      return false;
    }

    const now = new Date().toISOString();
    const newMovements: StockMovement[] = [];

    // Strictly increase inventory stock once
    setProducts((prev) => {
      const copy = [...prev];
      po.items.forEach((item) => {
        const pIndex = copy.findIndex((p) => p.id === item.productId);
        if (pIndex >= 0) {
          const current = copy[pIndex];
          const resulting = current.currentStock + item.quantity;
          copy[pIndex] = {
            ...current,
            currentStock: resulting,
            updatedAt: now,
          };
          newMovements.push({
            id: `MOV-${Date.now()}-${item.productId}`,
            date: now,
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            type: 'Purchase',
            quantityDelta: item.quantity,
            resultingStock: resulting,
            reason: `Goods received under ${po.poNumber}`,
            referenceDoc: po.poNumber,
            location: current.location,
          });
        }
      });
      return copy;
    });

    if (newMovements.length) {
      setMovements((prev) => [...newMovements, ...prev]);
    }

    setPurchases((prev) =>
      prev.map((p) => (p.id === poId ? { ...p, status: 'Received', receivedDate: now } : p))
    );

    addToast(`Goods received for ${po.poNumber}. Stock counts incremented.`, 'success');
    return true;
  };

  const cancelPurchaseOrder = (poId: string, reason: string): boolean => {
    const po = purchases.find((p) => p.id === poId);
    if (!po) return false;
    if (po.status === 'Cancelled') {
      addToast('PO already cancelled.', 'warning');
      return false;
    }
    if (po.status === 'Received') {
      addToast('Cannot cancel a PO that has already been received into stock.', 'error');
      return false;
    }

    // Adjust supplier balance if balance due was added
    if (po.balanceDue > 0 && po.supplierId) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === po.supplierId ? { ...s, currentBalance: Math.max(0, s.currentBalance - po.balanceDue) } : s))
      );
    }

    setPurchases((prev) =>
      prev.map((p) => (p.id === poId ? { ...p, status: 'Cancelled', notes: `${p.notes ? p.notes + ' | ' : ''}CANCELLED: ${reason}` } : p))
    );

    addToast(`Purchase Order ${po.poNumber} cancelled.`, 'info');
    return true;
  };

  const recordPurchasePayment = (
    poId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    ref?: string
  ) => {
    const po = purchases.find((p) => p.id === poId);
    if (!po) return;

    const payNo = `PAY-2026-${String(payments.length + 1).padStart(4, '0')}`;
    const newTxn: PaymentTransaction = {
      id: `TXN-${Date.now()}`,
      receiptNumber: payNo,
      type: 'Supplier Payment',
      partyId: po.supplierId,
      partyName: po.supplierName,
      referenceInvoiceOrPoId: po.id,
      referenceDocNumber: po.poNumber,
      date: new Date().toISOString(),
      amount,
      paymentMethod,
      referenceNo: ref,
      notes: `Supplier payment for ${po.poNumber}`,
    };
    setPayments((prev) => [newTxn, ...prev]);

    setPurchases((prev) =>
      prev.map((p) => {
        if (p.id === poId) {
          const newPaid = p.amountPaid + amount;
          const newBalance = Math.max(0, p.grandTotal - newPaid);
          return {
            ...p,
            amountPaid: newPaid,
            balanceDue: newBalance,
          };
        }
        return p;
      })
    );

    if (po.supplierId) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === po.supplierId ? { ...s, currentBalance: Math.max(0, s.currentBalance - amount) } : s))
      );
    }

    addToast(`Payment of ₹${amount} recorded for ${po.poNumber}.`, 'success');
  };

  // RETURNS & REFUNDS
  const processSalesReturn = (
    invoiceId: string,
    items: ReturnItem[],
    totalRefundAmount: number,
    refundType: 'Store Credit / Credit Note' | 'Cash Refund' | 'Bank Refund',
    reason: 'Defective' | 'Wrong Item' | 'Customer Changed Mind' | 'Expired' | 'Damaged in Transit',
    notes?: string
  ): SalesReturn | null => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) {
      addToast('Original invoice not found.', 'error');
      return null;
    }

    const returnNumber = `RET-2026-${String(returns.length + 1).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const newReturn: SalesReturn = {
      id: returnNumber,
      returnNumber,
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      customerId: inv.customerId,
      customerName: inv.customerName,
      date: now,
      items,
      totalRefundAmount,
      refundType,
      reason,
      notes,
    };

    // 1. If items are restockable, increment stock
    const newMovements: StockMovement[] = [];
    setProducts((prev) => {
      const copy = [...prev];
      items.forEach((item) => {
        if (item.condition === 'Restockable') {
          const pIdx = copy.findIndex((p) => p.id === item.productId);
          if (pIdx >= 0) {
            const current = copy[pIdx];
            const resulting = current.currentStock + item.quantity;
            copy[pIdx] = {
              ...current,
              currentStock: resulting,
              updatedAt: now,
            };
            newMovements.push({
              id: `MOV-${Date.now()}-${item.productId}`,
              date: now,
              productId: item.productId,
              productName: item.productName,
              sku: current.sku,
              type: 'Sale Return',
              quantityDelta: item.quantity,
              resultingStock: resulting,
              reason: `Restocked from Return ${returnNumber} (${reason})`,
              referenceDoc: returnNumber,
              location: current.location,
            });
          }
        }
      });
      return copy;
    });

    if (newMovements.length) {
      setMovements((prev) => [...newMovements, ...prev]);
    }

    // 2. Adjust customer balance or record refund transaction
    if (refundType === 'Store Credit / Credit Note') {
      // Credit to customer account -> lowers receivables
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === inv.customerId ? { ...c, currentBalance: c.currentBalance - totalRefundAmount } : c
        )
      );
    } else {
      // Direct cash or bank refund
      const txnMethod: PaymentMethod = refundType === 'Cash Refund' ? 'Cash' : 'Bank Transfer';
      const refTxn: PaymentTransaction = {
        id: `TXN-${Date.now()}`,
        receiptNumber: `REF-2026-${String(payments.length + 1).padStart(4, '0')}`,
        type: 'Customer Refund',
        partyId: inv.customerId,
        partyName: inv.customerName,
        referenceInvoiceOrPoId: inv.id,
        referenceDocNumber: returnNumber,
        date: now,
        amount: totalRefundAmount,
        paymentMethod: txnMethod,
        notes: `Refund issued for Return ${returnNumber}`,
      };
      setPayments((prev) => [refTxn, ...prev]);
    }

    setReturns((prev) => [newReturn, ...prev]);
    addToast(`Return ${returnNumber} processed for ₹${totalRefundAmount}.`, 'success');
    return newReturn;
  };

  // MANUAL STOCK ADJUSTMENT & TRANSFERS
  const addStockAdjustment = (
    productId: string,
    quantityDelta: number,
    reason: string,
    location?: string
  ): boolean => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return false;

    const newStock = prod.currentStock + quantityDelta;
    if (newStock < 0) {
      addToast('Adjustment cannot result in negative stock.', 'error');
      return false;
    }

    const now = new Date().toISOString();
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, currentStock: newStock, updatedAt: now } : p))
    );

    const mov: StockMovement = {
      id: `MOV-${Date.now()}`,
      date: now,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      type: 'Manual Adjustment',
      quantityDelta,
      resultingStock: newStock,
      reason,
      referenceDoc: 'MANUAL-ADJ',
      location: location || prod.location,
    };
    setMovements((prev) => [mov, ...prev]);

    addToast(`Stock for ${prod.name} adjusted by ${quantityDelta > 0 ? '+' : ''}${quantityDelta}.`, 'success');
    return true;
  };

  const transferStock = (
    productId: string,
    quantity: number,
    fromLocation: string,
    toLocation: string,
    notes?: string
  ): boolean => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return false;
    if (quantity > prod.currentStock) {
      addToast(`Cannot transfer ${quantity} units. Current stock is ${prod.currentStock}.`, 'error');
      return false;
    }

    const now = new Date().toISOString();
    // Record transfer movements: total inventory quantity remains identical
    const movFrom: StockMovement = {
      id: `MOV-${Date.now()}-out`,
      date: now,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      type: 'Transfer',
      quantityDelta: -quantity,
      resultingStock: prod.currentStock - quantity,
      reason: `Transfer OUT from ${fromLocation} to ${toLocation}. ${notes || ''}`,
      location: fromLocation,
    };

    const movTo: StockMovement = {
      id: `MOV-${Date.now()}-in`,
      date: now,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      type: 'Transfer',
      quantityDelta: quantity,
      resultingStock: prod.currentStock,
      reason: `Transfer IN from ${fromLocation} to ${toLocation}. ${notes || ''}`,
      location: toLocation,
    };

    setMovements((prev) => [movTo, movFrom, ...prev]);
    addToast(`Transferred ${quantity} units from ${fromLocation} to ${toLocation}.`, 'success');
    return true;
  };

  // EXPENSES
  const addExpense = (expData: Omit<Expense, 'id' | 'expenseNumber'>): Expense => {
    const expNo = `EXP-2026-${String(expenses.length + 1).padStart(3, '0')}`;
    const newExp: Expense = {
      ...expData,
      id: `EXP-${Date.now()}`,
      expenseNumber: expNo,
    };
    setExpenses((prev) => [newExp, ...prev]);
    addToast(`Expense "${newExp.description}" recorded for ₹${newExp.amount}.`, 'success');
    return newExp;
  };

  const updateExpense = (id: string, updates: Partial<Expense>) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
    addToast('Expense record updated.', 'success');
  };

  const deleteExpense = (id: string): boolean => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    addToast('Expense deleted.', 'info');
    return true;
  };

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        resetDemoData,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        bulkImportProducts,
        customers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        recordCustomerPayment,
        suppliers,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        recordSupplierPayment,
        invoices,
        createInvoice,
        cancelInvoice,
        recordInvoicePayment,
        purchases,
        createPurchaseOrder,
        updatePurchaseOrder,
        receivePurchase,
        cancelPurchaseOrder,
        recordPurchasePayment,
        returns,
        processSalesReturn,
        movements,
        addStockAdjustment,
        transferStock,
        expenses,
        addExpense,
        updateExpense,
        deleteExpense,
        payments,
        toasts,
        addToast,
        removeToast,
        activeInvoiceForPrint,
        setActiveInvoiceForPrint,
        activeReceiptForPrint,
        setActiveReceiptForPrint,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
