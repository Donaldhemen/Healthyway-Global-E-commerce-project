# Database Relationship Validation and Architecture Audit

**Project:** Healthy Way Global E-Commerce Platform  
**Target RDBMS:** PostgreSQL 15 / 16  
**Document Status:** Approved & Audited  
**Standard:** Third Normal Form (3NF) Relational Architecture with Controlled Denormalization  

---

## 1. Executive Summary

This document provides a mandatory relationship consistency audit and technical explanation of the relational database persistence model for Healthy Way Global. It cross-validates the domain model class diagram with the physical PostgreSQL schema, verifying referential integrity, cardinality constraints, normalization rules, and state mutation mechanics across the checkout, payment, fulfillment, and refund pipelines.

---

## 2. Comprehensive Relationship Audit Matrix

The following table documents every entity-to-entity relationship modeled in the Healthy Way Global platform schema:

| Entity A | Entity B | Relationship Type | Cardinality | Foreign Key Location | Business Explanation | Participation (A / B) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **users** | **user_roles** | One-to-Many | `1 : 0..*` | `user_roles.user_id` | A user can be assigned multiple operational roles; resolved via junction table. | Mandatory / Optional |
| **roles** | **user_roles** | One-to-Many | `1 : 0..*` | `user_roles.role_id` | A role can be assigned to multiple system users. | Mandatory / Optional |
| **roles** | **role_permissions** | One-to-Many | `1 : 0..*` | `role_permissions.role_id` | Roles bundle granular system permissions; resolved via junction table. | Mandatory / Optional |
| **permissions**| **role_permissions** | One-to-Many | `1 : 0..*` | `role_permissions.permission_id` | Granular permission assigned across multiple roles. | Mandatory / Optional |
| **users** | **customer_profiles** | One-to-One | `1 : 0..1` | `customer_profiles.user_id` | Identity credentials (auth) are isolated from customer demographic/loyalty data. | Optional / Mandatory |
| **customer_profiles** | **addresses** | One-to-Many | `1 : 0..*` | `addresses.customer_id` | Customers can maintain multiple delivery locations across Nigerian states/LGAs. | Mandatory / Optional |
| **categories** | **categories** | One-to-Many (Self) | `0..1 : 0..*` | `categories.parent_id` | Hierarchical taxonomy allowing nested subcategories (e.g., Massage -> Handheld). | Optional / Optional |
| **categories** | **products** | One-to-Many | `1 : 0..*` | `products.category_id` | Every wellness product belongs to exactly one primary category for indexing. | Mandatory / Optional |
| **brands** | **products** | One-to-Many | `1 : 0..*` | `products.brand_id` | Products belong to an authentic brand (e.g., Theragun, Hyperice, NordicTrack). | Mandatory / Optional |
| **products** | **product_variants**| One-to-Many | `1 : 1..*` | `product_variants.product_id` | A product must have at least one sellable SKU with distinct price, color, or spec. | Mandatory / Mandatory |
| **products** | **product_images** | One-to-Many | `1 : 1..*` | `product_images.product_id` | Products require at least one primary showcase image and gallery angles. | Mandatory / Mandatory |
| **products** | **product_specifications** | One-to-Many | `1 : 0..*` | `product_specifications.product_id` | Key technical specs (stall force, wattage, weight capacity) stored as key-values. | Mandatory / Optional |
| **product_variants** | **inventories** | One-to-One | `1 : 1` | `inventories.product_variant_id` | Every sellable SKU is bound to exactly one inventory tracking record. | Mandatory / Mandatory |
| **inventories** | **inventory_transactions** | One-to-Many | `1 : 0..*` | `inventory_transactions.inventory_id` | Immutable audit trail for every stock receipt, reservation, deduction, and adjustment. | Mandatory / Optional |
| **customer_profiles** | **carts** | One-to-One | `0..1 : 1` | `carts.customer_id` | A customer owns an active cart; unauthenticated guests use `session_token`. | Optional / Mandatory |
| **carts** | **cart_items** | One-to-Many | `1 : 0..*` | `cart_items.cart_id` | Cart contains zero or more variant line items with quantity and price snapshots. | Mandatory / Optional |
| **product_variants** | **cart_items** | One-to-Many | `1 : 0..*` | `cart_items.product_variant_id` | A variant can be added to multiple customer carts simultaneously. | Mandatory / Optional |
| **customer_profiles** | **wishlists** | One-to-Many | `1 : 0..*` | `wishlists.customer_id` | Registered customers can create saved item lists for future purchase. | Mandatory / Optional |
| **wishlists** | **wishlist_items** | One-to-Many | `1 : 0..*` | `wishlist_items.wishlist_id` | Wishlists hold references to desired products. | Mandatory / Optional |
| **customer_profiles** | **orders** | One-to-Many | `1 : 0..*` | `orders.customer_id` | A customer can place multiple historical orders; customer record cannot be deleted. | Mandatory / Optional |
| **addresses** | **orders** | One-to-Many | `1 : 0..*` | `orders.shipping_address_id` | Saved Nigerian address used as destination for physical shipment. | Mandatory / Optional |
| **orders** | **order_items** | One-to-Many | `1 : 1..*` | `order_items.order_id` | An order must contain one or more immutable purchased line items. | Mandatory / Mandatory |
| **product_variants** | **order_items** | One-to-Many | `1 : 0..*` | `order_items.product_variant_id` | Variant associated with order item; restricted from deletion if active orders exist. | Mandatory / Optional |
| **orders** | **payments** | One-to-Many | `1 : 1..*` | `payments.order_id` | An order initiates payment attempts; multiple if initial attempts fail or split. | Mandatory / Mandatory |
| **payments** | **payment_transactions** | One-to-Many | `1 : 1..*` | `payment_transactions.payment_id` | Log of raw gateway callback events, charge requests, and verification payloads. | Mandatory / Mandatory |
| **orders** | **shipments** | One-to-Many | `1 : 0..*` | `shipments.order_id` | An order generates physical parcel shipments (supports split shipments for heavy items).| Mandatory / Optional |
| **couriers** | **shipments** | One-to-Many | `1 : 0..*` | `shipments.courier_id` | Assigned courier (GIG Logistics, Kwik, DHL NG) handling transport. | Mandatory / Optional |
| **shipments** | **shipment_tracking_events** | One-to-Many | `1 : 0..*` | `shipment_tracking_events.shipment_id` | Chronological log of transit milestones (hub arrival, out for delivery, signed). | Mandatory / Optional |
| **promotions** | **promotion_redemptions** | One-to-Many | `1 : 0..*` | `promotion_redemptions.promotion_id` | Tracks each redemption of a promotional voucher against total usage limits. | Mandatory / Optional |
| **orders** | **promotion_redemptions** | One-to-One | `0..1 : 1` | `promotion_redemptions.order_id` | An order can have at most one promotional code applied at checkout. | Optional / Mandatory |
| **products** | **reviews** | One-to-Many | `1 : 0..*` | `reviews.product_id` | Products accumulate public customer ratings and reviews. | Mandatory / Optional |
| **customer_profiles** | **reviews** | One-to-Many | `1 : 0..*` | `reviews.customer_id` | Reviews are authored by registered customers (verified purchase flagged). | Mandatory / Optional |
| **orders** | **return_requests**| One-to-Many | `1 : 0..*` | `return_requests.order_id` | Customer can initiate return merchandise authorization (RMA) within 7 days. | Mandatory / Optional |
| **return_requests** | **return_items** | One-to-Many | `1 : 1..*` | `return_items.return_request_id` | RMA explicitly lists the specific order line items and quantities being returned. | Mandatory / Mandatory |
| **order_items** | **return_items** | One-to-Many | `1 : 0..*` | `return_items.order_item_id` | Connects returned unit back to original invoiced line item. | Mandatory / Optional |
| **return_requests** | **refunds** | One-to-One | `0..1 : 0..1` | `refunds.return_request_id` | Approved RMA triggers at most one financial refund transaction. | Optional / Optional |
| **payments** | **refunds** | One-to-Many | `1 : 0..*` | `refunds.payment_id` | Financial reversal issued against the original payment gateway charge ID. | Mandatory / Optional |
| **customer_profiles** | **support_tickets**| One-to-Many | `1 : 0..*` | `support_tickets.customer_id` | Helpdesk tickets submitted by customer for inquiries or warranty service. | Mandatory / Optional |
| **users** | **audit_logs** | One-to-Many | `0..1 : 0..*` | `audit_logs.user_id` | Immutable security log recording actor ID, action, changed JSON data, and client IP. | Optional / Optional |

