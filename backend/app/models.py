import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, Text, ForeignKey,
    DateTime, Numeric, Enum as SQLEnum
)
from sqlalchemy.orm import relationship
from app.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone_number = Column(String(20), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    role = Column(String(50), default="REGISTERED_CUSTOMER", nullable=False) # SUPER_ADMIN, ADMIN, CATALOGUE_MANAGER, INVENTORY_MANAGER, FULFILMENT_MANAGER, CUSTOMER_SUPPORT, REGISTERED_CUSTOMER
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    addresses = relationship("Address", back_populates="user", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user")
    reviews = relationship("Review", back_populates="user")
    return_requests = relationship("ReturnRequest", back_populates="user")


class Address(Base):
    __tablename__ = "addresses"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    recipient_name = Column(String(200), nullable=False)
    phone_number = Column(String(20), nullable=False)
    street_address = Column(Text, nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(50), nullable=False) # e.g. Lagos, Abuja FCT, Rivers
    lga = Column(String(100), nullable=False)   # e.g. Ikeja, Eti-Osa, Wuse
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="addresses")


class Category(Base):
    __tablename__ = "categories"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    parent_id = Column(String(36), ForeignKey("categories.id"), nullable=True)
    name = Column(String(150), nullable=False)
    slug = Column(String(150), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    image_url = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    display_order = Column(Integer, default=0)

    products = relationship("Product", back_populates="category")


class Brand(Base):
    __tablename__ = "brands"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), nullable=False)
    slug = Column(String(100), unique=True, index=True, nullable=False)
    logo_url = Column(Text, nullable=True)
    origin_country = Column(String(50), default="Nigeria")

    products = relationship("Product", back_populates="brand")


class Product(Base):
    __tablename__ = "products"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    category_id = Column(String(36), ForeignKey("categories.id"), nullable=False)
    brand_id = Column(String(36), ForeignKey("brands.id"), nullable=False)
    name = Column(String(255), nullable=False)
    slug = Column(String(255), unique=True, index=True, nullable=False)
    short_description = Column(Text, nullable=False)
    full_description = Column(Text, nullable=False)
    warranty_months = Column(Integer, default=12, nullable=False)
    is_featured = Column(Boolean, default=False)
    is_published = Column(Boolean, default=True)
    tags = Column(String(255), default="") # e.g. "massage, recovery, neck, back, muscle"
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    category = relationship("Category", back_populates="products")
    brand = relationship("Brand", back_populates="products")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan")
    specifications = relationship("ProductSpecification", back_populates="product", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="product")


class ProductVariant(Base):
    __tablename__ = "product_variants"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    product_id = Column(String(36), ForeignKey("products.id"), nullable=False)
    sku = Column(String(100), unique=True, index=True, nullable=False)
    variant_name = Column(String(100), nullable=False) # e.g. "Matte Black (6 Heads)"
    price_ngn = Column(Float, nullable=False)
    compare_at_price_ngn = Column(Float, nullable=True)
    weight_kg = Column(Float, default=1.0, nullable=False)
    dimensions_cm = Column(String(50), default="25 x 18 x 7")
    is_active = Column(Boolean, default=True)

    product = relationship("Product", back_populates="variants")
    inventory = relationship("Inventory", back_populates="variant", uselist=False, cascade="all, delete-orphan")


class ProductImage(Base):
    __tablename__ = "product_images"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    product_id = Column(String(36), ForeignKey("products.id"), nullable=False)
    image_url = Column(Text, nullable=False)
    alt_text = Column(String(255), default="")
    display_order = Column(Integer, default=0)
    is_primary = Column(Boolean, default=False)

    product = relationship("Product", back_populates="images")


