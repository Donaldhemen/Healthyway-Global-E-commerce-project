import { api } from './apiClient';
import { CartResponse } from '../types';

export const cartService = {
  getCart: () => api.get<CartResponse>('/cart'),

  addItem: (productVariantId: string, quantity: number = 1) =>
    api.post<CartResponse>('/cart/items', { product_variant_id: productVariantId, quantity }),

  updateItem: (itemId: string, quantity: number) =>
    api.put<CartResponse>(`/cart/items/${itemId}`, { quantity }),

  removeItem: (itemId: string) =>
    api.delete<CartResponse>(`/cart/items/${itemId}`),

  clearCart: () =>
    api.post<CartResponse>('/cart/clear'),

  mergeCart: (sessionToken: string) =>
    api.post<CartResponse>('/cart/merge', { session_token: sessionToken }),
};

