import { jsPDF } from 'jspdf';
import { SalesInvoice, BusinessSettings } from '../types';
import { formatCurrency, formatDate } from './calculations';

/**
 * Generate a genuine downloadable A4 Tax Invoice PDF using jsPDF
 */
export function generateInvoicePdf(invoice: SalesInvoice, settings: BusinessSettings): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Header Background bar
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(margin, margin, contentWidth, 22, 'F');

  // Business Name in header
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.businessName.toUpperCase(), margin + 6, margin + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(settings.tagline || 'Tax Invoice / Retail Bill of Supply', margin + 6, margin + 15);

  // Right side header label
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('TAX INVOICE', pageWidth - margin - 6, margin + 10, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(226, 232, 240);
  doc.text(`Original for Recipient`, pageWidth - margin - 6, margin + 16, { align: 'right' });

  // Two columns below header: Supplier Details & Invoice Meta
  let y = margin + 28;

  // Seller box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth * 0.52, 38, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('SOLD BY / SUPPLIER:', margin + 4, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(settings.businessName, margin + 4, y + 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`${settings.address}, ${settings.city}, ${settings.state} - ${settings.pincode}`, margin + 4, y + 17);
  doc.text(`Phone: ${settings.phone}  |  Email: ${settings.email}`, margin + 4, y + 22);
  doc.setFont('helvetica', 'bold');
  doc.text(`GSTIN: ${settings.gstin} (State Code: ${settings.stateCode})`, margin + 4, y + 28);
  doc.setFont('helvetica', 'normal');
  doc.text(`Place of Supply: ${settings.state}`, margin + 4, y + 33);

  // Invoice Details box (Right side)
  const rightBoxX = margin + contentWidth * 0.54;
  const rightBoxW = contentWidth * 0.46;
  doc.roundedRect(rightBoxX, y, rightBoxW, 38, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('INVOICE DETAILS:', rightBoxX + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Invoice No:', rightBoxX + 4, y + 13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.invoiceNumber, rightBoxX + 28, y + 13);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Date:', rightBoxX + 4, y + 19);
  doc.setTextColor(15, 23, 42);
  doc.text(formatDate(invoice.date), rightBoxX + 28, y + 19);

  doc.setTextColor(71, 85, 105);
  doc.text('Payment Status:', rightBoxX + 4, y + 25);
  doc.setFont('helvetica', 'bold');
  if (invoice.paymentStatus === 'Paid') {
    doc.setTextColor(22, 101, 52); // green
  } else if (invoice.paymentStatus === 'Partially Paid') {
    doc.setTextColor(180, 83, 9); // amber
  } else {
    doc.setTextColor(185, 28, 28); // red
  }
  doc.text(`${invoice.paymentStatus.toUpperCase()} (${invoice.paymentMethod})`, rightBoxX + 28, y + 25);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Payment Ref:', rightBoxX + 4, y + 31);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.paymentReference || 'N/A', rightBoxX + 28, y + 31);

  // Customer / Bill-To Box
  y += 42;
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('BILLED TO / CUSTOMER:', margin + 4, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(invoice.customerName, margin + 4, y + 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Phone: ${invoice.customerPhone || 'N/A'}  |  Address: ${invoice.customerAddress || 'Panaji, Goa'}`, margin + 4, y + 17);
  if (invoice.customerGstin) {
    doc.setFont('helvetica', 'bold');
    doc.text(`Customer GSTIN: ${invoice.customerGstin}`, margin + 4, y + 22);
  } else {
    doc.text(`Customer Type: Unregistered Retail Consumer`, margin + 4, y + 22);
  }

  // Items Table Header
  y += 28;
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y + 8, margin + contentWidth, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  const colX = {
    sno: margin + 3,
    item: margin + 12,
    sku: margin + 85,
    qty: margin + 112,
    rate: margin + 130,
    tax: margin + 150,
    total: margin + contentWidth - 3,
  };

  doc.text('#', colX.sno, y + 5.5);
  doc.text('Item Description', colX.item, y + 5.5);
  doc.text('SKU', colX.sku, y + 5.5);
  doc.text('Qty', colX.qty, y + 5.5);
  doc.text('Price (₹)', colX.rate, y + 5.5);
  doc.text('GST %', colX.tax, y + 5.5);
  doc.text('Total (₹)', colX.total, y + 5.5, { align: 'right' });

  // Items Table Rows
  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  invoice.items.forEach((item, index) => {
    const rowY = y + index * 7 + 5;
    doc.setTextColor(100, 116, 139);
    doc.text(String(index + 1), colX.sno, rowY);

    doc.setTextColor(15, 23, 42);
    // truncate product name if too long
    const pName = item.productName.length > 42 ? item.productName.substring(0, 40) + '...' : item.productName;
    doc.text(pName, colX.item, rowY);

    doc.setTextColor(100, 116, 139);
    doc.text(item.sku || '-', colX.sku, rowY);

    doc.setTextColor(15, 23, 42);
    doc.text(`${item.quantity} ${item.unit}`, colX.qty, rowY);
    doc.text(item.unitPrice.toFixed(2), colX.rate, rowY);
    doc.text(`${item.taxRate}%`, colX.tax, rowY);
    doc.text(item.lineTotal.toFixed(2), colX.total, rowY, { align: 'right' });

    // subtle separator line
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y + index * 7 + 7, margin + contentWidth, y + index * 7 + 7);
  });

  const tableBottomY = y + invoice.items.length * 7 + 4;

  // Summary and Bank details section
  let summaryY = tableBottomY;

  // Bank Details (Left side)
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, summaryY, contentWidth * 0.52, 42, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('BANK & PAYMENT DETAILS:', margin + 4, summaryY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Bank Name: ${settings.bankName}`, margin + 4, summaryY + 12);
  doc.text(`A/C No: ${settings.accountNumber}`, margin + 4, summaryY + 17);
  doc.text(`IFSC Code: ${settings.ifscCode}`, margin + 4, summaryY + 22);
  doc.text(`UPI ID: ${settings.upiId}`, margin + 4, summaryY + 27);
  doc.text(`Notes: ${invoice.notes || 'Goods verified and delivered.'}`, margin + 4, summaryY + 34);

  // Totals Breakdown (Right side)
  const totX = margin + contentWidth * 0.55;
  const totW = contentWidth * 0.45;
  const valX = margin + contentWidth - 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);

  let curY = summaryY + 6;
  doc.text('Subtotal:', totX, curY);
  doc.text(formatCurrency(invoice.subtotal), valX, curY, { align: 'right' });

  if (invoice.totalDiscount > 0) {
    curY += 6;
    doc.text('Discount Applied:', totX, curY);
    doc.setTextColor(22, 101, 52);
    doc.text(`-${formatCurrency(invoice.totalDiscount)}`, valX, curY, { align: 'right' });
    doc.setTextColor(71, 85, 105);
  }

  curY += 6;
  doc.text('Taxes (GST Total):', totX, curY);
  doc.text(formatCurrency(invoice.totalTax), valX, curY, { align: 'right' });

  if (invoice.roundOff !== 0) {
    curY += 6;
    doc.text('Round Off:', totX, curY);
    doc.text(formatCurrency(invoice.roundOff), valX, curY, { align: 'right' });
  }

  curY += 8;
  doc.setFillColor(241, 245, 249);
  doc.rect(totX - 2, curY - 5, totW + 2, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Grand Total:', totX, curY + 1);
  doc.text(formatCurrency(invoice.grandTotal), valX, curY + 1, { align: 'right' });

  curY += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Amount Paid:', totX, curY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(22, 101, 52);
  doc.text(formatCurrency(invoice.amountPaid), valX, curY, { align: 'right' });

  if (invoice.balanceDue > 0) {
    curY += 6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(185, 28, 28);
    doc.text('Balance Due:', totX, curY);
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(invoice.balanceDue), valX, curY, { align: 'right' });
  }

  // Terms and Signatures footer
  const footerY = 265;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY, margin + contentWidth, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(settings.invoiceFooter, margin, footerY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(`For ${settings.businessName}`, pageWidth - margin - 5, footerY + 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Authorized Signatory', pageWidth - margin - 5, footerY + 22, { align: 'right' });

  // Save PDF file
  doc.save(`${invoice.invoiceNumber}.pdf`);
}
