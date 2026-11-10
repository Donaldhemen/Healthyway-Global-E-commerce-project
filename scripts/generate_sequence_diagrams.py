import os
import subprocess

DIAGRAMS_DIR = "diagrams/src"
SVG_DIR = "diagrams/svg"
PNG_DIR = "diagrams/png"
os.makedirs(DIAGRAMS_DIR, exist_ok=True)
os.makedirs(SVG_DIR, exist_ok=True)
os.makedirs(PNG_DIR, exist_ok=True)

seq_diagrams = {}

# SEQ 01: Registration
seq_diagrams["seq_01_registration.puml"] = """@startuml seq_01_registration
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Guest Customer" as User
participant "Frontend Web App" as Web
participant "Auth Service / API" as API
participant "Notification Gateway\\n(Termii SMS/SendGrid)" as Notif
database "PostgreSQL DB" as DB
database "Redis Cache" as Redis

User -> Web: Enters registration details (Email, Phone, Password, Name)
Web -> API: POST /api/v1/auth/register
API -> DB: Check email/phone uniqueness
alt Email or Phone already exists
    DB --> API: Record found
    API --> Web: 409 Conflict ("Email or phone already registered")
    Web --> User: Display error message
else Unique user
    API -> API: Hash password (Argon2id/Bcrypt)
    API -> DB: INSERT INTO users (is_verified = FALSE), customer_profiles
    API -> Redis: Store generated 6-digit OTP (TTL: 10 mins)
    API -> Notif: Send OTP SMS to Nigerian phone (+234) & Email
    Notif --> User: Deliver OTP code via SMS / Email
    API --> Web: 201 Created ("Verification OTP sent")
    Web --> User: Display OTP verification screen
end

User -> Web: Enters 6-digit OTP code
Web -> API: POST /api/v1/auth/verify-otp (code, user_id)
API -> Redis: Validate OTP code
alt Valid OTP
    Redis --> API: Match verified
    API -> DB: UPDATE users SET is_verified = TRUE, is_active = TRUE
    API -> API: Generate JWT Access Token (15m) & Refresh Token (7d)
    API --> Web: 200 OK (Tokens, Customer Profile)
    Web --> User: Redirect to Onboarding / Welcome Dashboard
else Invalid or Expired OTP
    API --> Web: 400 Bad Request ("Invalid or expired OTP")
    Web --> User: Display OTP error with Resend option
end
@enduml
"""

# SEQ 02: Login
seq_diagrams["seq_02_login.puml"] = """@startuml seq_02_login
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Customer / Staff" as User
participant "Frontend Web App" as Web
participant "Auth Service / API" as API
database "PostgreSQL DB" as DB
database "Redis Cache" as Redis

User -> Web: Enters email/phone & password
Web -> API: POST /api/v1/auth/login (identifier, password)
API -> Redis: Check rate-limit (Max 5 attempts / 5 mins)
alt Rate limit exceeded
    API --> Web: 429 Too Many Requests ("Account temporarily locked")
    Web --> User: Display lock notification & retry countdown
else Within limits
    API -> DB: SELECT * FROM users WHERE email = :id OR phone = :id
    alt User not found or inactive
        API --> Web: 401 Unauthorized ("Invalid credentials")
        Web --> User: Display error message
    else User exists
        API -> API: Verify Argon2id password hash
        alt Password mismatch
            API -> Redis: Increment failed attempt counter
            API --> Web: 401 Unauthorized ("Invalid credentials")
            Web --> User: Display error message
        else Password valid
            API -> DB: SELECT roles & permissions for user
            API -> API: Issue JWT Access Token & Refresh Token
            API -> Redis: Store active session & refresh token jti
            API -> DB: INSERT INTO audit_logs (User login event)
            API --> Web: 200 OK (JWT Access Token, Refresh Token, User Roles)
            Web --> User: Authenticated, render personalized navigation
        end
    end
end
@enduml
"""

