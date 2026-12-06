import { api } from './apiClient';
import { ReturnRequest } from '../types';

export const returnService = {
  submitReturn: (data: {
    order_id: string;
    reason: string;
    customer_notes?: string;
    proof_media_url?: string;
  }) => api.post<ReturnRequest>('/returns', data),

  listReturns: () => api.get<ReturnRequest[]>('/returns'),

  reviewReturnDecision: (returnId: string, decision: 'APPROVED' | 'REJECTED' | 'REFUNDED', adminNotes?: string) =>
    api.post<ReturnRequest>(`/returns/${returnId}/decision`, {
      decision,
      admin_notes: adminNotes,
    }),
};

