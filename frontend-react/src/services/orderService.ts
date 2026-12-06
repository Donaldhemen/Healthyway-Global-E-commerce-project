import { api } from './apiClient';
import {
  OrderSummary, OrderDetail, InvoiceResponse, PicklistResponse,
  PublicTrackingResponse
} from '../types';

export const orderService = {
  listOrders: () => api.get<OrderSummary[]>('/orders'),

  getOrder: (identifier: string) => api.get<OrderDetail>(`/orders/${identifier}`),

  getInvoice: (identifier: string) => api.get<InvoiceResponse>(`/orders/${identifier}/invoice`),

  getPicklist: (identifier: string) => api.get<PicklistResponse>(`/orders/${identifier}/picklist`),

  trackShipment: (reference: string) =>
    api.get<PublicTrackingResponse>(`/orders/track/${encodeURIComponent(reference)}`),
};

