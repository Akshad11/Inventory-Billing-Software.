export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Credit' | 'Split' | 'Cheque';

export type ProductStatus = 'active' | 'inactive';

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  taxRate: number; // in percentage, e.g. 5, 12, 18
  openingStock: number;
  currentStock: number;
  minStockThreshold: number;
  supplierId: string;
  supplierName: string;
  location: string;
  status: ProductStatus;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  gstin?: string;
  creditLimit: number;
  paymentTerms: string;
  openingBalance: number;
  currentBalance: number; // positive = customer owes business (receivable)
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  companyName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  gstin: string;
  paymentTerms: string;
  openingBalance: number;
  currentBalance: number; // positive = business owes supplier (payable)
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface InvoiceItem {
  productId: string;
  sku: string;
  productName: string;
  barcode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  purchasePrice: number; // cost at time of sale
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  lineTotal: number;
}

export interface TaxBreakdown {
  rate: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
}

export type InvoicePaymentStatus = 'Paid' | 'Partially Paid' | 'Unpaid' | 'Cancelled' | 'Returned';

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerGstin?: string;
  customerAddress: string;
  items: InvoiceItem[];
  subtotal: number;
  itemDiscountTotal: number;
  additionalDiscountPercent: number;
  additionalDiscountAmount: number;
  totalDiscount: number;
  taxSummary: TaxBreakdown[];
  totalTax: number;
  roundOff: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: InvoicePaymentStatus;
  notes?: string;
  isDraft?: boolean;
  createdAt: string;
}

export interface PurchaseItem {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  quantity: number;
  unitCost: number;
  taxRate: number;
  taxAmount: number;
  lineTotal: number;
}

export type PurchaseStatus = 'Draft' | 'Ordered' | 'Received' | 'Cancelled';

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  expectedDeliveryDate: string;
  items: PurchaseItem[];
  subtotal: number;
  taxTotal: number;
  discountTotal: number;
  freightCharges: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  status: PurchaseStatus;
  receivedDate?: string;
  notes?: string;
}

export type TransactionType = 'Customer Receipt' | 'Supplier Payment' | 'Customer Refund' | 'Supplier Refund';

export interface PaymentTransaction {
  id: string;
  receiptNumber: string;
  type: TransactionType;
  partyId: string;
  partyName: string;
  referenceInvoiceOrPoId?: string;
  referenceDocNumber?: string;
  date: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNo?: string;
  notes?: string;
}

export interface ReturnItem {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  refundAmount: number;
  condition: 'Restockable' | 'Damaged/Defective';
}

export interface SalesReturn {
  id: string;
  returnNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  date: string;
  items: ReturnItem[];
  totalRefundAmount: number;
  refundType: 'Store Credit / Credit Note' | 'Cash Refund' | 'Bank Refund';
  reason: 'Defective' | 'Wrong Item' | 'Customer Changed Mind' | 'Expired' | 'Damaged in Transit';
  notes?: string;
}

export type StockMovementType =
  | 'Sale'
  | 'Purchase'
  | 'Sale Return'
  | 'Purchase Return'
  | 'Manual Adjustment'
  | 'Transfer'
  | 'Opening Balance';

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  sku: string;
  type: StockMovementType;
  quantityDelta: number;
  resultingStock: number;
  reason: string;
  referenceDoc?: string;
  location?: string;
}

export type ExpenseCategory =
  | 'Rent'
  | 'Electricity & Water'
  | 'Staff Salary'
  | 'Packaging'
  | 'Logistics'
  | 'Maintenance'
  | 'Marketing'
  | 'Office Supplies'
  | 'Software & Subscriptions'
  | 'Miscellaneous';

export interface Expense {
  id: string;
  expenseNumber: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  gstin: string;
  stateCode: string; // e.g. "30" for Goa
  currency: string;
  currencySymbol: string;
  invoicePrefix: string;
  poPrefix: string;
  defaultTaxRate: number;
  isGstEnabled: boolean;
  invoiceFooter: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  termsAndConditions: string;
  defaultCategories: string[];
  defaultBrands: string[];
  defaultUnits: string[];
  defaultWarehouses: string[];
  lowStockGlobalThreshold: number;
}
