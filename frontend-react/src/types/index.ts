// TypeScript Type Definitions aligned with Healthy Way Global FastAPI Backend Schema

export interface Category {
  id: string;
  parent_id?: string | null;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  display_order: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  origin_country?: string;
}

export interface ProductSpecification {
  group_name: string;
  spec_key: string;
  spec_value: string;
  display_order: number;
}

export interface ProductImage {
  id: string;
  image_url: string;
  alt_text?: string;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  variant_name: string;
  price_ngn: number;
  compare_at_price_ngn?: number;
  weight_kg?: number;
  dimensions_cm?: string;
  is_active: boolean;
  quantity_on_hand: number;
  quantity_reserved: number;
  available_stock: number;
}

export interface Review {
  id: string;
  author_name: string;
  rating: number;
  title?: string;
  comment: string;
  is_verified_purchase: boolean;
  created_at: string;
}

export interface ProductCard {
  id: string;
  category_id: string;
  category_name: string;
  brand_name: string;
  name: string;
  slug: string;
  short_description?: string;
  warranty_months: number;
  is_featured: boolean;
  price_min: number;
  price_max: number;
  primary_image?: string;
  rating_average: number;
  review_count: number;
  in_stock: boolean;
  tags: string[];
}

export interface ProductDetail {
  id: string;
  category: Category;
  brand: Brand;
  name: string;
  slug: string;
  short_description?: string;
  full_description?: string;
  warranty_months: number;
  is_featured: boolean;
  variants: ProductVariant[];
  images: ProductImage[];
  specifications: ProductSpecification[];
  reviews: Review[];
  rating_average: number;
  review_count: number;
}

export interface CartItem {
  id: string;
  variant_id: string;
  product_id: string;
  product_name: string;
  variant_name: string;
  sku: string;
  unit_price_ngn: number;
  quantity: number;
  line_total_ngn: number;
  image_url?: string;
  available_stock: number;
}

export interface CartResponse {
  cart_id: string;
  session_token: string;
  total_items: number;
  subtotal_ngn: number;
  items: CartItem[];
}

export interface ShippingOption {
  carrier_code: string;
  carrier_name: string;
  rate_ngn: number;
  estimated_delivery: string;
}

export interface ShippingCalculationResponse {
  state: string;
  lga: string;
  total_weight_kg: number;
  is_free_shipping: boolean;
  options: ShippingOption[];
}

export interface PromoResponse {
  promo_code: string;
  discount_type: "PERCENTAGE" | "FIXED_AMOUNT";
  discount_value: number;
  discount_amount_ngn: number;
  new_subtotal_ngn: number;
}

export interface CheckoutInitiateRequest {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_street: string;
  shipping_city: string;
  shipping_state: string;
  shipping_lga: string;
  shipping_carrier?: string;
  promo_code?: string;
  payment_channel?: string;
  customer_notes?: string;
}

export interface PaymentInitResponse {
  order_id: string;
  order_number: string;
  payment_reference: string;
  amount_ngn: number;
  authorization_url?: string;
  public_key?: string;
}

export interface PaymentVerifyResponse {
  success: boolean;
  message: string;
  order_number: string;
  order_status: string;
  amount_paid_ngn: number;
  waybill_number?: string;
}

export interface TrackingEvent {
  status_code: string;
  status_description: string;
  location: string;
  event_timestamp: string;
}

export interface PublicTrackingResponse {
  order_number: string;
  courier_name: string;
  waybill_number: string;
  status: string;
  estimated_delivery_date?: string;
  dispatched_at?: string;
  events: TrackingEvent[];
}

export interface OrderSummary {
  id: string;
  order_number: string;
  customer_name: string;
  grand_total_ngn: number;
  order_status: string;
  total_items: number;
  created_at: string;
}

export interface OrderItemDetail {
  id: string;
  product_variant_id: string;
  product_name: string;
  variant_name: string;
  sku: string;
  unit_price_ngn: number;
  quantity: number;
  line_total_ngn: number;
  image_url: string;
}

export interface OrderDetail {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_street: string;
  shipping_city: string;
  shipping_state: string;
  shipping_lga: string;
  subtotal_ngn: number;
  delivery_fee_ngn: number;
  discount_total_ngn: number;
  grand_total_ngn: number;
  promo_code?: string;
  order_status: string;
  created_at: string;
  items: OrderItemDetail[];
  payment?: {
    id: string;
    reference: string;
    provider: string;
    channel: string;
    amount_ngn: number;
    status: string;
    verified_at?: string;
  };
  shipment?: {
    id: string;
    courier_name: string;
    waybill_number: string;
    tracking_url?: string;
    status: string;
    dispatched_at?: string;
    estimated_delivery_date?: string;
    events: TrackingEvent[];
  };
}

export interface InvoiceItem {
  sku: string;
  description: string;
  quantity: number;
  unit_price_ngn: number;
  line_total_ngn: number;
}

export interface InvoiceResponse {
  invoice_number: string;
  order_number: string;
  invoice_date: string;
  company_name: string;
  company_address: string;
  company_tax_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  items: InvoiceItem[];
  subtotal_ngn: number;
  delivery_fee_ngn: number;
  discount_total_ngn: number;
  grand_total_ngn: number;
  payment_reference?: string;
  payment_status: string;
  waybill_number?: string;
}

export interface PicklistItem {
  sku: string;
  product_name: string;
  variant_name: string;
  bin_location: string;
  quantity: number;
  unit_price_ngn: number;
}

export interface PicklistResponse {
  order_number: string;
  customer_name: string;
  shipping_destination: string;
  courier_name: string;
  waybill_number?: string;
  created_at: string;
  items: PicklistItem[];
}

export interface ReturnRequest {
  id: string;
  order_id: string;
  order_number: string;
  status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "REFUNDED";
  reason: string;
  customer_notes?: string;
  proof_media_url?: string;
  admin_notes?: string;
  requested_at: string;
}

export interface AdminMetrics {
  total_revenue_ngn: number;
  total_orders_count: number;
  pending_dispatch_count: number;
  low_stock_items_count: number;
  average_order_value_ngn: number;
  pending_returns_count: number;
  recent_orders: OrderSummary[];
}

export interface AdminInventoryItem {
  variant_id: string;
  sku: string;
  product_name: string;
  variant_name: string;
  price_ngn: number;
  quantity_on_hand: number;
  quantity_reserved: number;
  available_stock: number;
  reorder_threshold: number;
  warehouse_location: string;
  is_low_stock: boolean;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  entity_name: string;
  entity_id: string;
  details: string;
  ip_address?: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  phone_number: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  recipient_name: string;
  phone_number: string;
  street_address: string;
  city: string;
  state: string;
  lga: string;
  is_default: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
}

export interface QuizRecommendationResponse {
  pain_point: string;
  recommendation_summary: string;
  recommended_products: ProductCard[];
}

