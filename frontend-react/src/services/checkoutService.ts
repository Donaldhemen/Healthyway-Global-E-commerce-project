import { api } from './apiClient';
import {
  ShippingCalculationResponse, PromoResponse, CheckoutInitiateRequest,
  PaymentInitResponse
} from '../types';

export const checkoutService = {
  calculateShipping: (state: string, lga: string, totalWeightKg: number, subtotalNgn?: number) => {
    const qs = subtotalNgn ? `?subtotal=${subtotalNgn}` : '';
    return api.post<ShippingCalculationResponse>(`/checkout/calculate-shipping${qs}`, {
      state,
      lga,
      total_weight_kg: totalWeightKg,
    });
  },

  applyPromo: (promoCode: string, subtotalNgn: number) =>
    api.post<PromoResponse>('/checkout/apply-promo', {
      promo_code: promoCode,
      subtotal_ngn: subtotalNgn,
    }),

  initiateCheckout: (data: CheckoutInitiateRequest) =>
    api.post<PaymentInitResponse>('/checkout/initiate', data),

  reconcileExpiredReservations: () =>
    api.post<{ success: boolean; reconciled_orders_count: number; message: string }>(
      '/checkout/reconcile-expired-reservations'
    ),
};