# SEQ 03: Browsing and Search
seq_diagrams["seq_03_browsing_search.puml"] = """@startuml seq_03_browsing_search
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Customer" as User
participant "Frontend Web App" as Web
participant "Catalog API" as API
database "PostgreSQL (Full-Text Search)" as DB
database "Redis Cache" as Redis

User -> Web: Enters search query ("deep tissue massage gun")
Web -> API: GET /api/v1/products/search?q=deep+tissue&category=massagers&sort=price_asc
API -> Redis: GET cache_key: search:deep_tissue:massagers
alt Cache hit
    Redis --> API: Return cached JSON search results
    API --> Web: 200 OK (Cached Product Cards, Facets)
else Cache miss
    API -> DB: Query products, variants, images with tsvector full-text search & filters
    DB --> API: Return matching product records & aggregates
    API -> Redis: SETEX cache_key (TTL: 15 mins, JSON data)
    API --> Web: 200 OK (Product List, Facets, Total Count, Pagination)
end
Web --> User: Renders product grid with Nigerian Naira (₦) pricing & badges

User -> Web: Clicks "Compare Specifications" on 2 massage guns
Web -> API: GET /api/v1/products/compare?ids=uuid1,uuid2
API -> DB: Fetch specifications, warranties, motor power, stall force, battery life
DB --> API: Return structured specification matrix
API --> Web: 200 OK (Comparison Matrix)
Web --> User: Displays side-by-side spec comparison table
@enduml
"""

# SEQ 04: Add to Cart
seq_diagrams["seq_04_add_to_cart.puml"] = """@startuml seq_04_add_to_cart
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Customer" as User
participant "Frontend Web App" as Web
participant "Cart API" as API
database "PostgreSQL DB" as DB
database "Redis Cache" as Redis

User -> Web: Selects Product Variant (e.g. Carbon Black, 30-Speed) & clicks "Add to Cart"
Web -> API: POST /api/v1/cart/items (variant_id, quantity: 1, session_token)
API -> DB: SELECT quantity_on_hand, quantity_reserved FROM inventories WHERE variant_id = :id
DB --> API: Current stock metrics
API -> API: Calculate available = (quantity_on_hand - quantity_reserved)
alt Available quantity < requested quantity
    API --> Web: 400 Bad Request ("Only X units currently available in stock")
    Web --> User: Display out-of-stock / low-stock alert banner
else Stock available
    API -> DB: UPSERT cart_items (cart_id, variant_id, quantity, unit_price_snapshot)
    DB --> API: Item updated/inserted
    API -> DB: Calculate total items and subtotal (₦)
    DB --> API: Cart summary
    API --> Web: 200 OK (Updated Cart Object, Subtotal, Line Items)
    Web --> User: Display mini-cart slider & cart count badge update
end
@enduml
"""

# SEQ 05: Checkout
seq_diagrams["seq_05_checkout.puml"] = """@startuml seq_05_checkout
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Customer" as User
participant "Frontend Web App" as Web
participant "Checkout API" as API
database "PostgreSQL DB" as DB
participant "Logistics / Shipping Engine" as ShipEngine

User -> Web: Clicks "Proceed to Checkout"
Web -> API: GET /api/v1/checkout/summary (cart_id)
API -> DB: Validate cart items & refresh unit prices
DB --> API: Cart verified
API --> Web: 200 OK (Order Summary, Saved Addresses)

User -> Web: Selects delivery address (State: Lagos, LGA: Ikeja)
Web -> API: POST /api/v1/checkout/calculate-shipping (address_id, cart_id)
API -> ShipEngine: Calculate volumetric weight & delivery zone rate
ShipEngine --> API: Shipping fee = ₦3,500 (Standard Express 2-3 Days)
API --> Web: 200 OK (Delivery Fee, Updated Total, Available Shipping Options)

User -> Web: Applies promo code "HEALTHY10"
Web -> API: POST /api/v1/checkout/apply-promo (code: "HEALTHY10", cart_id)
API -> DB: Validate promo validity, start/end dates, min order value & usage limits
DB --> API: Valid 10% discount on fitness gear
API --> Web: 200 OK (Discount: ₦7,500, New Grand Total: ₦71,000)
Web --> User: Renders finalized breakdown: Subtotal + Shipping - Discount = Grand Total
@enduml
"""