---

## 3. Structural Consistency & Normalization Verification

### 3.1 Third Normal Form (3NF) Compliance
The database strictly satisfies 3NF requirements:
1. **1NF**: Every column contains atomic scalar values. Repeating groups (such as product images or variants) are normalized into child tables (`product_images`, `product_variants`).
2. **2NF**: All non-key attributes are fully functionally dependent on the entire primary key. In compound key tables (`user_roles`, `role_permissions`), attributes like `assigned_at` depend on the composite key.
3. **3NF**: No transitive dependencies exist. For example, customer delivery addresses store foreign keys to `customer_profiles`, and orders link to `addresses` rather than duplicating complete street, LGA, and State data.

### 3.2 Intentional Controlled Denormalization
To safeguard financial and contractual integrity, the platform implements **deliberate price and product snapshots** in `order_items`:
- **`product_name_snapshot`**: Protects historical invoices if catalogue managers rename the product.
- **`sku_snapshot`**: Preserves SKU identity at the time of purchase.
- **`unit_price_ngn` & `line_total_ngn`**: Guarantees that future price changes on `product_variants` do not retroactively alter previously paid orders.

---

## 4. Fundamental Domain Concept Distinctions

### 4.1 `User` vs. `Customer` (`CustomerProfile`)
- **`User`**: Represents the authentication and security identity. Contains credential hashes, login rate-limiting flags, verification status, and system RBAC bindings. Users include administrative staff, catalogue managers, inventory clerks, and customers.
- **`CustomerProfile`**: Represents the commercial persona of a shopper. Contains first and last name, customer loyalty points, wellness preference tags, shipping address books, and shopping carts. Staff users do not possess a `CustomerProfile` unless they purchase equipment as retail consumers.

