import { InvoiceItem, TaxBreakdown } from '../types';

/**
 * Format currency into Indian Rupees format (₹ 1,23,456.00)
 */
export function formatCurrency(amount: number, symbol = '₹'): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return `${symbol}0.00`;
  }
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const parts = absAmount.toFixed(2).split('.');
  let integerPart = parts[0];
  const decimalPart = parts[1];

  // Indian numbering system formatting
  // Last 3 digits grouped, then 2 digits grouped
  if (integerPart.length > 3) {
    const lastThree = integerPart.substring(integerPart.length - 3);
    const remaining = integerPart.substring(0, integerPart.length - 3);
    const withCommas = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    integerPart = withCommas + ',' + lastThree;
  }

  return `${isNegative ? '-' : ''}${symbol}${integerPart}.${decimalPart}`;
}

/**
 * Format date string to DD/MM/YYYY
 */
export function formatDate(dateStr: string | Date): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Format date with time
 */
export function formatDateTime(dateStr: string | Date): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '-';
  const dateFormatted = formatDate(d);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${dateFormatted} ${hours}:${minutes}`;
}

/**
 * Calculate line item values: discount, taxable amount, tax, and total
 */
export function calculateLineItem(
  quantity: number,
  unitPrice: number,
  discountPercent = 0,
  taxRate = 0
): {
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
} {
  const gross = quantity * unitPrice;
  const discountAmount = Math.round((gross * (discountPercent / 100)) * 100) / 100;
  const taxableAmount = gross - discountAmount;
  const taxAmount = Math.round((taxableAmount * (taxRate / 100)) * 100) / 100;
  const lineTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

  return {
    discountAmount,
    taxableAmount,
    taxAmount,
    lineTotal,
  };
}

/**
 * Calculate complete invoice totals with tax breakdown and round-off
 */
export function calculateInvoiceTotals(
  items: InvoiceItem[],
  additionalDiscountPercent = 0,
  isInterstate = false
): {
  subtotal: number;
  itemDiscountTotal: number;
  taxableSubtotal: number;
  additionalDiscountAmount: number;
  totalDiscount: number;
  taxSummary: TaxBreakdown[];
  totalTax: number;
  roundOff: number;
  grandTotal: number;
} {
  let subtotal = 0;
  let itemDiscountTotal = 0;

  items.forEach((item) => {
    subtotal += item.quantity * item.unitPrice;
    itemDiscountTotal += item.discountAmount;
  });

  const grossAfterItemDiscounts = subtotal - itemDiscountTotal;
  const additionalDiscountAmount =
    Math.round((grossAfterItemDiscounts * (additionalDiscountPercent / 100)) * 100) / 100;
  const totalDiscount = itemDiscountTotal + additionalDiscountAmount;

  // Proportionally allocate additional discount to tax calculation buckets
  const taxBuckets: Record<number, number> = {};
  items.forEach((item) => {
    const itemNet = item.quantity * item.unitPrice - item.discountAmount;
    // Ratio of net item after additional discount
    const factor = grossAfterItemDiscounts > 0 ? (grossAfterItemDiscounts - additionalDiscountAmount) / grossAfterItemDiscounts : 1;
    const effectiveTaxable = itemNet * factor;
    taxBuckets[item.taxRate] = (taxBuckets[item.taxRate] || 0) + effectiveTaxable;
  });

  const taxSummary: TaxBreakdown[] = Object.entries(taxBuckets).map(([rateStr, taxable]) => {
    const rate = parseFloat(rateStr);
    const tax = Math.round((taxable * (rate / 100)) * 100) / 100;
    if (isInterstate) {
      return {
        rate,
        taxableAmount: Math.round(taxable * 100) / 100,
        cgst: 0,
        sgst: 0,
        igst: tax,
        totalTax: tax,
      };
    } else {
      const halfTax = Math.round((tax / 2) * 100) / 100;
      return {
        rate,
        taxableAmount: Math.round(taxable * 100) / 100,
        cgst: halfTax,
        sgst: tax - halfTax, // preserve exact sum
        igst: 0,
        totalTax: tax,
      };
    }
  });

  const totalTax = taxSummary.reduce((sum, t) => sum + t.totalTax, 0);
  const netBeforeRound = grossAfterItemDiscounts - additionalDiscountAmount + totalTax;
  const grandTotal = Math.round(netBeforeRound);
  const roundOff = Math.round((grandTotal - netBeforeRound) * 100) / 100;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    itemDiscountTotal: Math.round(itemDiscountTotal * 100) / 100,
    taxableSubtotal: Math.round((grossAfterItemDiscounts - additionalDiscountAmount) * 100) / 100,
    additionalDiscountAmount,
    totalDiscount: Math.round(totalDiscount * 100) / 100,
    taxSummary,
    totalTax: Math.round(totalTax * 100) / 100,
    roundOff,
    grandTotal,
  };
}

/**
 * Validate that product has sufficient stock for sale
 */
export function hasSufficientStock(currentStock: number, requestedQuantity: number): boolean {
  return currentStock >= requestedQuantity;
}

/**
 * Calculate Gross Profit and Margin
 */
export function calculateProfitAndMargin(
  revenue: number,
  costOfGoodsSold: number
): { grossProfit: number; grossMarginPercent: number } {
  const grossProfit = revenue - costOfGoodsSold;
  const grossMarginPercent = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  return {
    grossProfit: Math.round(grossProfit * 100) / 100,
    grossMarginPercent: Math.round(grossMarginPercent * 10) / 10,
  };
}