# SEQ 06: Payment Init & Verify
seq_diagrams["seq_06_payment_init_verify.puml"] = """@startuml seq_06_payment_init_verify
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Customer" as User
participant "Frontend Web App" as Web
participant "Payment API" as API
database "PostgreSQL DB" as DB
database "Redis Cache" as Redis
participant "Paystack / Flutterwave Gateway" as Gateway

User -> Web: Selects payment method (Card / Bank Transfer / USSD) & clicks "Pay ₦71,000"
Web -> API: POST /api/v1/payments/initialize (order_id, gateway: "PAYSTACK")
API -> DB: SELECT order details & verify ORDER_STATUS == 'PENDING_PAYMENT'
API -> Gateway: POST /transaction/initialize (amount: 7100000 kobo, email, ref, callback_url)
Gateway --> API: 200 OK (authorization_url, reference: "HWG-TXN-98432")
API -> DB: INSERT INTO payments (status='INITIALIZED', amount=71000, reference="HWG-TXN-98432")
API --> Web: 200 OK (authorization_url)
Web -> User: Redirect to Paystack secure checkout modal / page

User -> Gateway: Completes payment (Card OTP / Bank Transfer / USSD)
Gateway --> Web: Redirects to /checkout/payment-success?reference=HWG-TXN-98432

par Asynchronous Webhook Verification
    Gateway -> API: POST /api/v1/payments/webhook (Event: charge.success, Signature: HMAC_SHA512)
    API -> API: Verify HMAC signature using Paystack Secret Key
    API -> Redis: SETNX idempotency:HWG-TXN-98432 (prevent duplicate processing)
    alt First processing of webhook
        API -> DB: UPDATE payments SET status='SUCCESSFUL', verified_at=NOW()
        API -> DB: UPDATE orders SET order_status='PAID'
        API -> DB: Commit reserved inventory (quantity_on_hand -= qty, quantity_reserved -= qty)
        API -> DB: INSERT INTO inventory_transactions (type='ORDER_FULFILLMENT')
        API --> Gateway: 200 OK (Webhook Acknowledged)
    else Duplicate webhook received
        API --> Gateway: 200 OK (Already Processed)
    end
end

Web -> API: GET /api/v1/payments/verify/HWG-TXN-98432
API -> DB: Check payment status
DB --> API: Status == 'SUCCESSFUL'
API --> Web: 200 OK (Payment Verified, Order Confirmed)
Web --> User: Display Order Confirmation Page with tracking number
@enduml
"""

# SEQ 07: Order Confirmation
seq_diagrams["seq_07_order_confirmation.puml"] = """@startuml seq_07_order_confirmation
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

participant "Payment Verification Worker" as Worker
database "PostgreSQL DB" as DB
participant "Order Service" as OrderSvc
participant "Notification Service" as NotifSvc
participant "Termii SMS / WhatsApp API" as SMSGateway
participant "SendGrid Email API" as EmailGateway
actor "Customer" as Customer

Worker -> OrderSvc: process_successful_order(order_id)
OrderSvc -> DB: Fetch Order, Customer Profile, Items & Shipping Address
DB --> OrderSvc: Order details (Order #HWG-82910, Grand Total: ₦71,000)

OrderSvc -> DB: Empty customer active cart_items
OrderSvc -> DB: INSERT INTO order_status_history (status='PAID', note='Payment received via Paystack')

OrderSvc -> NotifSvc: queue_order_confirmation(order_id)

par Parallel Notification Dispatch
    NotifSvc -> EmailGateway: Send HTML Invoice & Order Confirmation PDF
    EmailGateway --> Customer: Delivers detailed order invoice to email
    
    NotifSvc -> SMSGateway: Send SMS notification to +234 phone
    SMSGateway --> Customer: "Healthy Way Global: Order #HWG-82910 confirmed! We are preparing your shipment."
    
    NotifSvc -> SMSGateway: Send WhatsApp confirmation with direct customer support link
    SMSGateway --> Customer: WhatsApp message with order details & delivery estimate
end

NotifSvc -> DB: INSERT INTO notifications (channel, status='SENT', timestamp=NOW())
@enduml
"""

