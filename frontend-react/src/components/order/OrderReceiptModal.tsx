import React from 'react';
import { Modal } from '../common/Modal';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { PaymentVerifyResponse } from '../../types';

interface OrderReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiptData: PaymentVerifyResponse | null;
  onTrackOrder: (waybillNumber: string) => void;
  onViewInvoice: (orderNumber: string) => void;
}

export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({
  isOpen,
  onClose,
  receiptData,
  onTrackOrder,
  onViewInvoice,
}) => {
  if (!isOpen || !receiptData) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-emerald-800">
          <span>🎉</span>
          <span>Payment Verified & Order Confirmed!</span>
        </div>
      }
      subtitle="Your clinical wellness consignment has been routed to our Ikeja fulfillment center"
      maxWidth="md"
    >
      <div className="space-y-5 text-xs text-center py-2">
        
        {/* Success Icon */}
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl shadow-inner">
          ✓
        </div>

        <div>
          <h3 className="text-base font-black text-slate-900">Thank You for Your Order</h3>
          <p className="text-slate-500 text-xs mt-1">
            An official order receipt and warehouse dispatch notice have been generated.
          </p>
        </div>

        {/* Order Details Card */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2">
          <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200">
            <span className="text-slate-500">Order Number:</span>
            <span className="font-mono font-bold text-slate-900">{receiptData.order_number}</span>
          </div>
          <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200">
            <span className="text-slate-500">Amount Paid:</span>
            <CurrencyDisplay amount={receiptData.amount_paid_ngn} className="font-black text-slate-900 text-sm" />
          </div>
          {receiptData.waybill_number && (
            <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200 bg-emerald-50/60 -mx-4 px-4 py-2 rounded-lg">
              <span className="text-emerald-900 font-bold">GIG Logistics Waybill:</span>
              <span className="font-mono font-black text-emerald-800">{receiptData.waybill_number}</span>
            </div>
          )}
          <div className="flex justify-between items-center text-xs pt-1">
            <span className="text-slate-500">Fulfillment Status:</span>
            <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
              {receiptData.order_status} (Picklist Generated)
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          {receiptData.waybill_number && (
            <button
              onClick={() => onTrackOrder(receiptData.waybill_number!)}
              className="w-full py-3 rounded-2xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <span>🚚 Track Shipment Milestones</span>
              <span>&rarr;</span>
            </button>
          )}

          <button
            onClick={() => onViewInvoice(receiptData.order_number)}
            className="w-full py-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
          >
            📄 View & Print Commercial Tax Invoice
          </button>

          <button
            onClick={onClose}
            className="w-full text-center text-xs text-slate-400 hover:text-slate-700 font-semibold pt-1"
          >
            Continue Shopping
          </button>
        </div>

      </div>
    </Modal>
  );
};

