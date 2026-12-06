import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { returnService } from '../../services/returnService';
import { ReturnRequest } from '../../types';
import { useToast } from '../../context/ToastContext';

interface RmaReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  rma: ReturnRequest | null;
  onSuccess: () => void;
}

export const RmaReviewModal: React.FC<RmaReviewModalProps> = ({
  isOpen,
  onClose,
  rma,
  onSuccess,
}) => {
  const [adminNotes, setAdminNotes] = useState<string>('Technical center inspection completed. Refund approved.');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const { showToast } = useToast();

  if (!isOpen || !rma) return null;

  const handleDecision = async (decision: 'APPROVED' | 'REJECTED' | 'REFUNDED') => {
    setIsSubmitting(true);
    try {
      await returnService.reviewReturnDecision(rma.id, decision, adminNotes);
      showToast(`RMA for Order ${rma.order_number} marked as ${decision}.`, 'success', 'RMA Processed');
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to process decision', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="RMA Return Claim Sign-Off"
      subtitle={`Order ID: ${rma.order_number} • Current Status: ${rma.status}`}
      maxWidth="md"
    >
      <div className="space-y-4 text-xs">
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-500">Reason:</span>
            <span className="font-bold text-slate-900">{rma.reason}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Requested:</span>
            <span className="text-slate-700">{new Date(rma.requested_at).toLocaleDateString('en-GB')}</span>
          </div>
          {rma.customer_notes && (
            <div>
              <span className="text-slate-500 block mb-0.5">Customer Notes:</span>
              <p className="bg-white p-2 rounded border border-slate-100 text-slate-800 italic">
                "{rma.customer_notes}"
              </p>
            </div>
          )}
          {rma.proof_media_url && (
            <div className="pt-1">
              <span className="text-slate-500 block mb-0.5">Attached Diagnostic Proof:</span>
              <a
                href={rma.proof_media_url}
                target="_blank"
                rel="noreferrer"
                className="text-brand-700 underline font-semibold break-all"
              >
                {rma.proof_media_url}
              </a>
            </div>
          )}
        </div>

        <div>
          <label className="block text-slate-700 font-bold mb-1">Staff QA & Technical Notes</label>
          <textarea
            rows={2}
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleDecision('REJECTED')}
            className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold disabled:opacity-40"
          >
            Reject Claim
          </button>
          
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleDecision('APPROVED')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold disabled:opacity-40"
            >
              Approve Return
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleDecision('REFUNDED')}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold disabled:opacity-40 shadow-sm"
            >
              Authorize Full Refund
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

