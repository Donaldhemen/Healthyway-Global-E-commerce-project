import { api } from './apiClient';
import { PaymentVerifyResponse } from '../types';

export const paymentService = {
  verifyPayment: (paymentReference: string) =>
    api.post<PaymentVerifyResponse>('/payments/verify', {
      payment_reference: paymentReference,
    }),
};

