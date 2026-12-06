import { api, setAuthToken, clearAuthToken } from './apiClient';
import { TokenResponse, UserProfile, Address } from '../types';

export const authService = {
  register: async (data: {
    email: string;
    phone_number: string;
    password: string;
    first_name: string;
    last_name: string;
  }): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>('/auth/register', data);
    if (res.access_token) {
      setAuthToken(res.access_token);
      localStorage.setItem('hwg_auth_user', JSON.stringify(res));
    }
    return res;
  },

  login: async (identifier: string, password: string): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>('/auth/login', { identifier, password });
    if (res.access_token) {
      setAuthToken(res.access_token);
      localStorage.setItem('hwg_auth_user', JSON.stringify(res));
    }
    return res;
  },

  verifyOtp: async (identifier: string, otp_code: string): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>('/auth/verify-otp', { identifier, otp_code });
    if (res.access_token) {
      setAuthToken(res.access_token);
      localStorage.setItem('hwg_auth_user', JSON.stringify(res));
    }
    return res;
  },

  logout: () => {
    clearAuthToken();
  },

  getProfile: () => api.get<UserProfile>('/auth/me'),

  getAddresses: () => api.get<Address[]>('/auth/addresses'),

  createAddress: (data: {
    recipient_name: string;
    phone_number: string;
    street_address: string;
    city: string;
    state: string;
    lga: string;
    is_default: boolean;
  }) => api.post<Address>('/auth/addresses', data),

  getWishlist: () => api.get<any[]>('/auth/wishlist'),

  toggleWishlist: (productId: string) => 
    api.post<{ success: boolean; product_id: string; is_saved: boolean; total_saved: number }>(`/auth/wishlist/${productId}`),
};

