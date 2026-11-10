-- =============================================================================
-- HEALTHY WAY GLOBAL E-COMMERCE PLATFORM
-- Relational Database Schema Specification (PostgreSQL 15 / 16 Compatible)
-- Normalized to Third Normal Form (3NF) with Explicit Business Constraints
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------

CREATE TYPE enum_user_role AS ENUM (
    'SUPER_ADMIN',
    'ADMINISTRATOR',
    'CATALOGUE_MANAGER',
    'INVENTORY_MANAGER',
    'FULFILMENT_MANAGER',
    'CUSTOMER_SUPPORT',
    'REGISTERED_CUSTOMER'
);

CREATE TYPE enum_order_status AS ENUM (
    'PENDING_PAYMENT',
    'PAID',
    'PROCESSING',
    'READY_FOR_PICKUP',
    'DISPATCHED',
    'IN_TRANSIT',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED_USER',
    'CANCELLED_EXPIRED',
    'CANCELLED_REFUNDED',
    'RETURN_REQUESTED',
    'REFUNDED',
    'CLOSED'
);

CREATE TYPE enum_payment_gateway AS ENUM (
    'PAYSTACK',
    'FLUTTERWAVE',
    'OFFLINE_BANK_TRANSFER'
);

CREATE TYPE enum_payment_channel AS ENUM (
    'CARD',
    'BANK_TRANSFER',
    'USSD',
    'PAY_ON_DELIVERY',
    'BANK_DIRECT_DEBIT'
);

CREATE TYPE enum_payment_status AS ENUM (
    'INITIALIZED',
    'PENDING',
    'SUCCESSFUL',
    'FAILED',
    'ABANDONED',
    'REFUNDED'
);

CREATE TYPE enum_shipment_status AS ENUM (
    'UNFULFILLED',
    'READY_FOR_PICKUP',
    'PICKED_UP',
    'IN_TRANSIT',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'ATTEMPT_FAILED',
    'RETURNED_TO_SENDER'
);

CREATE TYPE enum_return_status AS ENUM (
    'REQUESTED',
    'UNDER_REVIEW',
    'APPROVED_FOR_INSPECTION',
    'REJECTED',
    'IN_TRANSIT_TO_WAREHOUSE',
    'RECEIVED_AT_WAREHOUSE',
    'UNDER_INSPECTION',
    'INSPECTION_PASSED',
    'INSPECTION_FAILED',
    'REFUND_TRIGGERED',
    'CLOSED'
);

CREATE TYPE enum_refund_status AS ENUM (
    'PENDING_APPROVAL',
    'APPROVED',
    'PROCESSING',
    'COMPLETED',
    'FAILED',
    'REJECTED'
);

CREATE TYPE enum_discount_type AS ENUM (
    'PERCENTAGE',
    'FIXED_AMOUNT',
    'FREE_SHIPPING'
);

CREATE TYPE enum_inventory_tx_type AS ENUM (
    'INITIAL_STOCK',
    'REPLENISHMENT',
    'RESERVATION',
    'RESERVATION_EXPIRED',
    'DEDUCTION_FULFILLMENT',
    'RETURN_RESTOCK',
    'DAMAGE_SHRINKAGE_WRITE_OFF',
    'CYCLE_COUNT_ADJUSTMENT'
);

-- -----------------------------------------------------------------------------
-- 1. IDENTITY & ACCESS CONTROL (RBAC)
-- -----------------------------------------------------------------------------

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT uq_users_phone UNIQUE (phone_number),
    CONSTRAINT chk_users_phone_format CHECK (phone_number ~ '^\+234[0-9]{10}$')
);

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_roles_name UNIQUE (name)
);

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(100) NOT NULL,
    resource VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    CONSTRAINT uq_permissions_code UNIQUE (code)
);

CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE customer_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    loyalty_points INTEGER NOT NULL DEFAULT 0,
    health_interests JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_customer_profiles_user UNIQUE (user_id),
    CONSTRAINT chk_loyalty_points_non_negative CHECK (loyalty_points >= 0)
);

CREATE TABLE addresses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customer_profiles(id) ON DELETE CASCADE,
    recipient_name VARCHAR(200) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    street_address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(50) NOT NULL,
    lga VARCHAR(100) NOT NULL,
    is_default_delivery BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_address_phone CHECK (phone_number ~ '^\+234[0-9]{10}$')
);