class ProductSpecification(Base):
    __tablename__ = "product_specifications"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    product_id = Column(String(36), ForeignKey("products.id"), nullable=False)
    group_name = Column(String(50), default="General") # e.g. "Motor & Power", "Battery", "Design"
    spec_key = Column(String(100), nullable=False)     # e.g. "Stall Force", "Battery Capacity"
    spec_value = Column(Text, nullable=False)          # e.g. "50 lbs", "2600 mAh Li-ion"
    display_order = Column(Integer, default=0)

    product = relationship("Product", back_populates="specifications")


class Inventory(Base):
    __tablename__ = "inventories"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    product_variant_id = Column(String(36), ForeignKey("product_variants.id"), unique=True, nullable=False)
    warehouse_location = Column(String(100), default="Ikeja Main Warehouse")
    quantity_on_hand = Column(Integer, default=0, nullable=False)
    quantity_reserved = Column(Integer, default=0, nullable=False)
    reorder_threshold = Column(Integer, default=5, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    variant = relationship("ProductVariant", back_populates="inventory")
    transactions = relationship("InventoryTransaction", back_populates="inventory", cascade="all, delete-orphan")

    @property
    def available_quantity(self):
        return max(0, self.quantity_on_hand - self.quantity_reserved)


class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    inventory_id = Column(String(36), ForeignKey("inventories.id"), nullable=False)
    transaction_type = Column(String(50), nullable=False) # REPLENISHMENT, RESERVATION, DEDUCTION_FULFILLMENT, RETURN_RESTOCK, MANUAL_ADJUSTMENT
    quantity_changed = Column(Integer, nullable=False)
    balance_after = Column(Integer, nullable=False)
    reference_id = Column(String(100), nullable=True) # e.g. Order ID or Adjustment Reason
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    inventory = relationship("Inventory", back_populates="transactions")


class Cart(Base):
    __tablename__ = "carts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_token = Column(String(100), unique=True, index=True, nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = "cart_items"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    cart_id = Column(String(36), ForeignKey("carts.id"), nullable=False)
    product_variant_id = Column(String(36), ForeignKey("product_variants.id"), nullable=False)
    quantity = Column(Integer, default=1, nullable=False)
    unit_price_snapshot = Column(Float, nullable=False)

    cart = relationship("Cart", back_populates="items")
    variant = relationship("ProductVariant")


class Order(Base):
    __tablename__ = "orders"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_number = Column(String(50), unique=True, index=True, nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    
    # Customer snapshot
    customer_name = Column(String(200), nullable=False)
    customer_email = Column(String(255), nullable=False)
    customer_phone = Column(String(20), nullable=False)
    
    # Delivery snapshot
    shipping_street = Column(Text, nullable=False)
    shipping_city = Column(String(100), nullable=False)
    shipping_state = Column(String(50), nullable=False)
    shipping_lga = Column(String(100), nullable=False)
    
    # Financials (in NGN)
    subtotal_ngn = Column(Float, nullable=False)
    delivery_fee_ngn = Column(Float, default=0.0, nullable=False)
    discount_total_ngn = Column(Float, default=0.0, nullable=False)
    grand_total_ngn = Column(Float, nullable=False)
    promo_code = Column(String(50), nullable=True)
    
    # Status
    order_status = Column(String(50), default="PENDING_PAYMENT", nullable=False) # PENDING_PAYMENT, PAID, PROCESSING, DISPATCHED, IN_TRANSIT, DELIVERED, CANCELLED, REFUNDED
    customer_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")
    shipments = relationship("Shipment", back_populates="order", cascade="all, delete-orphan")
    return_requests = relationship("ReturnRequest", back_populates="order")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id"), nullable=False)
    product_variant_id = Column(String(36), ForeignKey("product_variants.id"), nullable=False)
    
    product_name_snapshot = Column(String(255), nullable=False)
    variant_name_snapshot = Column(String(100), nullable=False)
    sku_snapshot = Column(String(100), nullable=False)
    unit_price_ngn = Column(Float, nullable=False)
    quantity = Column(Integer, nullable=False)
    line_total_ngn = Column(Float, nullable=False)
    image_url_snapshot = Column(Text, nullable=True)

    order = relationship("Order", back_populates="items")
    variant = relationship("ProductVariant")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id"), nullable=False)
    payment_reference = Column(String(100), unique=True, index=True, nullable=False)
    gateway_provider = Column(String(50), default="PAYSTACK") # PAYSTACK, FLUTTERWAVE
    payment_channel = Column(String(50), default="CARD")      # CARD, BANK_TRANSFER, USSD
    amount_ngn = Column(Float, nullable=False)
    status = Column(String(50), default="INITIALIZED")        # INITIALIZED, PENDING, SUCCESSFUL, FAILED, REFUNDED
    verified_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    order = relationship("Order", back_populates="payments")


class Shipment(Base):
    __tablename__ = "shipments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id"), nullable=False)
    courier_name = Column(String(100), default="GIG Logistics") # GIG Logistics, Kwik Delivery, DHL NG
    waybill_number = Column(String(100), unique=True, index=True, nullable=False)
    tracking_url = Column(Text, nullable=True)
    status = Column(String(50), default="READY_FOR_PICKUP") # READY_FOR_PICKUP, PICKED_UP, IN_TRANSIT, OUT_FOR_DELIVERY, DELIVERED
    dispatched_at = Column(DateTime, nullable=True)
    estimated_delivery_date = Column(String(50), default="2-3 Business Days")
    created_at = Column(DateTime, default=datetime.utcnow)

    order = relationship("Order", back_populates="shipments")
    tracking_events = relationship("ShipmentTrackingEvent", back_populates="shipment", cascade="all, delete-orphan")


