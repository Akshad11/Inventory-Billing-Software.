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
} from '../types';
import {
  INITIAL_SETTINGS,
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  INITIAL_SUPPLIERS,
  INITIAL_INVOICES,
  INITIAL_PURCHASES,
  INITIAL_PAYMENTS,
  INITIAL_EXPENSES,
  INITIAL_RETURNS,
  INITIAL_MOVEMENTS,
} from './mockData';

const STORAGE_PREFIX = 'nexo_pos_v1_';

const KEYS = {
  SETTINGS: `${STORAGE_PREFIX}settings`,
  PRODUCTS: `${STORAGE_PREFIX}products`,
  CUSTOMERS: `${STORAGE_PREFIX}customers`,
  SUPPLIERS: `${STORAGE_PREFIX}suppliers`,
  INVOICES: `${STORAGE_PREFIX}invoices`,
  PURCHASES: `${STORAGE_PREFIX}purchases`,
  PAYMENTS: `${STORAGE_PREFIX}payments`,
  EXPENSES: `${STORAGE_PREFIX}expenses`,
  RETURNS: `${STORAGE_PREFIX}returns`,
  MOVEMENTS: `${STORAGE_PREFIX}movements`,
  INITIALIZED: `${STORAGE_PREFIX}initialized`,
};

function safeGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    return JSON.parse(item) as T;
  } catch (err) {
    console.error(`Failed to read key ${key} from localStorage:`, err);
    return fallback;
  }
}

function safeSet<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to write key ${key} to localStorage:`, err);
  }
}

export const StorageService = {
  isInitialized(): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(KEYS.INITIALIZED) === 'true';
  },

  initializeSeedData(forceReset = false): void {
    if (!this.isInitialized() || forceReset) {
      safeSet(KEYS.SETTINGS, INITIAL_SETTINGS);
      safeSet(KEYS.PRODUCTS, INITIAL_PRODUCTS);
      safeSet(KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
      safeSet(KEYS.SUPPLIERS, INITIAL_SUPPLIERS);
      safeSet(KEYS.INVOICES, INITIAL_INVOICES);
      safeSet(KEYS.PURCHASES, INITIAL_PURCHASES);
      safeSet(KEYS.PAYMENTS, INITIAL_PAYMENTS);
      safeSet(KEYS.EXPENSES, INITIAL_EXPENSES);
      safeSet(KEYS.RETURNS, INITIAL_RETURNS);
      safeSet(KEYS.MOVEMENTS, INITIAL_MOVEMENTS);
      if (typeof window !== 'undefined') {
        localStorage.setItem(KEYS.INITIALIZED, 'true');
      }
    }
  },

  getSettings(): BusinessSettings {
    return safeGet(KEYS.SETTINGS, INITIAL_SETTINGS);
  },
  saveSettings(settings: BusinessSettings): void {
    safeSet(KEYS.SETTINGS, settings);
  },

  getProducts(): Product[] {
    return safeGet(KEYS.PRODUCTS, INITIAL_PRODUCTS);
  },
  saveProducts(products: Product[]): void {
    safeSet(KEYS.PRODUCTS, products);
  },

  getCustomers(): Customer[] {
    return safeGet(KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
  },
  saveCustomers(customers: Customer[]): void {
    safeSet(KEYS.CUSTOMERS, customers);
  },

  getSuppliers(): Supplier[] {
    return safeGet(KEYS.SUPPLIERS, INITIAL_SUPPLIERS);
  },
  saveSuppliers(suppliers: Supplier[]): void {
    safeSet(KEYS.SUPPLIERS, suppliers);
  },

  getInvoices(): SalesInvoice[] {
    return safeGet(KEYS.INVOICES, INITIAL_INVOICES);
  },
  saveInvoices(invoices: SalesInvoice[]): void {
    safeSet(KEYS.INVOICES, invoices);
  },

  getPurchases(): PurchaseOrder[] {
    return safeGet(KEYS.PURCHASES, INITIAL_PURCHASES);
  },
  savePurchases(purchases: PurchaseOrder[]): void {
    safeSet(KEYS.PURCHASES, purchases);
  },

  getPayments(): PaymentTransaction[] {
    return safeGet(KEYS.PAYMENTS, INITIAL_PAYMENTS);
  },
  savePayments(payments: PaymentTransaction[]): void {
    safeSet(KEYS.PAYMENTS, payments);
  },

  getExpenses(): Expense[] {
    return safeGet(KEYS.EXPENSES, INITIAL_EXPENSES);
  },
  saveExpenses(expenses: Expense[]): void {
    safeSet(KEYS.EXPENSES, expenses);
  },

  getReturns(): SalesReturn[] {
    return safeGet(KEYS.RETURNS, INITIAL_RETURNS);
  },
  saveReturns(returns: SalesReturn[]): void {
    safeSet(KEYS.RETURNS, returns);
  },

  getMovements(): StockMovement[] {
    return safeGet(KEYS.MOVEMENTS, INITIAL_MOVEMENTS);
  },
  saveMovements(movements: StockMovement[]): void {
    safeSet(KEYS.MOVEMENTS, movements);
  },

  resetAllData(): void {
    this.initializeSeedData(true);
  },
};