-- -----------------------------------------------------------------------------
-- 2. PRODUCT CATALOG & INVENTORY
-- -----------------------------------------------------------------------------

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(150) NOT NULL,
    description TEXT,
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_categories_slug UNIQUE (slug)
);

CREATE TABLE brands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    logo_url TEXT,
    origin_country VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_brands_slug UNIQUE (slug)
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    brand_id UUID NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    short_description TEXT NOT NULL,
    full_description TEXT NOT NULL,
    warranty_months INTEGER NOT NULL DEFAULT 12,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_products_slug UNIQUE (slug),
    CONSTRAINT chk_warranty_months_positive CHECK (warranty_months >= 0)
);

CREATE TABLE product_variants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku VARCHAR(100) NOT NULL,
    variant_name VARCHAR(100) NOT NULL,
    price_ngn NUMERIC(12,2) NOT NULL,
    compare_at_price_ngn NUMERIC(12,2),
    weight_kg NUMERIC(8,2) NOT NULL,
    dimensions_cm VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_product_variants_sku UNIQUE (sku),
    CONSTRAINT chk_price_positive CHECK (price_ngn > 0),
    CONSTRAINT chk_weight_positive CHECK (weight_kg > 0)
);

CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    alt_text VARCHAR(255),
    display_order INTEGER NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE product_specifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    spec_key VARCHAR(100) NOT NULL,
    spec_value TEXT NOT NULL,
    group_name VARCHAR(50) DEFAULT 'General',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE inventories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    warehouse_location VARCHAR(100) NOT NULL DEFAULT 'Ikeja Central Warehouse',
    quantity_on_hand INTEGER NOT NULL DEFAULT 0,
    quantity_reserved INTEGER NOT NULL DEFAULT 0,
    reorder_threshold INTEGER NOT NULL DEFAULT 5,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_inventories_variant UNIQUE (product_variant_id),
    CONSTRAINT chk_qty_on_hand_non_negative CHECK (quantity_on_hand >= 0),
    CONSTRAINT chk_qty_reserved_non_negative CHECK (quantity_reserved >= 0),
    CONSTRAINT chk_qty_reserved_lte_on_hand CHECK (quantity_reserved <= quantity_on_hand)
);

CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inventory_id UUID NOT NULL REFERENCES inventories(id) ON DELETE CASCADE,
    transaction_type enum_inventory_tx_type NOT NULL,
    quantity_changed INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    reference_id VARCHAR(100),
    performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 3. CART & WISHLIST
-- -----------------------------------------------------------------------------

CREATE TABLE carts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES customer_profiles(id) ON DELETE CASCADE,
    session_token VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_carts_session UNIQUE (session_token)
);

CREATE TABLE cart_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price_snapshot NUMERIC(12,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cart_items_variant UNIQUE (cart_id, product_variant_id),
    CONSTRAINT chk_cart_item_quantity CHECK (quantity > 0)
);

CREATE TABLE wishlists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customer_profiles(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL DEFAULT 'My Saved Items',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE wishlist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wishlist_id UUID NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_wishlist_product UNIQUE (wishlist_id, product_id)
);

-- -----------------------------------------------------------------------------
-- 4. ORDERS & ORDER ITEMS
-- -----------------------------------------------------------------------------

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(50) NOT NULL,
    customer_id UUID NOT NULL REFERENCES customer_profiles(id) ON DELETE RESTRICT,
    shipping_address_id UUID NOT NULL REFERENCES addresses(id) ON DELETE RESTRICT,
    subtotal_ngn NUMERIC(12,2) NOT NULL,
    delivery_fee_ngn NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    discount_total_ngn NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    grand_total_ngn NUMERIC(12,2) NOT NULL,
    order_status enum_order_status NOT NULL DEFAULT 'PENDING_PAYMENT',
    customer_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_orders_order_number UNIQUE (order_number),
    CONSTRAINT chk_order_subtotal CHECK (subtotal_ngn >= 0),
    CONSTRAINT chk_order_grand_total CHECK (grand_total_ngn >= 0)
);

