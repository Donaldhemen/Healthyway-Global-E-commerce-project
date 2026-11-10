from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime

# ----------------- AUTH SCHEMAS -----------------
class UserRegister(BaseModel):
    email: str
    phone_number: str
    password: str = Field(min_length=6)
    first_name: str
    last_name: str

class UserLogin(BaseModel):
    identifier: str # Email or Phone number
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    user_id: str
    email: str
    first_name: str
    last_name: str
    role: str

class UserProfileResponse(BaseModel):
    id: str
    email: str
    phone_number: str
    first_name: str
    last_name: str
    role: str
    created_at: datetime

class AddressCreate(BaseModel):
    recipient_name: str
    phone_number: str
    street_address: str
    city: str
    state: str
    lga: str
    is_default: bool = False

class AddressResponse(AddressCreate):
    id: str
    user_id: str

# ----------------- CATALOG SCHEMAS -----------------
class CategoryResponse(BaseModel):
    id: str
    parent_id: Optional[str] = None
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int = 0

class BrandResponse(BaseModel):
    id: str
    name: str
    slug: str
    logo_url: Optional[str] = None
    origin_country: str

class ProductSpecificationSchema(BaseModel):
    group_name: str
    spec_key: str
    spec_value: str
    display_order: int = 0

class ProductImageSchema(BaseModel):
    id: str
    image_url: str
    alt_text: str = ""
    is_primary: bool = False

class ProductVariantSchema(BaseModel):
    id: str
    sku: str
    variant_name: str
    price_ngn: float
    compare_at_price_ngn: Optional[float] = None
    weight_kg: float
    dimensions_cm: str
    is_active: bool
    quantity_on_hand: int = 0
    quantity_reserved: int = 0
    available_stock: int = 0

class ReviewSchema(BaseModel):
    id: str
    author_name: str
    rating: int
    title: Optional[str] = None
    comment: str
    is_verified_purchase: bool
    created_at: datetime

class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = None
    comment: str

class ProductCardResponse(BaseModel):
    id: str
    category_id: str
    category_name: str
    brand_name: str
    name: str
    slug: str
    short_description: str
    warranty_months: int
    is_featured: bool
    price_min: float
    price_max: float
    primary_image: str
    rating_average: float
    review_count: int
    in_stock: bool
    tags: List[str] = []

class ProductDetailResponse(BaseModel):
    id: str
    category: CategoryResponse
    brand: BrandResponse
    name: str
    slug: str
    short_description: str
    full_description: str
    warranty_months: int
    is_featured: bool
    variants: List[ProductVariantSchema]
    images: List[ProductImageSchema]
    specifications: List[ProductSpecificationSchema]
    reviews: List[ReviewSchema]
    rating_average: float
    review_count: int

# ----------------- CART SCHEMAS -----------------
class CartItemAdd(BaseModel):
    product_variant_id: str
    quantity: int = Field(default=1, ge=1)

class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1)

class CartItemResponse(BaseModel):
    id: str
    variant_id: str
    product_id: str
    product_name: str
    variant_name: str
    sku: str
    unit_price_ngn: float
    quantity: int
    line_total_ngn: float
    image_url: str
    available_stock: int

class CartResponse(BaseModel):
    cart_id: str
    session_token: str
    total_items: int
    subtotal_ngn: float
    items: List[CartItemResponse]

class CartMergeRequest(BaseModel):
    session_token: str

# ----------------- CHECKOUT SCHEMAS -----------------
class CalculateShippingRequest(BaseModel):
    state: str
    lga: str
    total_weight_kg: float = 1.0

class ShippingOption(BaseModel):
    carrier_code: str
    carrier_name: str
    rate_ngn: float
    estimated_delivery: str

class ShippingCalculationResponse(BaseModel):
    state: str
    lga: str
    total_weight_kg: float
    is_free_shipping: bool = False
    options: List[ShippingOption]

class ApplyPromoRequest(BaseModel):
    promo_code: str
    subtotal_ngn: float

class PromoResponse(BaseModel):
    promo_code: str
    discount_type: str
    discount_value: float
    discount_amount_ngn: float
    new_subtotal_ngn: float

class CheckoutInitiateRequest(BaseModel):
    customer_name: str
    customer_email: str
    customer_phone: str
    shipping_street: str
    shipping_city: str
    shipping_state: str
    shipping_lga: str
    shipping_carrier: str = "GIG Logistics"
    promo_code: Optional[str] = None
    customer_notes: Optional[str] = None
    payment_channel: str = "CARD" # CARD, BANK_TRANSFER, USSD