# SEQ 08: Inventory Reservation
seq_diagrams["seq_08_inventory_reservation.puml"] = """@startuml seq_08_inventory_reservation
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Customer" as User
participant "Checkout API" as API
database "Redis Distributed Lock / TTL" as Redis
database "PostgreSQL DB" as DB
participant "Background Worker (Celery)" as Worker

User -> API: Initiates payment for Order #HWG-82910
API -> Redis: Acquire Lock: variant:PROD-MG-01
Redis --> API: Lock Acquired
API -> DB: SELECT quantity_on_hand, quantity_reserved FROM inventories WHERE variant_id = :id FOR UPDATE
DB --> API: on_hand=15, reserved=3 (available=12)

alt Available < Requested (e.g. requesting 2)
    API -> Redis: Release Lock
    API --> User: 409 Conflict ("Insufficient stock. Item was just reserved by another customer.")
else Available >= Requested
    API -> DB: UPDATE inventories SET quantity_reserved = quantity_reserved + 2
    API -> DB: INSERT INTO inventory_transactions (type='RESERVATION', qty=+2, ref='HWG-82910')
    API -> Redis: SETEX reservation:HWG-82910:PROD-MG-01 (TTL: 900 seconds / 15 mins)
    API -> Redis: Release Lock
    API --> User: Reservation Confirmed, Proceed to Payment Gateway
end

note over Redis, Worker: Scenario A: Customer abandons checkout (TTL Expires)
Redis -> Worker: KeyExpired event (reservation:HWG-82910:PROD-MG-01)
Worker -> DB: UPDATE inventories SET quantity_reserved = quantity_reserved - 2
Worker -> DB: INSERT INTO inventory_transactions (type='RESERVATION_EXPIRED', qty=-2, ref='HWG-82910')
Worker -> DB: UPDATE orders SET order_status='CANCELLED_EXPIRED'

note over API, DB: Scenario B: Payment Succeeds within 15 mins
API -> Redis: DEL reservation:HWG-82910:PROD-MG-01
API -> DB: UPDATE inventories SET quantity_on_hand = quantity_on_hand - 2, quantity_reserved = quantity_reserved - 2
API -> DB: INSERT INTO inventory_transactions (type='DEDUCTION_FULFILLMENT', qty=-2, ref='HWG-82910')
@enduml
"""

