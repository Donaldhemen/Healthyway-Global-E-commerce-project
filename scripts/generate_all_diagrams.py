import os
import subprocess

DIAGRAMS_DIR = "diagrams/src"
SVG_DIR = "diagrams/svg"
PNG_DIR = "diagrams/png"
os.makedirs(DIAGRAMS_DIR, exist_ok=True)
os.makedirs(SVG_DIR, exist_ok=True)
os.makedirs(PNG_DIR, exist_ok=True)

diagrams = {}

# 1. USE CASE DIAGRAM
diagrams["use_case.puml"] = """@startuml use_case
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
skinparam roundCorner 8
skinparam shadowing false
skinparam actorStyle awesome

left to right direction

actor "Guest Customer" as Guest
actor "Registered Customer" as Customer
actor "Administrator" as Admin
actor "Catalogue Manager" as CatMgr
actor "Inventory Manager" as InvMgr
actor "Fulfilment Manager" as FulfilMgr
actor "Customer Support" as Support

actor "Payment Gateway\\n(Paystack/Flutterwave)" as PSP <<System>>
actor "Logistics Partner\\n(GIGL/Kwik)" as Courier <<System>>
actor "Notification Gateway\\n(Termii/SendGrid)" as Notif <<System>>

Guest <|-- Customer

rectangle "Healthy Way Global E-Commerce Platform" {
    package "Product Discovery & Shopping" {
        usecase "UC01: Browse & Search Catalog" as UC01
        usecase "UC02: Compare Specifications" as UC02
        usecase "UC03: Manage Cart & Apply Promo" as UC03
        usecase "UC04: Register & Login (OTP/JWT)" as UC04
        usecase "UC05: Manage Delivery Addresses" as UC05
        usecase "UC06: Initiate Multi-Step Checkout" as UC06
        usecase "UC07: Validate Inventory & Reserve" as UC07
        usecase "UC08: Pay via Card / Transfer / USSD" as UC08
        usecase "UC09: Verify Payment Webhook" as UC09
    }
    
    package "Post-Purchase & Support" {
        usecase "UC10: Track Order & Shipments" as UC10
        usecase "UC11: Submit Product Review & Rating" as UC11
        usecase "UC12: Request Return & Upload Proof" as UC12
        usecase "UC13: Manage Support Tickets" as UC13
    }
    
    package "Administration & Operations" {
        usecase "UC14: Manage Products, Variants & Specs" as UC14
        usecase "UC15: Manage Stock & View Audit Logs" as UC15
        usecase "UC16: Fulfill Orders & Book Courier" as UC16
        usecase "UC17: Inspect Returns & Process Refunds" as UC17
        usecase "UC18: Configure Roles & Permissions" as UC18
        usecase "UC19: View Sales & Financial Reports" as UC19
    }
}

' Customer associations
Guest --> UC01
Guest --> UC02
Guest --> UC03
Guest --> UC04

Customer --> UC05
Customer --> UC06
Customer --> UC10
Customer --> UC11
Customer --> UC12
Customer --> UC13

' Includes & Extends
UC06 ..> UC07 : <<include>>
UC06 ..> UC08 : <<include>>
UC08 ..> UC09 : <<include>>
UC12 ..> UC17 : <<extend>>

' Staff associations
CatMgr --> UC14
InvMgr --> UC15
FulfilMgr --> UC16
Support --> UC13
Support --> UC17
Admin --> UC18
Admin --> UC19
Admin --> UC14
Admin --> UC15
Admin --> UC16

' External actors
UC08 --> PSP
UC09 <-- PSP
UC16 --> Courier
UC10 <-- Courier
UC04 --> Notif
UC08 --> Notif
UC10 --> Notif

@enduml
"""

