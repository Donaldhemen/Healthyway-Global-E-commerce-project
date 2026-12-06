import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { orderService } from '../../services/orderService';
import { PublicTrackingResponse } from '../../types';
import { useToast } from '../../context/ToastContext';

interface TrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialReference?: string;
}

export const TrackingModal: React.FC<TrackingModalProps> = ({
  isOpen,
  onClose,
  initialReference = '',
}) => {
  const [reference, setReference] = useState(initialReference);
  const [trackingData, setTrackingData] = useState<PublicTrackingResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (initialReference && isOpen) {
      setReference(initialReference);
      fetchTracking(initialReference);
    }
  }, [initialReference, isOpen]);

  const fetchTracking = async (ref: string) => {
    if (!ref.trim()) return;
    setIsLoading(true);
    try {
      const data = await orderService.trackShipment(ref.trim());
      setTrackingData(data);
    } catch (err: any) {
      setTrackingData(null);
      showToast(err.message || 'Tracking reference not found', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(reference);
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Courier Consignment Tracking"
      subtitle="Real-time GIG Logistics & Kwik Courier Milestone Timeline"
      maxWidth="lg"
    >
      <div className="space-y-5 text-xs">
        
        {/* Search Input Bar */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Enter Waybill (GIGL-LOS-...) or Order ID (HWG-ORD-...)"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
          />
          <button
            type="submit"
            disabled={isLoading || !reference.trim()}
            className="px-5 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs disabled:opacity-40"
          >
            {isLoading ? 'Searching...' : 'Track'}
          </button>
        </form>

        {trackingData && (
          <div className="space-y-4 pt-2">
            
            {/* Courier Card */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2">
              <div className="flex justify-between items-center text-xs">
                <div>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Official Courier</span>
                  <span className="font-extrabold text-sm">{trackingData.courier_name}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Waybill Number</span>
                  <span className="font-mono font-bold text-xs text-white">{trackingData.waybill_number}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-[11px]">
                <span className="text-slate-400">Order: {trackingData.order_number}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold border border-emerald-800">
                  {trackingData.status}
                </span>
              </div>
            </div>

            {/* Milestones Progress Timeline */}
            <div>
              <h4 className="font-bold text-slate-900 mb-3 text-xs uppercase tracking-wider">Milestone Chronology:</h4>
              <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {trackingData.events.map((ev, idx) => (
                  <div key={idx} className="relative">
                    {/* Bullet marker */}
                    <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-emerald-600 ring-4 ring-emerald-100 flex items-center justify-center text-white text-[8px]">
                      ✓
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{ev.status_description}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5 font-medium">
                        <span>📍 {ev.location}</span>
                        <span>•</span>
                        <span>{new Date(ev.event_timestamp).toLocaleString('en-GB')}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>
    </Modal>
  );
};

