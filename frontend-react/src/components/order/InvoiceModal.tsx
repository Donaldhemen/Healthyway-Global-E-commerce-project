import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { orderService } from '../../services/orderService';
import { InvoiceResponse } from '../../types';
import { useToast } from '../../context/ToastContext';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderNumber: string;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  isOpen,
  onClose,
  orderNumber,
}) => {
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen && orderNumber) {
      setIsLoading(true);
      orderService
        .getInvoice(orderNumber)
        .then((data) => setInvoice(data))
        .catch((err) => {
          showToast(err.message || 'Invoice not found', 'error');
        })
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, orderNumber, showToast]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Commercial Tax Invoice"
      subtitle={`Official Transaction Record • ${orderNumber}`}
      maxWidth="3xl"
    >
      {isLoading ? (
        <div className="py-16 text-center text-xs text-slate-500">
          <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Generating official tax invoice snapshot...
        </div>
      ) : invoice ? (
        <div className="space-y-6 text-xs text-slate-800 font-sans print:p-0">
          
          {/* Printable Invoice Header */}
          <div className="flex justify-between items-start pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl">🌿</span>
                <span className="font-black text-slate-900 text-sm tracking-tight">{invoice.company_name}</span>
              </div>
              <p className="text-[11px] text-slate-500">{invoice.company_address}</p>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">TIN: {invoice.company_tax_id}</p>
            </div>
            <div className="text-right">
              <span className="font-mono text-base font-black text-brand-900 block">{invoice.invoice_number}</span>
              <span className="text-slate-500 text-[11px]">Date: {new Date(invoice.invoice_date).toLocaleDateString('en-GB')}</span>
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 mt-1">
                Status: {invoice.payment_status}
              </span>
            </div>
          </div>

          {/* Billed To / Shipping Destination */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block mb-1">Customer Details:</span>
              <p className="font-extrabold text-slate-900">{invoice.customer_name}</p>
              <p className="text-slate-600">{invoice.customer_email}</p>
              <p className="text-slate-600 font-mono">{invoice.customer_phone}</p>
            </div>
            <div>
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block mb-1">Consignment Destination:</span>
              <p className="text-slate-700 leading-relaxed">{invoice.shipping_address}</p>
              {invoice.waybill_number && (
                <p className="text-brand-800 font-mono font-bold text-[11px] mt-1">
                  Waybill: {invoice.waybill_number}
                </p>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-600">
                <th className="p-2.5 text-left font-bold">SKU</th>
                <th className="p-2.5 text-left font-bold">Description</th>
                <th className="p-2.5 text-center font-bold">Qty</th>
                <th className="p-2.5 text-right font-bold">Unit Price</th>
                <th className="p-2.5 text-right font-bold">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items.map((it, idx) => (
                <tr key={idx}>
                  <td className="p-2.5 font-mono text-[11px] text-slate-500">{it.sku}</td>
                  <td className="p-2.5 font-semibold text-slate-900">{it.description}</td>
                  <td className="p-2.5 text-center font-bold">{it.quantity}</td>
                  <td className="p-2.5 text-right"><CurrencyDisplay amount={it.unit_price_ngn} /></td>
                  <td className="p-2.5 text-right font-black"><CurrencyDisplay amount={it.line_total_ngn} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Summary */}
          <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <CurrencyDisplay amount={invoice.subtotal_ngn} className="font-bold text-slate-900" />
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping:</span>
                <span className="font-bold text-slate-900">
                  {invoice.delivery_fee_ngn === 0 ? 'FREE' : <CurrencyDisplay amount={invoice.delivery_fee_ngn} />}
                </span>
              </div>
              {invoice.discount_total_ngn > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount:</span>
                  <span>- <CurrencyDisplay amount={invoice.discount_total_ngn} /></span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total:</span>
                <CurrencyDisplay amount={invoice.grand_total_ngn} className="text-brand-900" />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 print:hidden">
            <button
              onClick={handlePrint}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2"
            >
              <span>🖨️</span>
              <span>Print Tax Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
            >
              Close
            </button>
          </div>

        </div>
      ) : null}
    </Modal>
  );
};

