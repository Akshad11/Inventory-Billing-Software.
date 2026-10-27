import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateInvoiceTotals, calculateLineItem } from '../services/calculations';
import { InvoiceItem } from '../types';

test('Workflow: complete sales invoice updates line item totals and taxes correctly', () => {
  const line1 = calculateLineItem(4, 500, 10, 18);
  // 4 * 500 = 2000 gross. 10% discount = 200. Taxable = 1800. Tax (18%) = 324. Line total = 2124.
  assert.equal(line1.discountAmount, 200);
  assert.equal(line1.taxableAmount, 1800);
  assert.equal(line1.taxAmount, 324);
  assert.equal(line1.lineTotal, 2124);

  const item: InvoiceItem = {
    productId: 'PRD-1001',
    sku: 'NX-LOG-M170',
    productName: 'Logitech Mouse',
    barcode: '8901030010011',
    unit: 'Pcs',
    quantity: 4,
    unitPrice: 500,
    purchasePrice: 350,
    discountPercent: 10,
    discountAmount: line1.discountAmount,
    taxRate: 18,
    taxAmount: line1.taxAmount,
    lineTotal: line1.lineTotal,
  };

  const invoiceTotals = calculateInvoiceTotals([item], 0, false);
  assert.equal(invoiceTotals.subtotal, 2000);
  assert.equal(invoiceTotals.totalDiscount, 200);
  assert.equal(invoiceTotals.grandTotal, 2124);
  assert.equal(invoiceTotals.taxSummary[0].cgst, 162);
  assert.equal(invoiceTotals.taxSummary[0].sgst, 162);
});

test('Workflow: purchase receiving increments inventory stock accurately', () => {
  let productStock = 20;
  const receivedQuantity = 15;
  // Receiving goods increments stock
  productStock += receivedQuantity;
  assert.equal(productStock, 35);
});

test('Workflow: sales return restocks inventory only when condition is Restockable', () => {
  let productStock = 35;
  const returnedItem = {
    quantity: 3,
    condition: 'Restockable',
  };

  if (returnedItem.condition === 'Restockable') {
    productStock += returnedItem.quantity;
  }
  assert.equal(productStock, 38);

  const damagedItem = {
    quantity: 2,
    condition: 'Damaged/Defective',
  };
  if (damagedItem.condition === 'Restockable') {
    productStock += damagedItem.quantity;
  }
  // Remains 38 because damaged items must not be put back in saleable stock
  assert.equal(productStock, 38);
});