# 2. CLASS DIAGRAM (OO Domain Model - 35 classes)
diagrams["class_diagram.puml"] = """@startuml class_diagram
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
skinparam classAttributeIconSize 0
skinparam roundCorner 6
skinparam shadowing false
skinparam linetype ortho

title Healthy Way Global - Object-Oriented Domain Model Class Diagram

package "Identity & Access Control" {
    class User {
        +id: UUID
        +email: String
        +phone_number: String
        +password_hash: String
        +is_active: Boolean
        +is_verified: Boolean
        +created_at: DateTime
        +verify_password(raw_pwd: String): Boolean
        +assign_role(role: Role): Void
        +has_permission(perm: String): Boolean
    }

    class Role {
        +id: UUID
        +name: String
        +description: String
        +created_at: DateTime
        +add_permission(perm: Permission): Void
    }

    class Permission {
        +id: UUID
        +code: String
        +resource: String
        +action: String
    }

    class UserRole {
        +user_id: UUID
        +role_id: UUID
        +assigned_at: DateTime
    }

    class RolePermission {
        +role_id: UUID
        +permission_id: UUID
        +granted_at: DateTime
    }

    class CustomerProfile {
        +id: UUID
        +user_id: UUID
        +first_name: String
        +last_name: String
        +loyalty_points: Integer
        +health_fitness_interests: List<String>
        +created_at: DateTime
        +get_full_name(): String
    }

    class Address {
        +id: UUID
        +customer_id: UUID
        +recipient_name: String
        +phone_number: String
        +street_address: String
        +city: String
        +state: String
        +lga: String
        +is_default_delivery: Boolean
        +validate_nigerian_lga(): Boolean
    }
}

package "Product Catalog & Inventory" {
    class Category {
        +id: UUID
        +parent_id: UUID
        +name: String
        +slug: String
        +description: String
        +image_url: String
        +is_active: Boolean
        +get_breadcrumbs(): List<Category>
    }

    class Brand {
        +id: UUID
        +name: String
        +slug: String
        +logo_url: String
        +origin_country: String
        +is_active: Boolean
    }

    class Product {
        +id: UUID
        +category_id: UUID
        +brand_id: UUID
        +name: String
        +slug: String
        +short_description: String
        +full_description: String
        +warranty_period_months: Integer
        +is_published: Boolean
        +created_at: DateTime
        +calculate_average_rating(): Float
        +get_price_range(): Tuple<Decimal, Decimal>
    }

    class ProductVariant {
        +id: UUID
        +product_id: UUID
        +sku: String
        +variant_name: String
        +price_ngn: Decimal
        +compare_at_price_ngn: Decimal
        +weight_kg: Float
        +dimensions_cm: String
        +is_active: Boolean
        +is_in_stock(): Boolean
    }

    class ProductImage {
        +id: UUID
        +product_id: UUID
        +image_url: String
        +alt_text: String
        +display_order: Integer
        +is_primary: Boolean
    }

    class ProductSpecification {
        +id: UUID
        +product_id: UUID
        +spec_key: String
        +spec_value: String
        +group_name: String
        +display_order: Integer
    }

    class Inventory {
        +id: UUID
        +product_variant_id: UUID
        +warehouse_location: String
        +quantity_on_hand: Integer
        +quantity_reserved: Integer
        +reorder_threshold: Integer
        +get_available_quantity(): Integer
        +reserve_stock(qty: Integer): Boolean
        +release_reservation(qty: Integer): Void
        +commit_stock(qty: Integer): Void
    }

    class InventoryTransaction {
        +id: UUID
        +inventory_id: UUID
        +transaction_type: EnumTransactionType
        +quantity_changed: Integer
        +balance_after: Integer
        +reference_id: String
        +performed_by: UUID
        +created_at: DateTime
    }
}

package "Cart & Wishlist" {
    class Cart {
        +id: UUID
        +customer_id: UUID
        +session_token: String
        +expires_at: DateTime
        +add_item(variant: ProductVariant, qty: Integer): Void
        +remove_item(item_id: UUID): Void
        +calculate_subtotal(): Decimal
    }

    class CartItem {
        +id: UUID
        +cart_id: UUID
        +product_variant_id: UUID
        +quantity: Integer
        +unit_price_snapshot: Decimal
        +get_line_total(): Decimal
    }

    class Wishlist {
        +id: UUID
        +customer_id: UUID
        +name: String
        +created_at: DateTime
    }

    class WishlistItem {
        +id: UUID
        +wishlist_id: UUID
        +product_id: UUID
        +added_at: DateTime
    }
}

package "Order, Payment & Fulfilment" {
    class Order {
        +id: UUID
        +order_number: String
        +customer_id: UUID
        +shipping_address_id: UUID
        +subtotal_ngn: Decimal
        +delivery_fee_ngn: Decimal
        +discount_total_ngn: Decimal
        +grand_total_ngn: Decimal
        +order_status: EnumOrderStatus
        +created_at: DateTime
        +calculate_totals(): Void
        +cancel_order(reason: String): Void
    }

    class OrderItem {
        +id: UUID
        +order_id: UUID
        +product_variant_id: UUID
        +product_name_snapshot: String
        +sku_snapshot: String
        +unit_price_ngn: Decimal
        +quantity: Integer
        +line_total_ngn: Decimal
    }

    class Payment {
        +id: UUID
        +order_id: UUID
        +payment_reference: String
        +gateway_provider: EnumGatewayProvider
        +payment_channel: EnumPaymentChannel
        +amount_ngn: Decimal
        +status: EnumPaymentStatus
        +verified_at: DateTime
        +initiate_transaction(): String
        +handle_webhook(payload: JSON): Boolean
    }

    class PaymentTransaction {
        +id: UUID
        +payment_id: UUID
        +gateway_reference: String
        +transaction_type: EnumTxType
        +status: String
        +raw_gateway_response: JSON
        +created_at: DateTime
    }

    class Courier {
        +id: UUID
        +name: String
        +code: String
        +api_endpoint: String
        +is_active: Boolean
    }

    class Shipment {
        +id: UUID
        +order_id: UUID
        +courier_id: UUID
        +waybill_number: String
        +tracking_url: String
        +status: EnumShipmentStatus
        +dispatched_at: DateTime
        +estimated_delivery_date: Date
        +generate_waybill(): String
    }

    class ShipmentTrackingEvent {
        +id: UUID
        +shipment_id: UUID
        +status_code: String
        +status_description: String
        +location: String
        +event_timestamp: DateTime
    }
}

package "Marketing, Reviews, Returns & Auditing" {
    class Promotion {
        +id: UUID
        +promo_code: String
        +discount_type: EnumDiscountType
        +discount_value: Decimal
        +min_order_value_ngn: Decimal
        +usage_limit: Integer
        +usage_count: Integer
        +starts_at: DateTime
        +expires_at: DateTime
        +is_valid_for_order(order: Order): Boolean
    }

    class PromotionRedemption {
        +id: UUID
        +promotion_id: UUID
        +order_id: UUID
        +customer_id: UUID
        +discount_amount_applied: Decimal
        +redeemed_at: DateTime
    }

    class Review {
        +id: UUID
        +product_id: UUID
        +customer_id: UUID
        +rating: Integer
        +title: String
        +comment: String
        +is_verified_purchase: Boolean
        +is_approved: Boolean
        +created_at: DateTime
    }

    class ReturnRequest {
        +id: UUID
        +order_id: UUID
        +customer_id: UUID
        +status: EnumReturnStatus
        +reason: String
        +customer_notes: String
        +requested_at: DateTime
        +review_request(approved: Boolean): Void
    }

    class ReturnItem {
        +id: UUID
        +return_request_id: UUID
        +order_item_id: UUID
        +quantity: Integer
        +condition_reported: String
        +inspection_result: String
    }

    class Refund {
        +id: UUID
        +return_request_id: UUID
        +payment_id: UUID
        +amount_ngn: Decimal
        +status: EnumRefundStatus
        +gateway_refund_id: String
        +processed_at: DateTime
        +execute_refund(): Boolean
    }

    class SupportTicket {
        +id: UUID
        +customer_id: UUID
        +order_id: UUID
        +ticket_number: String
        +subject: String
        +priority: EnumPriority
        +status: EnumTicketStatus
        +created_at: DateTime
    }

    class Notification {
        +id: UUID
        +user_id: UUID
        +channel: EnumChannel
        +recipient: String
        +subject: String
        +content: String
        +is_sent: Boolean
        +sent_at: DateTime
    }

    class AuditLog {
        +id: UUID
        +user_id: UUID
        +action: String
        +entity_name: String
        +entity_id: String
        +changes_json: JSON
        +ip_address: String
        +created_at: DateTime
    }
}

' Relationships & Multiplicities
User "1" *-- "0..*" UserRole
Role "1" *-- "0..*" UserRole
Role "1" *-- "0..*" RolePermission
Permission "1" *-- "0..*" RolePermission

User "1" -- "0..1" CustomerProfile
CustomerProfile "1" *-- "0..*" Address
CustomerProfile "1" -- "0..1" Cart
CustomerProfile "1" -- "0..*" Wishlist
CustomerProfile "1" -- "0..*" Order
CustomerProfile "1" -- "0..*" Review
CustomerProfile "1" -- "0..*" SupportTicket

Category "0..1" -- "0..*" Category : subcategories
Category "1" -- "0..*" Product
Brand "1" -- "0..*" Product
Product "1" *-- "1..*" ProductVariant
Product "1" *-- "1..*" ProductImage
Product "1" *-- "0..*" ProductSpecification
ProductVariant "1" -- "1" Inventory
Inventory "1" *-- "0..*" InventoryTransaction

Cart "1" *-- "0..*" CartItem
ProductVariant "1" -- "0..*" CartItem
Wishlist "1" *-- "0..*" WishlistItem
Product "1" -- "0..*" WishlistItem

Order "1" *-- "1..*" OrderItem
ProductVariant "1" -- "0..*" OrderItem
Address "1" -- "0..*" Order : shipping_address

Order "1" *-- "1..*" Payment
Payment "1" *-- "1..*" PaymentTransaction

Order "1" -- "0..*" Shipment
Courier "1" -- "0..*" Shipment
Shipment "1" *-- "0..*" ShipmentTrackingEvent

Promotion "1" -- "0..*" PromotionRedemption
Order "1" -- "0..1" PromotionRedemption

Product "1" *-- "0..*" Review

Order "1" -- "0..*" ReturnRequest
ReturnRequest "1" *-- "1..*" ReturnItem
OrderItem "1" -- "0..*" ReturnItem
ReturnRequest "0..1" -- "0..1" Refund
Payment "1" -- "0..*" Refund

User "1" -- "0..*" Notification
User "1" -- "0..*" AuditLog

@enduml
"""