# SEQ 09: Order Fulfilment and Tracking
seq_diagrams["seq_09_order_fulfilment_tracking.puml"] = """@startuml seq_09_order_fulfilment_tracking
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Fulfilment Manager" as Staff
participant "Admin Portal" as Admin
participant "Order Fulfilment API" as API
database "PostgreSQL DB" as DB
participant "Courier Partner API\\n(GIG Logistics / Kwik)" as CourierAPI
participant "Notification Service" as Notif
actor "Customer" as Customer

Staff -> Admin: Reviews "Orders Ready for Packing"
Staff -> Admin: Clicks "Generate Picklist & Packing Slip"
Admin -> API: POST /api/v1/fulfilment/orders/HWG-82910/pack
API -> DB: UPDATE orders SET order_status='PROCESSING'
Staff -> Admin: Enters package dimensions, weight (8.5kg) & clicks "Book Courier Pickup"

Admin -> API: POST /api/v1/fulfilment/orders/HWG-82910/dispatch (courier_id='GIGL')
API -> CourierAPI: POST /shipments/create (origin='HWG Warehouse Ikeja', dest='Customer Address', weight=8.5)
CourierAPI --> API: 201 Created (waybill_number='GIGL-WAY-849201', label_url, tracking_url)

API -> DB: INSERT INTO shipments (order_id, courier_id, waybill_number, status='READY_FOR_PICKUP')
API -> DB: INSERT INTO shipment_tracking_events (status_code='MANIFEST_CREATED', location='Ikeja Hub')
API -> DB: UPDATE orders SET order_status='DISPATCHED'

API -> Notif: Trigger "Order Dispatched" Alert with Tracking Link
Notif -> Customer: SMS & WhatsApp: "Your package is on its way via GIG Logistics! Track here: [URL]"

note over CourierAPI, API: Automated Courier Tracking Polling / Webhook
CourierAPI -> API: POST /api/v1/courier/webhook (status='OUT_FOR_DELIVERY', location='Lagos Island')
API -> DB: INSERT INTO shipment_tracking_events (status_code='OUT_FOR_DELIVERY', location='Lagos Island')
API -> Notif: Trigger "Out for Delivery" SMS/WhatsApp notification

CourierAPI -> API: POST /api/v1/courier/webhook (status='DELIVERED', signature='B. Adeleke')
API -> DB: UPDATE shipments SET status='DELIVERED'
API -> DB: UPDATE orders SET order_status='DELIVERED'
API -> Notif: Trigger "Delivery Confirmed & Review Request" email
@enduml
"""

# SEQ 10: Return and Refund
seq_diagrams["seq_10_return_refund.puml"] = """@startuml seq_10_return_refund
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
autonumber

actor "Customer" as Customer
participant "Frontend Web App" as Web
participant "Returns API" as API
database "PostgreSQL DB" as DB
participant "Cloud Storage (S3)" as S3
actor "Customer Support / Admin" as Staff
participant "Paystack Refund API" as PSP

Customer -> Web: Navigates to Order History -> Selects "Request Return"
Web -> API: GET /api/v1/returns/eligibility/HWG-82910
API -> DB: Check delivery date (Must be <= 7 days from delivery) & item returnable
DB --> API: Eligible for return
API --> Web: 200 OK (Eligible Items, Valid Reason Codes)

Customer -> Web: Selects reason ("Defective massager motor"), notes & uploads unboxing video/photos
Web -> S3: Upload photographic proof
S3 --> Web: Return asset URLs
Web -> API: POST /api/v1/returns (order_id, item_id, reason, proof_urls)
API -> DB: INSERT INTO return_requests (status='UNDER_REVIEW'), return_items
API --> Web: 201 Created (Return Request Reference #RMA-1049)
Web --> Customer: "Return request submitted. Our support team will review within 24 hours."

Staff -> API: Reviews RMA-1049 & approves pickup inspection
API -> DB: UPDATE return_requests SET status='APPROVED_FOR_INSPECTION'
API --> Customer: Sends reverse-logistics return label & pickup instructions

note over Staff, DB: Warehouse receives item & verifies condition
Staff -> API: POST /api/v1/returns/RMA-1049/inspect (result='PASSED_DEFECT_CONFIRMED')
API -> DB: UPDATE return_requests SET status='INSPECTION_PASSED'

Staff -> API: POST /api/v1/returns/RMA-1049/issue-refund
API -> PSP: POST /refund (transaction_reference='HWG-TXN-98432', amount=71000)
PSP --> API: 200 OK (refund_id='REF_948201', status='processed')
API -> DB: INSERT INTO refunds (amount=71000, status='COMPLETED', gateway_refund_id='REF_948201')
API -> DB: UPDATE orders SET order_status='REFUNDED'
API -> Customer: Email & SMS notification: "Refund of ₦71,000 processed to your original account."
@enduml
"""

for fname, content in seq_diagrams.items():
    with open(os.path.join(DIAGRAMS_DIR, fname), "w", encoding="utf-8") as f:
        f.write(content)
print(f"Generated {len(seq_diagrams)} sequence diagrams")
