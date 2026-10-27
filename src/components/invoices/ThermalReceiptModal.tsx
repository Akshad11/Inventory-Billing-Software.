'use client';

import React from 'react';
import { Modal } from '../ui/Modal';
import { SalesInvoice } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDateTime } from '../../services/calculations';
import { Printer } from 'lucide-react';

interface ThermalReceiptModalProps {
  invoice: SalesInvoice | null;
  onClose: () => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({ invoice, onClose }) => {
  const { settings } = useApp();

  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={!!invoice}
      onClose={onClose}
      title="POS Counter Receipt"
      subtitle="80mm Thermal Receipt Layout"
      maxWidth="sm"
    >
      <div className="space-y-4">
        {/* Action button */}
        <div className="flex justify-end no-print">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Receipt
          </button>
        </div>

        {/* 80mm Receipt Slip Preview */}
        <div className="printable-area bg-white border border-dashed border-slate-400 p-5 rounded font-mono text-[11px] leading-tight text-slate-900 mx-auto max-w-[320px]">
          {/* Header */}
          <div className="text-center pb-3 border-b border-dashed border-slate-400">
            <h2 className="text-sm font-bold tracking-tight uppercase">{settings.businessName}</h2>
            <p className="text-[10px] text-slate-600">{settings.tagline}</p>
            <p className="text-[10px] text-slate-500 mt-1">{settings.address}, {settings.city}</p>
            <p className="text-[10px] text-slate-700 font-bold">GSTIN: {settings.gstin}</p>
            <p className="text-[10px] text-slate-500">Ph: {settings.phone}</p>
          </div>

          {/* Receipt Info */}
          <div className="py-2.5 border-b border-dashed border-slate-400 text-[10px] space-y-0.5">
            <div className="flex justify-between">
              <span>Bill No:</span>
              <span className="font-bold">{invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span>{formatDateTime(invoice.date)}</span>
            </div>
            <div className="flex justify-between">
              <span>Customer:</span>
              <span className="truncate max-w-[150px]">{invoice.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>Pay Mode:</span>
              <span className="font-semibold">{invoice.paymentMethod}</span>
            </div>
          </div>

          {/* Items Header */}
          <div className="py-2 border-b border-slate-900 font-bold flex justify-between text-[10px]">
            <span className="w-1/2">ITEM</span>
            <span className="w-1/6 text-center">QTY</span>
            <span className="w-1/3 text-right">AMT</span>
          </div>

          {/* Item Lines */}
          <div className="py-2 border-b border-dashed border-slate-400 space-y-1.5 text-[10px]">
            {invoice.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start">
                <div className="w-1/2 pr-1">
                  <div className="font-semibold truncate">{item.productName}</div>
                  <div className="text-[9px] text-slate-500">
                    @{formatCurrency(item.unitPrice)}
                    {item.discountPercent > 0 ? ` (-${item.discountPercent}%)` : ''}
                  </div>
                </div>
                <div className="w-1/6 text-center">{item.quantity}</div>
                <div className="w-1/3 text-right font-semibold">{formatCurrency(item.lineTotal)}</div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="py-2 border-b border-dashed border-slate-400 space-y-1 text-[10px]">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{formatCurrency(invoice.subtotal)}</span>
            </div>
            {invoice.totalDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount:</span>
                <span>-{formatCurrency(invoice.totalDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>GST Tax:</span>
              <span>{formatCurrency(invoice.totalTax)}</span>
            </div>
            {invoice.roundOff !== 0 && (
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>Round Off:</span>
                <span>{formatCurrency(invoice.roundOff)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold border-t border-slate-900 pt-1.5 mt-1">
              <span>TOTAL:</span>
              <span>{formatCurrency(invoice.grandTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>PAID:</span>
              <span className="font-semibold">{formatCurrency(invoice.amountPaid)}</span>
            </div>
            {invoice.balanceDue > 0 && (
              <div className="flex justify-between font-bold text-rose-600">
                <span>DUE:</span>
                <span>{formatCurrency(invoice.balanceDue)}</span>
              </div>
            )}
          </div>

          {/* Barcode Simulation & Footer */}
          <div className="pt-3 text-center space-y-1 text-[9px] text-slate-500">
            {/* Visual barcode representation */}
            <div className="flex justify-center items-center gap-0.5 h-7 my-1 text-slate-800">
              {Array.from({ length: 32 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-full ${i % 3 === 0 ? 'w-1 bg-slate-900' : i % 2 === 0 ? 'w-0.5 bg-slate-800' : 'w-0.5 bg-slate-400'}`}
                />
              ))}
            </div>
            <p className="font-mono">{invoice.invoiceNumber}</p>
            <p className="mt-1">{settings.invoiceFooter}</p>
            <p className="italic">*** THANK YOU VISIT AGAIN ***</p>
          </div>
        </div>
      </div>
    </Modal>
  );
};