class ShipmentTrackingEvent(Base):
    __tablename__ = "shipment_tracking_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    shipment_id = Column(String(36), ForeignKey("shipments.id"), nullable=False)
    status_code = Column(String(50), nullable=False)
    status_description = Column(Text, nullable=False)
    location = Column(String(100), default="Lagos Central Hub")
    event_timestamp = Column(DateTime, default=datetime.utcnow)

    shipment = relationship("Shipment", back_populates="tracking_events")


class Promotion(Base):
    __tablename__ = "promotions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    promo_code = Column(String(50), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    discount_type = Column(String(20), default="PERCENTAGE") # PERCENTAGE, FIXED_AMOUNT
    discount_value = Column(Float, nullable=False)
    min_order_value_ngn = Column(Float, default=0.0)
    usage_limit = Column(Integer, default=500)
    usage_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)


class Review(Base):
    __tablename__ = "reviews"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    product_id = Column(String(36), ForeignKey("products.id"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    author_name = Column(String(100), nullable=False)
    rating = Column(Integer, default=5, nullable=False)
    title = Column(String(150), nullable=True)
    comment = Column(Text, nullable=False)
    is_verified_purchase = Column(Boolean, default=True)
    is_approved = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    product = relationship("Product", back_populates="reviews")
    user = relationship("User", back_populates="reviews")


class ReturnRequest(Base):
    __tablename__ = "return_requests"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    status = Column(String(50), default="UNDER_REVIEW") # UNDER_REVIEW, APPROVED_FOR_INSPECTION, INSPECTION_PASSED, REJECTED, REFUNDED
    reason = Column(String(100), nullable=False)
    customer_notes = Column(Text, nullable=True)
    proof_media_url = Column(Text, nullable=True)
    admin_notes = Column(Text, nullable=True)
    requested_at = Column(DateTime, default=datetime.utcnow)

    order = relationship("Order", back_populates="return_requests")
    user = relationship("User", back_populates="return_requests")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), nullable=True)
    action = Column(String(100), nullable=False)
    entity_name = Column(String(100), nullable=False)
    entity_id = Column(String(100), nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String(50), default="127.0.0.1")
    created_at = Column(DateTime, default=datetime.utcnow)
