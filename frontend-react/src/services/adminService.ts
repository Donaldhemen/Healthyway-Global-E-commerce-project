import { api } from './apiClient';
import { AdminMetrics, AdminInventoryItem, AuditLog, OrderSummary } from '../types';

export const adminService = {
  getMetrics: () => api.get<AdminMetrics>('/admin/metrics'),

  getInventory: () => api.get<AdminInventoryItem[]>('/admin/inventory'),

  adjustInventory: (data: {
    product_variant_id: string;
    quantity_changed: number;
    reason: string;
    notes?: string;
  }) => api.post<any>('/admin/inventory/adjust', data),

  getOrders: (status?: string) => {
    const qs = status ? `?order_status=${status}` : '';
    return api.get<OrderSummary[]>(`/admin/orders${qs}`);
  },

  updateOrderStatus: (
    orderId: string,
    data: {
      order_status: string;
      notes?: string;
      tracking_status_code?: string;
      tracking_description?: string;
      tracking_location?: string;
    }
  ) => api.put<any>(`/admin/orders/${orderId}/status`, data),

  getAuditLogs: (limit: number = 50) => api.get<AuditLog[]>(`/admin/audit-logs?limit=${limit}`),
};

