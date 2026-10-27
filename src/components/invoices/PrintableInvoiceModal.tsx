'use client';

import React from 'react';
import { Modal } from '../ui/Modal';
import { SalesInvoice } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../services/calculations';
import { generateInvoicePdf } from '../../services/pdfGenerator';
import { Printer, Download, Share2, Check } from 'lucide-react';

interface PrintableInvoiceModalProps {
  invoice: SalesInvoice | null;
  onClose: () => void;
}

export const PrintableInvoiceModal: React.FC<PrintableInvoiceModalProps> = ({ invoice, onClose }) => {
  const { settings, addToast } = useApp();
  const [copied, setCopied] = React.useState(false);

  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    generateInvoicePdf(invoice, settings);
    addToast(`Invoice PDF ${invoice.invoiceNumber}.pdf generated.`, 'success');
  };

  const handleShare = () => {
    navigator.clipboard.writeText(
      `Tax Invoice: ${invoice.invoiceNumber} | Total: ${formatCurrency(invoice.grandTotal)} | Status: ${invoice.paymentStatus}`
    );
    setCopied(true);
    addToast('Invoice summary copied to clipboard.', 'info');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Modal
      isOpen={!!invoice}
      onClose={onClose}
      title={`Tax Invoice - ${invoice.invoiceNumber}`}
      subtitle="Authorized Commercial Tax Invoice / Bill of Supply"
      maxWidth="4xl"
    >
      <div className="space-y-6">
        {/* Modal Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Status:</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                invoice.paymentStatus === 'Paid'
                  ? 'bg-emerald-100 text-emerald-800'
                  : invoice.paymentStatus === 'Partially Paid'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {invoice.paymentStatus}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5 text-slate-500" />}
              {copied ? 'Copied' : 'Share'}
            </button>
            <button
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Invoice
            </button>
          </div>
        </div>

        {/* Printable Document Paper Area */}
        <div className="printable-area bg-white border border-slate-300 p-8 rounded-lg shadow-xs text-slate-900 font-sans text-xs">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-800 pb-5">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{settings.businessName}</h1>
              <p className="text-xs text-slate-600 mt-0.5">{settings.tagline}</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                {settings.address}, {settings.city}, {settings.state} - {settings.pincode}
              </p>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                GSTIN: <span className="font-mono font-bold text-slate-900">{settings.gstin}</span> | State Code: {settings.stateCode}
              </p>
              <p className="text-xs text-slate-500">Phone: {settings.phone} | Email: {settings.email}</p>
            </div>

            <div className="text-right">
              <span className="inline-block bg-slate-900 text-white font-bold px-3 py-1 rounded text-sm tracking-wide">
                TAX INVOICE
              </span>
              <p className="text-xs text-slate-500 mt-2">Original for Recipient</p>
              <p className="text-sm font-bold text-slate-900 mt-1"># {invoice.invoiceNumber}</p>
              <p className="text-xs text-slate-600 mt-0.5">Date: {formatDate(invoice.date)}</p>
              <p className="text-xs text-slate-600">Mode: {invoice.paymentMethod}</p>
            </div>
          </div>

          {/* Customer / Billed To */}
          <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">BILLED TO</span>
              <h3 className="text-sm font-bold text-slate-900 mt-0.5">{invoice.customerName}</h3>
              <p className="text-slate-600 mt-0.5">{invoice.customerAddress || 'Panaji, Goa'}</p>
              <p className="text-slate-600">Phone: {invoice.customerPhone || 'N/A'}</p>
              {invoice.customerGstin && (
                <p className="text-slate-700 font-medium mt-0.5">
                  GSTIN: <span className="font-mono font-semibold">{invoice.customerGstin}</span>
                </p>
              )}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/70 text-right space-y-1">
              <div>
                <span className="text-slate-500">Invoice No:</span>{' '}
                <span className="font-semibold text-slate-800">{invoice.invoiceNumber}</span>
              </div>
              <div>
                <span className="text-slate-500">Invoice Date:</span>{' '}
                <span className="font-semibold text-slate-800">{formatDate(invoice.date)}</span>
              </div>
              <div>
                <span className="text-slate-500">Payment Status:</span>{' '}
                <span className="font-bold text-slate-900">{invoice.paymentStatus.toUpperCase()}</span>
              </div>
              {invoice.paymentReference && (
                <div>
                  <span className="text-slate-500">Ref/UTR:</span>{' '}
                  <span className="font-mono text-slate-800">{invoice.paymentReference}</span>
                </div>
              )}
            </div>
          </div>

          {/* Items Table */}
          <div className="py-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-300 bg-slate-50 text-[11px] font-bold text-slate-700">
                  <th className="py-2 px-2 text-center w-8">#</th>
                  <th className="py-2 px-3">Item Description</th>
                  <th className="py-2 px-2">SKU</th>
                  <th className="py-2 px-2 text-center">Qty</th>
                  <th className="py-2 px-2 text-right">Unit Price</th>
                  <th className="py-2 px-2 text-right">Disc %</th>
                  <th className="py-2 px-2 text-right">GST %</th>
                  <th className="py-2 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoice.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-2 px-2 text-center text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-3 font-medium text-slate-900">
                      <div>{item.productName}</div>
                      {item.barcode && <div className="text-[10px] text-slate-400 font-mono">Barcode: {item.barcode}</div>}
                    </td>
                    <td className="py-2 px-2 text-slate-500 font-mono text-[11px]">{item.sku}</td>
                    <td className="py-2 px-2 text-center font-semibold text-slate-800">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-600">
                      {item.discountPercent > 0 ? `${item.discountPercent}%` : '-'}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-slate-600">{item.taxRate}%</td>
                    <td className="py-2 px-3 text-right font-bold text-slate-900 font-mono">
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tax Breakdown & Totals */}
          <div className="grid grid-cols-12 gap-6 pt-3 border-t border-slate-200">
            {/* Left: GST Summary & Bank info */}
            <div className="col-span-7 space-y-3">
              {invoice.taxSummary && invoice.taxSummary.length > 0 && (
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    GST TAX BREAKDOWN
                  </span>
                  <table className="w-full text-[10px] text-left">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-200">
                        <th className="pb-1">Rate</th>
                        <th className="pb-1 text-right">Taxable</th>
                        <th className="pb-1 text-right">CGST</th>
                        <th className="pb-1 text-right">SGST</th>
                        <th className="pb-1 text-right">Total Tax</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.taxSummary.map((t, i) => (
                        <tr key={i} className="text-slate-700">
                          <td className="py-0.5">{t.rate}%</td>
                          <td className="py-0.5 text-right font-mono">{formatCurrency(t.taxableAmount)}</td>
                          <td className="py-0.5 text-right font-mono">{formatCurrency(t.cgst)}</td>
                          <td className="py-0.5 text-right font-mono">{formatCurrency(t.sgst)}</td>
                          <td className="py-0.5 text-right font-mono font-medium">{formatCurrency(t.totalTax)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="text-[11px] text-slate-600 space-y-0.5 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <p className="font-bold text-slate-800">Bank Details for Direct Payment:</p>
                <p>Bank: {settings.bankName} | A/C No: <span className="font-mono font-semibold">{settings.accountNumber}</span></p>
                <p>IFSC: <span className="font-mono font-semibold">{settings.ifscCode}</span> | UPI: {settings.upiId}</p>
              </div>
            </div>

            {/* Right: Financial Totals */}
            <div className="col-span-5 space-y-1.5 text-right">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-mono">{formatCurrency(invoice.subtotal)}</span>
              </div>
              {invoice.totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Total Discount:</span>
                  <span className="font-mono">-{formatCurrency(invoice.totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Total GST Tax:</span>
                <span className="font-mono">{formatCurrency(invoice.totalTax)}</span>
              </div>
              {invoice.roundOff !== 0 && (
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Round Off:</span>
                  <span className="font-mono">{formatCurrency(invoice.roundOff)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 border-t-2 border-slate-800 pt-2 pb-1">
                <span>Grand Total:</span>
                <span className="font-mono">{formatCurrency(invoice.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-slate-700 font-medium">
                <span>Amount Paid:</span>
                <span className="font-mono text-emerald-700">{formatCurrency(invoice.amountPaid)}</span>
              </div>
              {invoice.balanceDue > 0 && (
                <div className="flex justify-between text-rose-700 font-bold border-t border-slate-200 pt-1">
                  <span>Balance Due:</span>
                  <span className="font-mono">{formatCurrency(invoice.balanceDue)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer Terms & Signatory */}
          <div className="mt-8 pt-4 border-t border-slate-200 flex justify-between items-end text-[10px] text-slate-500">
            <div className="max-w-md">
              <p className="font-semibold text-slate-700">Terms & Conditions:</p>
              <p className="whitespace-pre-line mt-0.5">{settings.termsAndConditions}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-slate-800 text-xs">For {settings.businessName}</p>
              <div className="h-10"></div>
              <p className="border-t border-slate-300 pt-1 text-slate-600">Authorized Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