-- Intentional denormalization: snapshots preserve contract price and item name
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    product_name_snapshot VARCHAR(255) NOT NULL,
    sku_snapshot VARCHAR(100) NOT NULL,
    unit_price_ngn NUMERIC(12,2) NOT NULL,
    quantity INTEGER NOT NULL,
    line_total_ngn NUMERIC(12,2) NOT NULL,
    CONSTRAINT chk_order_item_qty CHECK (quantity > 0),
    CONSTRAINT chk_order_item_price CHECK (unit_price_ngn >= 0)
);

-- -----------------------------------------------------------------------------
-- 5. PAYMENTS & TRANSACTIONS
-- -----------------------------------------------------------------------------

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    payment_reference VARCHAR(100) NOT NULL,
    gateway_provider enum_payment_gateway NOT NULL,
    payment_channel enum_payment_channel,
    amount_ngn NUMERIC(12,2) NOT NULL,
    status enum_payment_status NOT NULL DEFAULT 'INITIALIZED',
    gateway_authorization_code VARCHAR(100),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_payments_reference UNIQUE (payment_reference),
    CONSTRAINT chk_payment_amount CHECK (amount_ngn > 0)
);

CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    gateway_reference VARCHAR(100),
    transaction_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    raw_response JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 6. COURIERS & SHIPMENTS
-- -----------------------------------------------------------------------------

CREATE TABLE couriers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL,
    api_endpoint TEXT,
    tracking_url_template TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_couriers_code UNIQUE (code)
);

CREATE TABLE shipments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    courier_id UUID NOT NULL REFERENCES couriers(id) ON DELETE RESTRICT,
    waybill_number VARCHAR(100),
    tracking_url TEXT,
    status enum_shipment_status NOT NULL DEFAULT 'UNFULFILLED',
    dispatched_at TIMESTAMPTZ,
    estimated_delivery_date DATE,
    actual_delivery_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_shipments_waybill UNIQUE (waybill_number)
);

CREATE TABLE shipment_tracking_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    status_code VARCHAR(50) NOT NULL,
    status_description TEXT NOT NULL,
    location VARCHAR(100),
    event_timestamp TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 7. PROMOTIONS & REDEMPTIONS
-- -----------------------------------------------------------------------------

CREATE TABLE promotions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    promo_code VARCHAR(50) NOT NULL,
    description TEXT,
    discount_type enum_discount_type NOT NULL,
    discount_value NUMERIC(10,2) NOT NULL,
    min_order_value_ngn NUMERIC(12,2) DEFAULT 0.00,
    usage_limit INTEGER NOT NULL DEFAULT 100,
    usage_count INTEGER NOT NULL DEFAULT 0,
    starts_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_promotions_code UNIQUE (promo_code),
    CONSTRAINT chk_discount_positive CHECK (discount_value > 0),
    CONSTRAINT chk_promo_dates CHECK (expires_at > starts_at)
);

CREATE TABLE promotion_redemptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE RESTRICT,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customer_profiles(id) ON DELETE RESTRICT,
    discount_amount_applied NUMERIC(12,2) NOT NULL,
    redeemed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_order_promo UNIQUE (order_id)
);

-- -----------------------------------------------------------------------------
-- 8. REVIEWS & RATINGS
-- -----------------------------------------------------------------------------

CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customer_profiles(id) ON DELETE RESTRICT,
    rating SMALLINT NOT NULL,
    title VARCHAR(150),
    comment TEXT,
    is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
    is_approved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_rating_range CHECK (rating >= 1 AND rating <= 5)
);

-- -----------------------------------------------------------------------------
-- 9. RETURNS & REFUNDS
-- -----------------------------------------------------------------------------

CREATE TABLE return_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES customer_profiles(id) ON DELETE RESTRICT,
    status enum_return_status NOT NULL DEFAULT 'REQUESTED',
    reason VARCHAR(100) NOT NULL,
    customer_notes TEXT,
    proof_media_urls JSONB DEFAULT '[]'::jsonb,
    staff_notes TEXT,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE return_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    return_request_id UUID NOT NULL REFERENCES return_requests(id) ON DELETE CASCADE,
    order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL DEFAULT 1,
    condition_reported VARCHAR(100),
    inspection_result VARCHAR(100),
    CONSTRAINT chk_return_item_qty CHECK (quantity > 0)
);

