import { api } from './apiClient';
import {
  Category, Brand, ProductCard, ProductDetail, Review,
  QuizRecommendationResponse
} from '../types';

export const catalogService = {
  getCategories: () => api.get<Category[]>('/categories'),
  
  getBrands: () => api.get<Brand[]>('/brands'),

  getProducts: (params?: {
    q?: string;
    category?: string;
    brand?: string;
    min_price?: number;
    max_price?: number;
    featured?: boolean;
    sort?: 'newest' | 'price_asc' | 'price_desc' | 'rating';
  }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set('q', params.q);
    if (params?.category) query.set('category', params.category);
    if (params?.brand) query.set('brand', params.brand);
    if (params?.min_price !== undefined) query.set('min_price', params.min_price.toString());
    if (params?.max_price !== undefined) query.set('max_price', params.max_price.toString());
    if (params?.featured !== undefined) query.set('featured', params.featured.toString());
    if (params?.sort) query.set('sort', params.sort);
    
    const qs = query.toString();
    return api.get<ProductCard[]>(`/products${qs ? `?${qs}` : ''}`);
  },

  getProductBySlug: (slug: string) => api.get<ProductDetail>(`/products/${slug}`),

  compareProducts: (productIds: string[]) => 
    api.get<any[]>(`/products/compare?ids=${productIds.join(',')}`),

  getQuizRecommendations: (painPoint: string, intensity?: string, budget?: string) => {
    const query = new URLSearchParams({ pain_point: painPoint });
    if (intensity) query.set('intensity', intensity);
    if (budget) query.set('budget', budget);
    return api.get<QuizRecommendationResponse>(`/quiz/recommendations?${query.toString()}`);
  },

  submitReview: (productId: string, data: { rating: number; title?: string; comment: string }) =>
    api.post<Review>(`/products/${productId}/reviews`, data),
};

