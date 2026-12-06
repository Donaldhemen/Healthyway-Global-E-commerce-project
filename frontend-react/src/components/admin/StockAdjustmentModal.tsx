import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { adminService } from '../../services/adminService';
import { AdminInventoryItem } from '../../types';
import { useToast } from '../../context/ToastContext';

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: AdminInventoryItem | null;
  onSuccess: () => void;
}

export const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  isOpen,
  onClose,
  item,
  onSuccess,
}) => {
  const [quantityChanged, setQuantityChanged] = useState<number>(10);
  const [reason, setReason] = useState<string>('RESTOCK_BATCH_2026_Q4');
  const [notes, setNotes] = useState<string>('Container consignment arrived at Ikeja warehouse');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const { showToast } = useToast();

  if (!isOpen || !item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await adminService.adjustInventory({
        product_variant_id: item.variant_id,
        quantity_changed: Number(quantityChanged),
        reason: reason.trim(),
        notes: notes.trim(),
      });
      showToast(`Stock updated for SKU ${item.sku}. Audit log recorded.`, 'success', 'Inventory Adjusted');
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to adjust stock', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manual Stock Replenishment & Audit Mutation"
      subtitle={`SKU: ${item.sku} • Current On-Hand: ${item.quantity_on_hand} units`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <p className="font-extrabold text-slate-900 text-sm">{item.product_name}</p>
          <p className="text-slate-500 text-[11px]">{item.variant_name}</p>
        </div>

        <div>
          <label className="block text-slate-700 font-bold mb-1">Stock Adjustment Quantity (+/-) *</label>
          <input
            type="number"
            required
            value={quantityChanged}
            onChange={(e) => setQuantityChanged(Number(e.target.value))}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
          />
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Positive number to replenish/restock, negative to write-off.
          </span>
        </div>

        <div>
          <label className="block text-slate-700 font-bold mb-1">Regulatory Reason Code *</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-600"
          >
            <option value="RESTOCK_BATCH_2026_Q4">Container Restock Import (Ikeja Hub)</option>
            <option value="DAMAGED_TRANSIT_WRITEOFF">Damaged in Transit / Courier Write-off</option>
            <option value="CYCLE_COUNT_RECONCILIATION">Physical Inventory Cycle Count Audit</option>
            <option value="SHOWROOM_DISPLAY_ALLOCATION">Transferred to Lekki Showroom Floor</option>
          </select>
        </div>

        <div>
          <label className="block text-slate-700 font-bold mb-1">Audit Ledger Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-500 font-bold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs disabled:opacity-40"
          >
            {isSubmitting ? 'Recording Mutation...' : 'Apply Adjustment'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