### 4.2 `Product` vs. `ProductVariant`
- **`Product`**: Represents the abstract marketing concept of an item (e.g., "HyperVolt Pro Percussion Massager"). Stores descriptions, warranty duration, brand, category, video embeds, and general marketing specifications.
- **`ProductVariant`**: Represents the physical Stock Keeping Unit (SKU) that can be inventoried, boxed, and shipped (e.g., SKU `HV-PRO-BLK-30S`: Black, 30 Speed, with EU charging plug). Variants hold unique prices, weights, dimensions, and direct inventory stock links.

### 4.3 `Order` vs. `OrderItem`
- **`Order`**: Represents the overarching commercial agreement, payment contract, and delivery summary. Holds order-level totals (subtotal, shipping fee, voucher discount, grand total), shipping address reference, and lifecycle status.
- **`OrderItem`**: Represents an individual line entry within an order. Tracks specific variant SKUs, quantities, and historical unit price snapshots.

### 4.4 `Payment` vs. `PaymentTransaction`
- **`Payment`**: Represents the aggregate payment intent for an order (e.g., Pay ₦85,000 via Paystack for Order #HWG-1029). Tracks overarching payment status (`INITIALIZED`, `SUCCESSFUL`, `FAILED`).
- **`PaymentTransaction`**: Represents individual gateway API interactions and webhook events (e.g., initialization attempt 1, 3DS authentication challenge, card decline, webhook `charge.success` callback). If a customer's first card fails and they retry with a bank transfer, two `PaymentTransaction` records exist under the single `Payment` entity.

### 4.5 `Shipment` vs. `ShipmentTrackingEvent`
- **`Shipment`**: Represents the physical consignment dispatched with a courier partner (GIG Logistics, Kwik, DHL NG). Stores waybill numbers, pickup dates, estimated delivery dates, and dispatch status.
- **`ShipmentTrackingEvent`**: Represents individual chronological milestone telemetry received from courier APIs or scanned by dispatchers (e.g., "Manifest Created at Ikeja Hub", "Departed Sort Center", "Arrived Abuja Transit Facility", "Out for Delivery").

### 4.6 `ReturnRequest` vs. `Refund`
- **`ReturnRequest`**: The reverse-logistics process initiated by a customer within 7 days of delivery. Captures return reasons, photo/video defect evidence, RMA status, and warehouse technical inspection outcomes.
- **`Refund`**: The financial reversal process. Only triggered after a `ReturnRequest` receives `INSPECTION_PASSED` approval or an order is cancelled prior to shipment. Interacts directly with Paystack/Flutterwave refund APIs to return funds to the customer.

### 4.7 `Category` vs. `Product`
- **`Category`**: The taxonomy container organized hierarchically via `parent_id` (e.g., Fitness Equipment -> Cardio -> Exercise Bikes). Enables faceted navigation, breadcrumb rendering, and SEO catalog routing.
- **`Product`**: The actual physical merchandise listed within a category.

---

## 5. State Transitions & Lifecycle Mutation Mechanics

```mermaid
flowchart TD
    A[Order Initiated: PENDING_PAYMENT] -->|Acquire Redis Lock| B[Stock Reserved in inventories: qty_reserved += N]
    B -->|Customer Abandons / 15m TTL Expires| C[Reservation Released: qty_reserved -= N]
    C --> D[Order Status: CANCELLED_EXPIRED]
    
    B -->|Paystack Webhook: charge.success| E[Order Status: PAID]
    E --> F[Permanent Stock Deduction: qty_on_hand -= N, qty_reserved -= N]
    F --> G[Insert inventory_transactions: DEDUCTION_FULFILLMENT]
    G --> H[Fulfillment: Pick, Pack & Dispatch]
    
    H -->|Customer Return within 7 Days| I[ReturnRequest: UNDER_REVIEW]
    I -->|QA Inspection Passed| J[Refund Processed via Paystack API]
    J --> K[Return Restock: qty_on_hand += N or Quarantine]
```

### 5.1 Stock Reservation Mechanics
1. When a customer proceeds to checkout, the API initiates a distributed lock in Redis for each variant SKU.
2. The database updates `inventories.quantity_reserved = quantity_reserved + requested_qty` within an atomic transaction.
3. A Redis key `reservation:{order_id}:{sku}` is set with a 15-minute Time-To-Live (TTL).
4. **Scenario A (Payment Success)**:
   - Webhook `charge.success` arrives with valid HMAC-SHA512 signature.
   - Idempotency key verified.
   - Atomic database update executes:
     `quantity_on_hand = quantity_on_hand - requested_qty`
     `quantity_reserved = quantity_reserved - requested_qty`
   - Audit record inserted into `inventory_transactions` with type `DEDUCTION_FULFILLMENT`.
   - Redis reservation key is deleted.
5. **Scenario B (Abandonment / Expiration)**:
   - If payment is not completed within 15 minutes, a background Celery worker listening to Redis key expiry triggers:
     `quantity_reserved = quantity_reserved - requested_qty`
   - Order marked `CANCELLED_EXPIRED`.
   - Items become immediately available for other shoppers, preventing phantom stockouts.

### 5.2 Payment Verification & Webhook Idempotency
- Incoming Paystack/Flutterwave webhooks are checked against the shared secret key using HMAC-SHA512.
- The webhook payload reference is saved in Redis using `SETNX idempotency:{reference} 1` with a 24-hour expiration.
- If the key already exists, HTTP 200 is immediately returned, preventing duplicate order updates or double stock deductions.

### 5.3 Cancellation & Refund Reversals
- If an order is cancelled prior to shipment, `orders.order_status` transitions to `CANCELLED_REFUNDED`.
- Stock is immediately released back to `quantity_on_hand`.
- An automated API call is dispatched to `POST /refund` on the Paystack gateway.
- Upon gateway confirmation, a `refunds` row is written with `COMPLETED`, linking the original `payment_id` and generating an audit entry.
