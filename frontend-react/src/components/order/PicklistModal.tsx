import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { orderService } from '../../services/orderService';
import { PicklistResponse } from '../../types';
import { useToast } from '../../context/ToastContext';

interface PicklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderNumber: string;
}

export const PicklistModal: React.FC<PicklistModalProps> = ({
  isOpen,
  onClose,
  orderNumber,
}) => {
  const [picklist, setPicklist] = useState<PicklistResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen && orderNumber) {
      setIsLoading(true);
      orderService
        .getPicklist(orderNumber)
        .then((data) => setPicklist(data))
        .catch((err) => {
          showToast(err.message || 'Picklist not found', 'error');
        })
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, orderNumber, showToast]);

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Warehouse Digital Picklist & Packing Slip"
      subtitle={`Ikeja Fulfillment Logistics Center • Order ${orderNumber}`}
      maxWidth="3xl"
    >
      {isLoading ? (
        <div className="py-16 text-center text-xs text-slate-500">
          <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Querying warehouse bin locations...
        </div>
      ) : picklist ? (
        <div className="space-y-6 text-xs text-slate-800">
          
          {/* Header Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900 text-white p-4 rounded-2xl">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Order ID</span>
              <span className="font-mono font-bold text-xs">{picklist.order_number}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Customer</span>
              <span className="font-bold text-xs">{picklist.customer_name}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Courier Dispatch</span>
              <span className="font-bold text-xs text-emerald-400">{picklist.courier_name}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Destination Hub</span>
              <span className="font-bold text-xs">{picklist.shipping_destination}</span>
            </div>
          </div>

          {/* Bin Allocation Items Table */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-700">
                <th className="p-3 text-left font-bold">Bin Location</th>
                <th className="p-3 text-left font-bold">SKU Barcode</th>
                <th className="p-3 text-left font-bold">Item Description</th>
                <th className="p-3 text-center font-bold">Pick Qty</th>
                <th className="p-3 text-center font-bold">QA Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {picklist.items.map((it, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-brand-900 bg-brand-50/40">
                    📍 {it.bin_location}
                  </td>
                  <td className="p-3 font-mono font-bold text-slate-800">
                    <div className="bg-slate-100 px-2 py-1 rounded inline-block">
                      ||| {it.sku} |||
                    </div>
                  </td>
                  <td className="p-3">
                    <p className="font-extrabold text-slate-900">{it.product_name}</p>
                    <p className="text-[11px] text-slate-500">{it.variant_name}</p>
                  </td>
                  <td className="p-3 text-center font-black text-sm text-slate-900">
                    {it.quantity}
                  </td>
                  <td className="p-3 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      PASSED QA
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Action Footer */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2"
            >
              <span>🖨️</span>
              <span>Print Picklist Manifest</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
            >
              Done
            </button>
          </div>

        </div>
      ) : null}
    </Modal>
  );
};