# 3. ENTITY RELATIONSHIP DIAGRAM (PostgreSQL 3NF Schema)
diagrams["erd.puml"] = """@startuml erd
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
skinparam roundCorner 6
skinparam shadowing false
skinparam linetype ortho

title PostgreSQL Relational Entity-Relationship Diagram (3NF Normalized)

entity "users" as users {
    * id : UUID <<PK>>
    --
    * email : VARCHAR(255) <<UNIQUE>>
    * phone_number : VARCHAR(20) <<UNIQUE>>
    * password_hash : VARCHAR(255)
    * is_active : BOOLEAN
    * is_verified : BOOLEAN
    * created_at : TIMESTAMPTZ
    updated_at : TIMESTAMPTZ
}

entity "roles" as roles {
    * id : UUID <<PK>>
    --
    * name : VARCHAR(50) <<UNIQUE>>
    description : TEXT
    * created_at : TIMESTAMPTZ
}

entity "permissions" as permissions {
    * id : UUID <<PK>>
    --
    * code : VARCHAR(100) <<UNIQUE>>
    * resource : VARCHAR(50)
    * action : VARCHAR(50)
}

entity "user_roles" as user_roles {
    * user_id : UUID <<PK, FK>>
    * role_id : UUID <<PK, FK>>
    --
    * assigned_at : TIMESTAMPTZ
}

entity "role_permissions" as role_permissions {
    * role_id : UUID <<PK, FK>>
    * permission_id : UUID <<PK, FK>>
    --
    * granted_at : TIMESTAMPTZ
}

entity "customer_profiles" as customer_profiles {
    * id : UUID <<PK>>
    --
    * user_id : UUID <<FK, UNIQUE>>
    * first_name : VARCHAR(100)
    * last_name : VARCHAR(100)
    loyalty_points : INTEGER
    interests : JSONB
    created_at : TIMESTAMPTZ
}

entity "addresses" as addresses {
    * id : UUID <<PK>>
    --
    * customer_id : UUID <<FK>>
    * recipient_name : VARCHAR(200)
    * phone_number : VARCHAR(20)
    * street_address : TEXT
    * city : VARCHAR(100)
    * state : VARCHAR(50)
    * lga : VARCHAR(100)
    * is_default_delivery : BOOLEAN
    created_at : TIMESTAMPTZ
}

entity "categories" as categories {
    * id : UUID <<PK>>
    --
    parent_id : UUID <<FK>>
    * name : VARCHAR(150)
    * slug : VARCHAR(150) <<UNIQUE>>
    description : TEXT
    image_url : TEXT
    * is_active : BOOLEAN
}

entity "brands" as brands {
    * id : UUID <<PK>>
    --
    * name : VARCHAR(100)
    * slug : VARCHAR(100) <<UNIQUE>>
    logo_url : TEXT
    origin_country : VARCHAR(50)
}

entity "products" as products {
    * id : UUID <<PK>>
    --
    * category_id : UUID <<FK>>
    * brand_id : UUID <<FK>>
    * name : VARCHAR(255)
    * slug : VARCHAR(255) <<UNIQUE>>
    short_description : TEXT
    full_description : TEXT
    * warranty_months : INTEGER
    * is_published : BOOLEAN
    created_at : TIMESTAMPTZ
}

entity "product_variants" as product_variants {
    * id : UUID <<PK>>
    --
    * product_id : UUID <<FK>>
    * sku : VARCHAR(100) <<UNIQUE>>
    * variant_name : VARCHAR(100)
    * price_ngn : NUMERIC(12,2)
    compare_at_price_ngn : NUMERIC(12,2)
    * weight_kg : NUMERIC(8,2)
    dimensions_cm : VARCHAR(50)
    * is_active : BOOLEAN
}

entity "product_images" as product_images {
    * id : UUID <<PK>>
    --
    * product_id : UUID <<FK>>
    * image_url : TEXT
    alt_text : VARCHAR(255)
    * display_order : INTEGER
    * is_primary : BOOLEAN
}

entity "product_specifications" as product_specifications {
    * id : UUID <<PK>>
    --
    * product_id : UUID <<FK>>
    * spec_key : VARCHAR(100)
    * spec_value : TEXT
    group_name : VARCHAR(50)
    display_order : INTEGER
}

entity "inventories" as inventories {
    * id : UUID <<PK>>
    --
    * product_variant_id : UUID <<FK, UNIQUE>>
    warehouse_location : VARCHAR(100)
    * quantity_on_hand : INTEGER
    * quantity_reserved : INTEGER
    * reorder_threshold : INTEGER
    updated_at : TIMESTAMPTZ
}

entity "inventory_transactions" as inventory_transactions {
    * id : UUID <<PK>>
    --
    * inventory_id : UUID <<FK>>
    * transaction_type : VARCHAR(50)
    * quantity_changed : INTEGER
    * balance_after : INTEGER
    reference_id : VARCHAR(100)
    performed_by : UUID <<FK>>
    * created_at : TIMESTAMPTZ
}

entity "carts" as carts {
    * id : UUID <<PK>>
    --
    customer_id : UUID <<FK>>
    session_token : VARCHAR(255) <<UNIQUE>>
    * expires_at : TIMESTAMPTZ
    created_at : TIMESTAMPTZ
}

entity "cart_items" as cart_items {
    * id : UUID <<PK>>
    --
    * cart_id : UUID <<FK>>
    * product_variant_id : UUID <<FK>>
    * quantity : INTEGER
    * unit_price_snapshot : NUMERIC(12,2)
}

entity "orders" as orders {
    * id : UUID <<PK>>
    --
    * order_number : VARCHAR(50) <<UNIQUE>>
    * customer_id : UUID <<FK>>
    * shipping_address_id : UUID <<FK>>
    * subtotal_ngn : NUMERIC(12,2)
    * delivery_fee_ngn : NUMERIC(12,2)
    * discount_total_ngn : NUMERIC(12,2)
    * grand_total_ngn : NUMERIC(12,2)
    * order_status : VARCHAR(50)
    * created_at : TIMESTAMPTZ
}

entity "order_items" as order_items {
    * id : UUID <<PK>>
    --
    * order_id : UUID <<FK>>
    * product_variant_id : UUID <<FK>>
    * product_name_snapshot : VARCHAR(255)
    * sku_snapshot : VARCHAR(100)
    * unit_price_ngn : NUMERIC(12,2)
    * quantity : INTEGER
    * line_total_ngn : NUMERIC(12,2)
}

entity "payments" as payments {
    * id : UUID <<PK>>
    --
    * order_id : UUID <<FK>>
    * payment_reference : VARCHAR(100) <<UNIQUE>>
    * gateway_provider : VARCHAR(50)
    payment_channel : VARCHAR(50)
    * amount_ngn : NUMERIC(12,2)
    * status : VARCHAR(50)
    verified_at : TIMESTAMPTZ
}

entity "payment_transactions" as payment_transactions {
    * id : UUID <<PK>>
    --
    * payment_id : UUID <<FK>>
    gateway_reference : VARCHAR(100)
    transaction_type : VARCHAR(50)
    status : VARCHAR(50)
    raw_response : JSONB
    created_at : TIMESTAMPTZ
}

entity "couriers" as couriers {
    * id : UUID <<PK>>
    --
    * name : VARCHAR(100)
    * code : VARCHAR(50) <<UNIQUE>>
    api_endpoint : TEXT
    * is_active : BOOLEAN
}

entity "shipments" as shipments {
    * id : UUID <<PK>>
    --
    * order_id : UUID <<FK>>
    * courier_id : UUID <<FK>>
    waybill_number : VARCHAR(100) <<UNIQUE>>
    tracking_url : TEXT
    * status : VARCHAR(50)
    dispatched_at : TIMESTAMPTZ
    estimated_delivery_date : DATE
}

entity "shipment_tracking_events" as shipment_tracking_events {
    * id : UUID <<PK>>
    --
    * shipment_id : UUID <<FK>>
    * status_code : VARCHAR(50)
    status_description : TEXT
    location : VARCHAR(100)
    * event_timestamp : TIMESTAMPTZ
}

entity "promotions" as promotions {
    * id : UUID <<PK>>
    --
    * promo_code : VARCHAR(50) <<UNIQUE>>
    * discount_type : VARCHAR(20)
    * discount_value : NUMERIC(10,2)
    min_order_value_ngn : NUMERIC(12,2)
    * usage_limit : INTEGER
    * usage_count : INTEGER
    * starts_at : TIMESTAMPTZ
    * expires_at : TIMESTAMPTZ
}

entity "promotion_redemptions" as promotion_redemptions {
    * id : UUID <<PK>>
    --
    * promotion_id : UUID <<FK>>
    * order_id : UUID <<FK, UNIQUE>>
    * customer_id : UUID <<FK>>
    * discount_amount_applied : NUMERIC(12,2)
    * redeemed_at : TIMESTAMPTZ
}

entity "reviews" as reviews {
    * id : UUID <<PK>>
    --
    * product_id : UUID <<FK>>
    * customer_id : UUID <<FK>>
    * rating : SMALLINT
    title : VARCHAR(150)
    comment : TEXT
    * is_verified_purchase : BOOLEAN
    * is_approved : BOOLEAN
    * created_at : TIMESTAMPTZ
}

entity "return_requests" as return_requests {
    * id : UUID <<PK>>
    --
    * order_id : UUID <<FK>>
    * customer_id : UUID <<FK>>
    * status : VARCHAR(50)
    * reason : VARCHAR(100)
    customer_notes : TEXT
    * requested_at : TIMESTAMPTZ
}

entity "return_items" as return_items {
    * id : UUID <<PK>>
    --
    * return_request_id : UUID <<FK>>
    * order_item_id : UUID <<FK>>
    * quantity : INTEGER
    condition_reported : VARCHAR(100)
    inspection_result : VARCHAR(100)
}

entity "refunds" as refunds {
    * id : UUID <<PK>>
    --
    return_request_id : UUID <<FK, UNIQUE>>
    * payment_id : UUID <<FK>>
    * amount_ngn : NUMERIC(12,2)
    * status : VARCHAR(50)
    gateway_refund_id : VARCHAR(100)
    processed_at : TIMESTAMPTZ
}

entity "audit_logs" as audit_logs {
    * id : UUID <<PK>>
    --
    user_id : UUID <<FK>>
    * action : VARCHAR(100)
    * entity_name : VARCHAR(100)
    * entity_id : VARCHAR(100)
    changes_json : JSONB
    ip_address : VARCHAR(45)
    * created_at : TIMESTAMPTZ
}

' Entity Relationships
users ||--o{ user_roles
roles ||--o{ user_roles
roles ||--o{ role_permissions
permissions ||--o{ role_permissions

users ||--o| customer_profiles
customer_profiles ||--o{ addresses
customer_profiles ||--o| carts
customer_profiles ||--o{ orders
customer_profiles ||--o{ reviews

categories ||--o{ categories : "parent_id"
categories ||--o{ products
brands ||--o{ products
products ||--|{ product_variants
products ||--|{ product_images
products ||--o{ product_specifications
product_variants ||--|| inventories
inventories ||--o{ inventory_transactions

carts ||--o{ cart_items
product_variants ||--o{ cart_items

orders ||--|{ order_items
product_variants ||--o{ order_items
addresses ||--o{ orders
orders ||--|{ payments
payments ||--|{ payment_transactions

orders ||--o{ shipments
couriers ||--o{ shipments
shipments ||--o{ shipment_tracking_events

promotions ||--o{ promotion_redemptions
orders ||--o| promotion_redemptions
products ||--o{ reviews

orders ||--o{ return_requests
return_requests ||--|{ return_items
order_items ||--o{ return_items
return_requests ||--o| refunds
payments ||--o{ refunds
users ||--o{ audit_logs

@enduml
"""

# Write initial set
for fname, content in diagrams.items():
    with open(os.path.join(DIAGRAMS_DIR, fname), "w", encoding="utf-8") as f:
        f.write(content)
print(f"Generated {len(diagrams)} base diagrams")