# ----------------- PAYMENT SCHEMAS -----------------
class PaymentInitResponse(BaseModel):
    order_id: str
    order_number: str
    payment_reference: str
    amount_ngn: float
    authorization_url: str
    public_key: str

class PaymentVerifyRequest(BaseModel):
    payment_reference: str

class PaymentVerifyResponse(BaseModel):
    success: bool
    message: str
    order_number: str
    order_status: str
    amount_paid_ngn: float
    waybill_number: Optional[str] = None

# ----------------- ORDER SCHEMAS -----------------
class OrderSummaryResponse(BaseModel):
    id: str
    order_number: str
    customer_name: str
    grand_total_ngn: float
    order_status: str
    total_items: int
    created_at: datetime

class OrderDetailResponse(BaseModel):
    id: str
    order_number: str
    customer_name: str
    customer_email: str
    customer_phone: str
    shipping_street: str
    shipping_city: str
    shipping_state: str
    shipping_lga: str
    subtotal_ngn: float
    delivery_fee_ngn: float
    discount_total_ngn: float
    grand_total_ngn: float
    promo_code: Optional[str] = None
    order_status: str
    created_at: datetime
    items: List[Dict[str, Any]]
    payment: Optional[Dict[str, Any]] = None
    shipment: Optional[Dict[str, Any]] = None

# ----------------- RETURN SCHEMAS -----------------
class ReturnRequestCreate(BaseModel):
    order_id: str
    reason: str
    customer_notes: Optional[str] = None
    proof_media_url: Optional[str] = None

class ReturnRequestResponse(BaseModel):
    id: str
    order_id: str
    order_number: str
    status: str
    reason: str
    customer_notes: Optional[str] = None
    proof_media_url: Optional[str] = None
    admin_notes: Optional[str] = None
    requested_at: datetime

# ----------------- ADMIN SCHEMAS -----------------
class StockAdjustmentRequest(BaseModel):
    product_variant_id: str
    quantity_changed: int # positive for replenishment, negative for writeoff
    reason: str
    notes: Optional[str] = None

class OTPVerifyRequest(BaseModel):
    identifier: str # Email or Phone
    otp_code: str

class AdminMetricsResponse(BaseModel):
    total_revenue_ngn: float
    total_orders_count: int
    pending_dispatch_count: int
    low_stock_items_count: int
    average_order_value_ngn: float = 0.0
    pending_returns_count: int = 0
    recent_orders: List[OrderSummaryResponse]

class PicklistItem(BaseModel):
    sku: str
    product_name: str
    variant_name: str
    bin_location: str
    quantity: int
    unit_price_ngn: float

class PicklistResponse(BaseModel):
    order_number: str
    customer_name: str
    shipping_destination: str
    courier_name: str
    waybill_number: Optional[str] = None
    created_at: datetime
    items: List[PicklistItem]

class InvoiceItem(BaseModel):
    sku: str
    description: str
    quantity: int
    unit_price_ngn: float
    line_total_ngn: float

class InvoiceResponse(BaseModel):
    invoice_number: str
    order_number: str
    invoice_date: datetime
    company_name: str = "Healthy Way Global Limited"
    company_address: str = "Ikeja Central Distribution Hub, Lagos, Nigeria"
    customer_name: str
    customer_email: str
    customer_phone: str
    shipping_address: str
    items: List[InvoiceItem]
    subtotal_ngn: float
    delivery_fee_ngn: float
    discount_total_ngn: float
    grand_total_ngn: float
    payment_reference: Optional[str] = None
    payment_status: str
    waybill_number: Optional[str] = None

class OrderStatusUpdateRequest(BaseModel):
    order_status: str
    notes: Optional[str] = None
    tracking_status_code: Optional[str] = None
    tracking_description: Optional[str] = None
    tracking_location: Optional[str] = None

class ReturnDecisionRequest(BaseModel):
    decision: str  # APPROVED_FOR_INSPECTION, INSPECTION_PASSED, REJECTED, REFUNDED
    admin_notes: Optional[str] = None

class TrackingEventSchema(BaseModel):
    status_code: str
    status_description: str
    location: str
    event_timestamp: datetime

class PublicTrackingResponse(BaseModel):
    order_number: str
    courier_name: str
    waybill_number: str
    status: str
    estimated_delivery_date: str
    dispatched_at: Optional[datetime] = None
    events: List[TrackingEventSchema]