CREATE TABLE refunds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    return_request_id UUID REFERENCES return_requests(id) ON DELETE SET NULL,
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
    amount_ngn NUMERIC(12,2) NOT NULL,
    status enum_refund_status NOT NULL DEFAULT 'PENDING_APPROVAL',
    gateway_refund_id VARCHAR(100),
    reason TEXT,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_refunds_return_req UNIQUE (return_request_id),
    CONSTRAINT chk_refund_amount CHECK (amount_ngn > 0)
);

-- -----------------------------------------------------------------------------
-- 10. CUSTOMER SUPPORT & NOTIFICATIONS
-- -----------------------------------------------------------------------------

CREATE TABLE support_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customer_profiles(id) ON DELETE RESTRICT,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    ticket_number VARCHAR(50) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tickets_number UNIQUE (ticket_number)
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel VARCHAR(30) NOT NULL,
    recipient VARCHAR(255) NOT NULL,
    subject VARCHAR(255),
    content TEXT NOT NULL,
    is_sent BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 11. AUDIT LOGS
-- -----------------------------------------------------------------------------

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    changes_json JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- INDEXES & PERFORMANCE OPTIMIZATIONS
-- -----------------------------------------------------------------------------

-- Full text search index on products
CREATE INDEX idx_products_fts ON products USING gin(to_tsvector('english', name || ' ' || short_description || ' ' || full_description));
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_brand ON products(brand_id);
CREATE INDEX idx_products_published ON products(is_published);

-- Variant & Inventory indexes
CREATE INDEX idx_variants_product ON product_variants(product_id);
CREATE INDEX idx_inventories_variant ON inventories(product_variant_id);
CREATE INDEX idx_inv_tx_inventory ON inventory_transactions(inventory_id);

-- Order & Payment indexes
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(order_status);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_payments_order ON payments(order_id);
CREATE INDEX idx_payments_reference ON payments(payment_reference);
CREATE INDEX idx_shipments_order ON shipments(order_id);

-- Cart index
CREATE INDEX idx_cart_session ON carts(session_token);

-- Audit log index
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_entity ON audit_logs(entity_name, entity_id);

-- -----------------------------------------------------------------------------
-- SEED INITIAL RBAC ROLES & ESSENTIAL PERMISSIONS
-- -----------------------------------------------------------------------------

INSERT INTO roles (name, description) VALUES
('SUPER_ADMIN', 'Unrestricted administrative privileges'),
('ADMINISTRATOR', 'Store executive with full operational controls'),
('CATALOGUE_MANAGER', 'Manages products, categories, variants and specifications'),
('INVENTORY_MANAGER', 'Manages warehouse stock levels, cycle counts and replenishment'),
('FULFILMENT_MANAGER', 'Processes picklists, packing slips and courier dispatch'),
('CUSTOMER_SUPPORT', 'Handles customer tickets, RMA evaluations and chat'),
('REGISTERED_CUSTOMER', 'Standard customer shopping account');

INSERT INTO permissions (code, resource, action, description) VALUES
('catalog:create', 'catalog', 'create', 'Create new products and variants'),
('catalog:update', 'catalog', 'update', 'Edit catalog items and specifications'),
('catalog:delete', 'catalog', 'delete', 'Archive or delete products'),
('inventory:adjust', 'inventory', 'adjust', 'Perform manual stock adjustments'),
('orders:view_all', 'orders', 'view', 'View all customer orders'),
('orders:dispatch', 'orders', 'dispatch', 'Generate waybills and mark dispatched'),
('returns:approve', 'returns', 'approve', 'Approve customer RMA requests'),
('refunds:process', 'refunds', 'execute', 'Initiate gateway refunds via Paystack'),
('rbac:manage', 'rbac', 'manage', 'Assign roles and permissions to staff');

INSERT INTO couriers (name, code, api_endpoint, tracking_url_template) VALUES
('GIG Logistics', 'GIGL', 'https://api.giglogistics.com/v1', 'https://giglogistics.com/track/{waybill}'),
('Kwik Delivery', 'KWIK', 'https://api.kwik.delivery/v1', 'https://track.kwik.delivery/{waybill}'),
('DHL Express Nigeria', 'DHL_NG', 'https://api.dhl.com/v1', 'https://www.dhl.com/ng-en/home/tracking.html?tracking-id={waybill}');
