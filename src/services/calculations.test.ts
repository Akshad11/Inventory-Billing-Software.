import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  formatDate,
  calculateLineItem,
  calculateInvoiceTotals,
  hasSufficientStock,
  calculateProfitAndMargin,
} from './calculations';
import { InvoiceItem } from '../types';

test('formatCurrency formats Indian Rupee amounts correctly with comma separation', () => {
  assert.equal(formatCurrency(0), '₹0.00');
  assert.equal(formatCurrency(450), '₹450.00');
  assert.equal(formatCurrency(1250), '₹1,250.00');
  assert.equal(formatCurrency(75420.5), '₹75,420.50');
  assert.equal(formatCurrency(1450200), '₹14,50,200.00');
  assert.equal(formatCurrency(-500), '-₹500.00');
});

test('formatDate correctly transforms ISO strings into DD/MM/YYYY format', () => {
  assert.equal(formatDate('2026-10-27T10:00:00Z'), '27/10/2026');
  assert.equal(formatDate('2026-01-05'), '05/01/2026');
  assert.equal(formatDate(''), '-');
});

test('calculateLineItem computes discount, taxable amount, tax and lineTotal', () => {
  // 10 units at ₹100, 10% discount, 18% tax
  // Gross = 1000
  // Discount = 100
  // Taxable = 900
  // Tax (18%) = 162
  // Line total = 1062
  const result = calculateLineItem(10, 100, 10, 18);
  assert.equal(result.discountAmount, 100);
  assert.equal(result.taxableAmount, 900);
  assert.equal(result.taxAmount, 162);
  assert.equal(result.lineTotal, 1062);
});

test('calculateInvoiceTotals calculates multi-item bill with CGST and SGST split and round-off', () => {
  const item1: InvoiceItem = {
    productId: 'p1',
    sku: 'SKU1',
    productName: 'Item A',
    barcode: '111',
    unit: 'Pcs',
    quantity: 2,
    unitPrice: 500, // gross 1000
    purchasePrice: 350,
    discountPercent: 0,
    discountAmount: 0,
    taxRate: 18,
    taxAmount: 180,
    lineTotal: 1180,
  };

  const item2: InvoiceItem = {
    productId: 'p2',
    sku: 'SKU2',
    productName: 'Item B',
    barcode: '222',
    unit: 'Box',
    quantity: 1,
    unitPrice: 200,
    purchasePrice: 120,
    discountPercent: 10,
    discountAmount: 20, // taxable 180
    taxRate: 12,
    taxAmount: 21.6,
    lineTotal: 201.6,
  };

  const totals = calculateInvoiceTotals([item1, item2], 0, false);
  assert.equal(totals.subtotal, 1200);
  assert.equal(totals.itemDiscountTotal, 20);
  assert.equal(totals.taxableSubtotal, 1180);
  assert.equal(totals.roundOff, 0.4);
  assert.equal(totals.grandTotal, 1382);
  assert.equal(totals.taxSummary.length, 2);

  // Check intrastate CGST + SGST split
  const tax18 = totals.taxSummary.find((t) => t.rate === 18);
  assert.ok(tax18);
  assert.equal(tax18.cgst, 90);
  assert.equal(tax18.sgst, 90);
  assert.equal(tax18.igst, 0);
});

test('hasSufficientStock guards against overselling', () => {
  assert.equal(hasSufficientStock(15, 10), true);
  assert.equal(hasSufficientStock(5, 5), true);
  assert.equal(hasSufficientStock(3, 10), false);
  assert.equal(hasSufficientStock(0, 1), false);
});

test('calculateProfitAndMargin calculates gross profit and margin percent', () => {
  const res = calculateProfitAndMargin(10000, 7000);
  assert.equal(res.grossProfit, 3000);
  assert.equal(res.grossMarginPercent, 30);
});
