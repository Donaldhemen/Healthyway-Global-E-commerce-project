import os

DIAGRAMS_DIR = "diagrams/src"
os.makedirs(DIAGRAMS_DIR, exist_ok=True)

other_diagrams = {}

# ACT 01: Customer Shopping Journey
other_diagrams["act_01_customer_shopping_journey.puml"] = """@startuml act_01_customer_shopping_journey
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Activity Diagram 1: Customer Shopping Journey

start
:Customer visits Healthy Way Global Web App;
:Browse Categories (Massage, Fitness, Accessories) or Search;

if (Knows specific product?) then (yes)
    :Enter search query (e.g., "Percussion Massage Gun");
    :Apply filters (Price NGN, Motor Wattage, Stall Force);
else (no)
    :Explore curated bundles & Wellness Quiz;
    :Browse category grid & top-selling recovery gear;
endif

:View Product Detail Page (PDP);
:Inspect High-Res Gallery, Motor Specs, Dimensions & Warranty;

if (Compare specifications?) then (yes)
    :Add up to 3 products to Comparison Matrix;
    :Review side-by-side technical table;
endif

:Select Product Variant (Colour, Speed Levels, Battery Pack);

if (Item in stock?) then (yes)
    :Click "Add to Cart";
    :Review Cart Drawer / Page;
    if (Proceed to Checkout?) then (yes)
        :Navigate to Multi-Step Checkout;
        stop
    else (no)
        :Continue Shopping;
        detach
    endif
else (no)
    :Click "Notify Me When In Stock" (SMS/Email alert);
    stop
endif
@enduml
"""

# ACT 02: Checkout and Payment
other_diagrams["act_02_checkout_payment.puml"] = """@startuml act_02_checkout_payment
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Activity Diagram 2: Checkout and Payment Workflow

start
:Customer begins Checkout;
if (User authenticated?) then (yes)
    :Load saved Nigerian delivery addresses;
else (no)
    :Prompt Guest Email or Fast Phone OTP Login;
    :Provide recipient name and delivery phone number;
endif

:Select Delivery State and Local Government Area (LGA);
:System computes delivery fee based on volumetric weight and zone;

if (Has Promo Code?) then (yes)
    :Enter Coupon Code;
    :Validate expiration, minimum spend & single-use rules;
    :Apply discount deduction to grand total;
endif

:Customer clicks "Proceed to Payment";
:System locks stock in Redis (15-minute reservation timer);

:Select Payment Gateway Channel (Card, Bank Transfer, USSD);
:Initialize Paystack / Flutterwave transaction;

:Customer completes payment challenge (3D Secure OTP / Transfer);

if (Payment Success verified via Webhook?) then (yes)
    :Mark Order as 'PAID';
    :Permanently deduct inventory balance;
    :Record Inventory Transaction audit trail;
    :Generate VAT Invoice & Packing Waybill;
    :Send Instant SMS, WhatsApp & Email confirmations;
    :Display Order Success Screen;
    stop
else (Payment Failed or Cancelled)
    :Record payment failure code;
    :Release reserved inventory back to pool;
    :Display failure explanation & offer alternative payment method;
    stop
endif
@enduml
"""

# ACT 03: Order Fulfilment
other_diagrams["act_03_order_fulfilment.puml"] = """@startuml act_03_order_fulfilment
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Activity Diagram 3: Warehouse Order Fulfilment Workflow

start
:Order status changes to 'PAID';
:Warehouse Dashboard alerts Fulfilment Team;
:Generate digital Picklist and Packing Slip;
:Warehouse Staff retrieves items from storage racks;
:Barcode scan item SKU to verify accurate pick;

if (Item matches order and passes quality check?) then (yes)
    :Pack item securely with shock-absorbing wellness packaging;
    :Weigh and measure parcel dimensions;
    :API call to Courier Partner (GIG Logistics / Kwik);
    :Print automated shipping waybill with tracking barcode;
    :Attach waybill to parcel;
    :Update Order status to 'READY_FOR_PICKUP';
    
    :Courier driver arrives at warehouse hub;
    :Courier scans package and signs digital manifest;
    :Update Order status to 'DISPATCHED' / 'IN_TRANSIT';
    :Send automated dispatch alert with tracking link to customer;
    
    :Courier completes delivery at customer Nigerian address;
    :Courier records recipient signature / OTP;
    :Courier API emits 'DELIVERED' webhook;
    :Update Order status to 'DELIVERED';
    :Trigger warranty activation and review invite;
    stop
else (no)
    :Flag damaged or missing stock incident;
    :Escalate to Inventory Manager for immediate stock reallocation;
    detach
endif
@enduml
"""

# ACT 04: Product Inventory Management
other_diagrams["act_04_inventory_management.puml"] = """@startuml act_04_inventory_management
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Activity Diagram 4: Product Inventory Management

start
:Shipment of massage/fitness equipment arrives at warehouse;
:Inventory Manager inspects shipment against supplier invoice;
:Log in to HWG Admin Portal;
:Open "Inventory Replenishment" Module;
:Select Product Variant SKU;
:Enter received quantity, batch number and unit cost;
:System performs atomic database update (quantity_on_hand += received_qty);
:System inserts audit record into inventory_transactions table;

if (Stock was previously zero?) then (yes)
    :Trigger back-in-stock alerts to queued customer wishlist emails;
endif

while (Daily Sales & Reservations occur)
    :Available stock decrements upon checkout reservations;
    if (quantity_on_hand <= reorder_threshold?) then (yes)
        :Trigger automated Low-Stock Alert to Procurement Officer;
        :Flag SKU in Admin Dashboard;
    endif
endwhile

:Monthly physical cycle count conducted;
if (Physical count matches system balance?) then (yes)
    :Sign off inventory reconciliation report;
else (discrepancy detected)
    :Log shrinkage / damage reason code;
    :Execute manager-approved inventory adjustment;
    :Write immutable audit log with staff identity and timestamp;
endif
stop
@enduml
"""

# ACT 05: Return and Refund Processing
other_diagrams["act_05_return_refund.puml"] = """@startuml act_05_return_refund
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Activity Diagram 5: Return and Refund Processing Workflow

start
:Customer requests Return via Account Dashboard;
:Validate delivery window (<= 7 calendar days since delivery);

if (Within 7-day policy & eligible category?) then (yes)
    :Customer selects return reason and attaches photos/unboxing video;
    :Create ReturnRequest record with status 'UNDER_REVIEW';
    :Support Team reviews submitted evidence within 24 hours;
    
    if (Claim justified?) then (yes)
        :Approve return for pickup inspection;
        :Generate reverse logistics courier waybill;
        :Courier collects parcel from customer address;
        :Warehouse receives returned equipment;
        :Technical team conducts physical and functional test;
        
        if (Product in acceptable return condition?) then (yes)
            :Mark ReturnRequest as 'INSPECTION_PASSED';
            :Initiate automated refund via Paystack/Flutterwave API;
            if (Refund successful?) then (yes)
                :Insert completed Refund record;
                :Update Order status to 'REFUNDED';
                :Return item to refurbished/open-box stock or quarantine;
                :Notify customer of completed bank transfer / card reversal;
                stop
            else (gateway refund error)
                :Escalate to Finance Admin for manual bank transfer;
                stop
            endif
        else (Damaged by customer / missing parts)
            :Mark ReturnRequest as 'INSPECTION_FAILED';
            :Document rejection report with photos;
            :Return parcel back to customer;
            stop
        endif
    else (no)
        :Reject return request with detailed explanation;
        :Send rejection email/SMS to customer;
        stop
    endif
else (no)
    :Decline request immediately due to expiration of 7-day return window;
    :Direct customer to Manufacturer Warranty Support channel;
    stop
endif
@enduml
"""

# STATE 01: Order Lifecycle
other_diagrams["state_01_order_lifecycle.puml"] = """@startuml state_01_order_lifecycle
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title State Machine Diagram 1: Order Lifecycle

[*] --> PENDING_PAYMENT : Customer clicks "Place Order"

PENDING_PAYMENT --> PAID : Payment verified via Gateway Webhook
PENDING_PAYMENT --> CANCELLED_EXPIRED : 15-minute reservation timer elapsed
PENDING_PAYMENT --> CANCELLED_USER : Customer cancels checkout

PAID --> PROCESSING : Warehouse staff generates picklist
PAID --> CANCELLED_REFUNDED : Customer cancels before dispatch (Full Refund)

PROCESSING --> READY_FOR_PICKUP : Package packed and waybill attached
PROCESSING --> ON_HOLD : Out-of-stock or quality defect flagged

ON_HOLD --> PROCESSING : Defect resolved / replacement picked
ON_HOLD --> CANCELLED_REFUNDED : Item unavailable

READY_FOR_PICKUP --> DISPATCHED : Courier driver scans and collects parcel

DISPATCHED --> IN_TRANSIT : Courier moves parcel through transport hubs

IN_TRANSIT --> OUT_FOR_DELIVERY : Last-mile courier dispatched to customer address

OUT_FOR_DELIVERY --> DELIVERED : Recipient signs & accepts package
OUT_FOR_DELIVERY --> DELIVERY_FAILED : Customer unreachable / address not found

DELIVERY_FAILED --> OUT_FOR_DELIVERY : Second delivery attempt scheduled
DELIVERY_FAILED --> RETURNED_TO_SENDER : 3 failed attempts, parcel returned to hub

DELIVERED --> RETURN_REQUESTED : Customer submits return within 7 days
DELIVERED --> CLOSED : Return window expires (Order Completed)

RETURN_REQUESTED --> REFUNDED : Return accepted, inspected & refund issued
RETURN_REQUESTED --> CLOSED : Return rejected or cancelled

CANCELLED_EXPIRED --> [*]
CANCELLED_USER --> [*]
CANCELLED_REFUNDED --> [*]
RETURNED_TO_SENDER --> [*]
REFUNDED --> [*]
CLOSED --> [*]
@enduml
"""

# STATE 02: Payment Lifecycle
other_diagrams["state_02_payment_lifecycle.puml"] = """@startuml state_02_payment_lifecycle
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title State Machine Diagram 2: Payment Lifecycle

[*] --> INITIALIZED : API generates transaction reference & Paystack URL

INITIALIZED --> PENDING : Customer redirects to payment gateway modal

PENDING --> SUCCESSFUL : charge.success webhook validated with HMAC signature
PENDING --> FAILED : Card declined / Insufficient funds / Bank timeout
PENDING --> ABANDONED : Session expires without customer action

FAILED --> RETRYING : Customer selects alternate card / Bank Transfer / USSD
RETRYING --> PENDING : New gateway challenge initiated
RETRYING --> FAILED : Repeated failure

SUCCESSFUL --> REFUND_REQUESTED : Approved product return or order cancellation
REFUND_REQUESTED --> REFUND_PROCESSING : Paystack Refund API called
REFUND_PROCESSING --> REFUNDED : Webhook confirms refund credited to customer
REFUND_PROCESSING --> REFUND_FAILED : Gateway rejects refund (Requires manual transfer)

ABANDONED --> [*]
FAILED --> [*]
REFUNDED --> [*]
REFUND_FAILED --> [*]
@enduml
"""

# STATE 03: Shipment Lifecycle
other_diagrams["state_03_shipment_lifecycle.puml"] = """@startuml state_03_shipment_lifecycle
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title State Machine Diagram 3: Shipment Lifecycle

[*] --> UNFULFILLED : Order marked as 'PAID'

UNFULFILLED --> READY_FOR_PICKUP : Packing completed & Waybill generated

READY_FOR_PICKUP --> PICKED_UP : Courier driver collects parcel from warehouse

PICKED_UP --> IN_TRANSIT : Parcel arrives at courier regional sorting facility

IN_TRANSIT --> ARRIVED_AT_DESTINATION_HUB : Transferred to customer's State hub (e.g. Abuja Hub)

ARRIVED_AT_DESTINATION_HUB --> OUT_FOR_DELIVERY : Assigned to local delivery courier van/bike

OUT_FOR_DELIVERY --> DELIVERED : Recipient accepts parcel & signs waybill

OUT_FOR_DELIVERY --> ATTEMPT_FAILED : Customer unavailable / Phone switched off

ATTEMPT_FAILED --> OUT_FOR_DELIVERY : Next-day re-delivery scheduled
ATTEMPT_FAILED --> RETURNED_TO_SENDER : Max 3 attempts exceeded, parcel returned

DELIVERED --> [*]
RETURNED_TO_SENDER --> [*]
@enduml
"""

# STATE 04: Return Lifecycle
other_diagrams["state_04_return_lifecycle.puml"] = """@startuml state_04_return_lifecycle
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title State Machine Diagram 4: Return Lifecycle

[*] --> REQUESTED : Customer submits return form with photos/video

REQUESTED --> UNDER_REVIEW : Support agent reviews ticket within 24 hours

UNDER_REVIEW --> APPROVED_FOR_RETURN : Return approved, courier collection scheduled
UNDER_REVIEW --> REJECTED : Does not meet 7-day policy or customer-induced damage

APPROVED_FOR_RETURN --> IN_TRANSIT_TO_WAREHOUSE : Reverse courier collects parcel from customer

IN_TRANSIT_TO_WAREHOUSE --> RECEIVED_AT_WAREHOUSE : Package received by warehouse QA

RECEIVED_AT_WAREHOUSE --> UNDER_INSPECTION : Technician inspects motor, electronics and seals

UNDER_INSPECTION --> INSPECTION_PASSED : Defect confirmed / Product unused with seals intact
UNDER_INSPECTION --> INSPECTION_FAILED : Physical abuse or missing accessories discovered

INSPECTION_PASSED --> REFUND_TRIGGERED : System initiates payment refund
INSPECTION_FAILED --> PARCEL_RETURNED_TO_CUSTOMER : Product sent back to customer with inspection report

REFUND_TRIGGERED --> CLOSED : Refund completed
REJECTED --> CLOSED : Case closed
PARCEL_RETURNED_TO_CUSTOMER --> CLOSED : Case closed

CLOSED --> [*]
@enduml
"""

# STATE 05: Refund Lifecycle
other_diagrams["state_05_refund_lifecycle.puml"] = """@startuml state_05_refund_lifecycle
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title State Machine Diagram 5: Refund Lifecycle

[*] --> PENDING_APPROVAL : Return inspection passed or pre-dispatch order cancellation

PENDING_APPROVAL --> APPROVED : Finance Manager approves refund amount

PENDING_APPROVAL --> REJECTED : Discrepancy discovered during audit

APPROVED --> PROCESSING : Automated API call made to Paystack / Flutterwave Refund Endpoint

PROCESSING --> COMPLETED : Gateway webhook confirms fund reversal to customer bank/card

PROCESSING --> FAILED : Gateway reversal fails (e.g., closed customer account)

FAILED --> MANUAL_INTERVENTION : Finance team contacts customer for direct NIP bank transfer

MANUAL_INTERVENTION --> COMPLETED : Direct bank transfer completed & receipt uploaded

COMPLETED --> [*]
REJECTED --> [*]
@enduml
"""

# COMPONENT DIAGRAM
other_diagrams["component_diagram.puml"] = """@startuml component_diagram
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
skinparam componentStyle uml2

title Healthy Way Global - Logical Component Diagram

package "Frontend Presentation Layer (React SPA / Responsive Web)" {
    [Storefront Web UI] as Storefront
    [Customer Account Portal] as CustPortal
    [Admin Back-Office Portal] as AdminPortal
    [State Management (Redux/Zustand)] as StateStore
    [API Client (Axios / TanStack Query)] as APIClient
    Storefront --> StateStore
    CustPortal --> StateStore
    AdminPortal --> StateStore
    StateStore --> APIClient
}

cloud "API Gateway & Security Proxy (NGINX / Cloudflare)" as Gateway {
    [Rate Limiter & WAF]
    [SSL/TLS Termination]
    [Static Asset Cache]
}

APIClient --> Gateway : HTTPS / JSON REST API

package "Backend Core Application (Python FastAPI Modular Monolith)" {
    [Auth & RBAC Module] as AuthMod
    [Product Catalog & Search Module] as CatalogMod
    [Cart & Pricing Module] as CartMod
    [Checkout & Shipping Matrix Module] as CheckoutMod
    [Order Orchestration Module] as OrderMod
    [Payment Processing Module] as PayMod
    [Inventory & Reservation Module] as InvMod
    [Shipment & Tracking Module] as ShipMod
    [Returns & Warranty Module] as ReturnMod
    [Notification Service Module] as NotifMod
    [Audit & Logging Module] as AuditMod
    
    Gateway --> AuthMod
    Gateway --> CatalogMod
    Gateway --> CartMod
    Gateway --> CheckoutMod
    Gateway --> OrderMod
    Gateway --> PayMod
    Gateway --> InvMod
    Gateway --> ShipMod
    Gateway --> ReturnMod
    Gateway --> AuditMod

    OrderMod ..> CartMod : reads
    OrderMod ..> InvMod : reserves / commits
    OrderMod ..> PayMod : requests payment
    OrderMod ..> ShipMod : triggers fulfilment
    OrderMod ..> NotifMod : triggers customer alerts
    PayMod ..> NotifMod : sends payment receipts
    ReturnMod ..> PayMod : triggers refunds
    ReturnMod ..> InvMod : updates quarantine stock
    
    AuthMod ..> AuditMod : logs events
    InvMod ..> AuditMod : logs adjustments
}

package "Persistence & Caching Infrastructure" {
    database "PostgreSQL Primary Database\\n(Relational 3NF, Full-Text Search)" as Postgres
    database "Redis In-Memory Store\\n(Session, Locks, 15m Cart Timers, Cache)" as Redis
    [Cloudinary / AWS S3\\n(Product Media & Spec Sheets)] as MediaStorage
    queue "Celery Task Queue\\n(Asynchronous Workers)" as CeleryQueue
}

AuthMod --> Postgres
CatalogMod --> Postgres
CartMod --> Postgres
OrderMod --> Postgres
PayMod --> Postgres
InvMod --> Postgres
ShipMod --> Postgres
ReturnMod --> Postgres
AuditMod --> Postgres

CatalogMod --> Redis
InvMod --> Redis
CartMod --> Redis

CatalogMod --> MediaStorage
ReturnMod --> MediaStorage

OrderMod --> CeleryQueue
NotifMod --> CeleryQueue
ShipMod --> CeleryQueue

package "External Third-Party Ecosystem" {
    [Paystack / Flutterwave API] as ExtPay
    [GIG Logistics / Kwik Couriers] as ExtCourier
    [Termii SMS / WhatsApp Gateway] as ExtSMS
    [SendGrid Email API] as ExtEmail
}

PayMod --> ExtPay : Transaction init & verification
ShipMod --> ExtCourier : Waybill booking & tracking
NotifMod --> ExtSMS : SMS & WhatsApp dispatch
NotifMod --> ExtEmail : Transactional invoices
@enduml
"""

# DEPLOYMENT DIAGRAM
other_diagrams["deployment_diagram.puml"] = """@startuml deployment_diagram
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Healthy Way Global - Production Deployment Diagram

node "Customer Devices" {
    artifact "Mobile Browser (Android / iOS)" as MobBrowser
    artifact "Desktop Browser (Chrome / Safari / Edge)" as DeskBrowser
}

node "Internal Admin Workstations" {
    artifact "Staff Browser (Chrome on HTTPS)" as StaffBrowser
}

cloud "Edge Network & Security (Cloudflare)" {
    [DDoS Shield & Web Application Firewall (WAF)] as WAF
    [Edge CDN (Static JS, CSS, Media Caching)] as CDN
    [Anycast DNS & SSL Management] as DNS
}

MobBrowser --> DNS : HTTPS (Port 443)
DeskBrowser --> DNS : HTTPS (Port 443)
StaffBrowser --> DNS : HTTPS (Port 443)
DNS --> WAF
WAF --> CDN

node "Virtual Private Cloud (VPC) - Production Cluster" {
    node "Demilitarized Zone (DMZ)" {
        component "NGINX Reverse Proxy & Load Balancer" as Nginx
    }
    
    node "Application Tier (Docker Swarm / Kubernetes)" {
        component "FastAPI Web Application\\nContainer Instance 1" as App1
        component "FastAPI Web Application\\nContainer Instance 2" as App2
        component "Celery Background Worker 1\\n(Emails, SMS, Webhooks)" as Worker1
        component "Celery Background Worker 2\\n(Tracking Poller, Stock TTL)" as Worker2
    }
    
    node "Data Tier (Private Isolated Subnet)" {
        database "PostgreSQL 16 High-Availability\\nPrimary DB Node" as DBPrimary
        database "PostgreSQL 16 Read Replica" as DBReplica
        database "Redis 7 Cluster\\n(In-Memory Cache & Distributed Locks)" as RedisCluster
    }
}

cloud "Third-Party Cloud Services" {
    [AWS S3 / Cloudinary (Encrypted Media Storage)] as S3Store
    [Paystack & Flutterwave Payment APIs] as PayAPIs
    [GIG Logistics / Kwik Delivery APIs] as CourierAPIs
    [Termii SMS & WhatsApp Business Gateway] as SMSGateway
    [SendGrid Transactional Email Service] as EmailGateway
    [Datadog / Prometheus & Grafana Monitoring] as Monitoring
}

CDN --> Nginx : Proxied Requests
Nginx --> App1 : Round-Robin HTTP
Nginx --> App2 : Round-Robin HTTP

App1 --> RedisCluster
App2 --> RedisCluster
App1 --> DBPrimary : Writes
App2 --> DBPrimary : Writes
App1 --> DBReplica : Reads
App2 --> DBReplica : Reads

App1 ..> Worker1 : Dispatches Async Jobs
App2 ..> Worker2 : Dispatches Async Jobs

Worker1 --> DBPrimary
Worker2 --> DBPrimary
Worker1 --> RedisCluster
Worker2 --> RedisCluster

App1 --> S3Store : Uploads
Worker1 --> PayAPIs : Verifications / Refunds
Worker2 --> CourierAPIs : Tracking sync
Worker1 --> SMSGateway : SMS / WhatsApp
Worker1 --> EmailGateway : Invoices / Emails

App1 ..> Monitoring : Metrics & APM Traces
DBPrimary ..> DBReplica : Streaming Replication
@enduml
"""

# DFD Level 0 (Context Level)
other_diagrams["dfd_level_0.puml"] = """@startuml dfd_level_0
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Data Flow Diagram (DFD) - Level 0: Context Level

actor "Customer" as Cust
actor "Internal Staff" as Staff
actor "Payment Gateway\\n(Paystack/Flutterwave)" as PSP
actor "Logistics Partner\\n(GIGL/Kwik)" as Courier
actor "Notification Service\\n(Termii/SendGrid)" as Comms

rectangle "0.0\\nHealthy Way Global\\nE-Commerce Platform" as System #D1FAE5

Cust --> System : Customer Registration, Product Queries,\\nCart Commands, Delivery Details, Payment Auth
System --> Cust : Product Catalogs, Order Confirmation,\\nShipment Tracking, Digital Receipts

Staff --> System : Catalog Updates, Stock Adjustments,\\nDispatch Commands, Return Approvals
System --> Staff : Sales Reports, Low-Stock Warnings,\\nAudit Trails, RMA Requests

System --> PSP : Payment Initialization, Refund Requests
PSP --> System : Payment Verification Webhook (charge.success)

System --> Courier : Booking Requests, Consignment Manifests
Courier --> System : Waybill Numbers, Milestone Updates

System --> Comms : Outbound SMS, WhatsApp & Email Alerts
@enduml
"""

# DFD Level 1 (Major Processes)
other_diagrams["dfd_level_1.puml"] = """@startuml dfd_level_1
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Data Flow Diagram (DFD) - Level 1: Major Processes

actor "Customer" as Cust
actor "Staff" as Staff
actor "Payment Gateway" as PSP
actor "Courier Partner" as Courier

rectangle "1.0\\nAuthentication\\n& Profile Mgmt" as P1 #E2E8F0
rectangle "2.0\\nCatalog Discovery\\n& Comparison" as P2 #E2E8F0
rectangle "3.0\\nCart & Reservation\\nManagement" as P3 #E2E8F0
rectangle "4.0\\nCheckout &\\nPayment Processing" as P4 #E2E8F0
rectangle "5.0\\nOrder Fulfilment\\n& Dispatch" as P5 #E2E8F0
rectangle "6.0\\nReturns, Warranty\\n& Support" as P6 #E2E8F0

database "D1: Users & Profiles" as D1
database "D2: Products & Inventory" as D2
database "D3: Carts & Active Sessions" as D3
database "D4: Orders & Transactions" as D4
database "D5: Shipments & Tracking" as D5
database "D6: Returns & Refunds" as D6

Cust --> P1 : Credentials, OTP
P1 <--> D1 : Read/Write User Data

Cust --> P2 : Search queries, spec comparisons
P2 <-- D2 : Read catalog, variants & specs
Staff --> D2 : Update stock, add products

Cust --> P3 : Add/Edit cart items
P3 <--> D3 : Store active cart lines
P3 <--> D2 : Check & reserve stock levels

Cust --> P4 : Finalize order, choose delivery & pay
P4 --> D4 : Store Order & Payment records
P4 <--> PSP : Payment verification webhooks

Staff --> P5 : Pack & dispatch orders
P5 <--> D4 : Update order status to DISPATCHED
P5 --> D5 : Create shipment & store waybill
P5 <--> Courier : Manifest booking & tracking sync

Cust --> P6 : Submit RMA & evidence
P6 <--> D6 : Store return inspection records
Staff --> P6 : Inspect item & approve refund
P6 --> PSP : Issue refund
P6 --> D2 : Restock inspected item
@enduml
"""

# DFD Level 2 (Checkout and Payment)
other_diagrams["dfd_level_2_checkout.puml"] = """@startuml dfd_level_2_checkout
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Data Flow Diagram (DFD) - Level 2: Checkout & Payment Process

actor "Customer" as Cust
actor "Paystack Gateway" as Gateway

rectangle "4.1 Validate Cart & Addresses" as P41 #EFF6FF
rectangle "4.2 Calculate Nigerian Shipping Matrix" as P42 #EFF6FF
rectangle "4.3 Apply Promo & Discount Rules" as P43 #EFF6FF
rectangle "4.4 Reserve Inventory (15m TTL)" as P44 #EFF6FF
rectangle "4.5 Initialize Gateway Transaction" as P45 #EFF6FF
rectangle "4.6 Process Webhook & Reconcile" as P46 #EFF6FF

database "D2: Inventory Table" as D2
database "D3: Cart Data" as D3
database "D4: Orders Table" as D4
database "D7: Promotions Table" as D7
database "D8: Redis 15m Locks" as D8

Cust --> P41 : Clicks "Checkout"
P41 <-- D3 : Fetch Cart Items & Prices
P41 --> P42 : Address details (Lagos, Ikeja)
P42 --> Cust : Display Shipping Options & Rates

Cust --> P43 : Enter Promo Code
P43 <--> D7 : Verify Code Validity & Limits
P43 --> P44 : Finalized Grand Total (₦)

P44 <--> D2 : Check Available Quantity
P44 --> D8 : Store 15-minute Reservation Key

Cust --> P45 : Confirms payment
P45 --> Gateway : Send API Charge Payload
Gateway --> Cust : Render Payment Form

Gateway --> P46 : Webhook (charge.success + HMAC)
P46 --> D4 : Mark Order 'PAID'
P46 --> D2 : Commit Stock (Deduct on_hand & reserved)
P46 --> D8 : Clear Reservation Key
P46 --> Cust : Order Confirmation & Invoice
@enduml
"""

# WEBSITE SITEMAP
other_diagrams["website_sitemap.puml"] = """@startuml website_sitemap
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif
skinparam rectangle {
    BackgroundColor #F8FAFC
    BorderColor #334155
}

title Healthy Way Global - Complete Website Sitemap Hierarchy

rectangle "Healthy Way Global Storefront" as Root {
    rectangle "Homepage\\n(Hero, Categories, Best Sellers, Quiz, Trust Badges)" as Home
    
    rectangle "Product Discovery" as Discovery {
        rectangle "Category Listing (PLP)\\n- Massage Equipment\\n- Fitness & Cardio\\n- Weights & Strength\\n- Yoga & Recovery" as PLP
        rectangle "Product Detail Page (PDP)\\n- Gallery & Video\\n- Spec Matrix\\n- Warranty Info\\n- Verified Reviews" as PDP
        rectangle "Product Comparison\\n(Side-by-side spec comparison)" as Compare
        rectangle "Wellness Recommendation Quiz\\n(Pain-point based matching)" as Quiz
        rectangle "Search Results Page\\n(Faceted filtering, sorting)" as Search
    }
    
    rectangle "Shopping & Checkout" as Checkout {
        rectangle "Cart Drawer / Page\\n(Line items, Promo code, Subtotal)" as Cart
        rectangle "Multi-Step Checkout\\n- Delivery Address (State/LGA)\\n- Shipping Method\\n- Payment Gateway (Paystack)" as StepCheckout
        rectangle "Order Confirmation\\n(Order #, Summary, Tracking Link)" as Confirm
    }
    
    rectangle "Customer Account Portal" as Account {
        rectangle "My Profile (Personal & Phone OTP)" as Profile
        rectangle "Order History & Status" as Orders
        rectangle "Live Order Tracking" as Tracking
        rectangle "Saved Addresses (State/LGA)" as Addresses
        rectangle "Wishlist" as Wishlist
        rectangle "Returns & RMA Center" as Returns
        rectangle "Support Tickets & Live Chat" as Tickets
    }
    
    rectangle "Informational & Trust" as Info {
        rectangle "About Healthy Way Global" as About
        rectangle "Warranty & Service Centers" as Warranty
        rectangle "Delivery & Shipping Rates (Nigeria)" as ShippingInfo
        rectangle "7-Day Return & Refund Policy" as ReturnPolicy
        rectangle "Terms & Conditions / NDPA Privacy" as Legal
        rectangle "Contact Us & Store Locations" as Contact
    }
}

rectangle "Admin Back-Office Portal (Secure Staff Area)" as AdminRoot {
    rectangle "Executive Dashboard (Sales NGN, Orders, Low Stock Alerts)" as AdminDash
    rectangle "Product & Catalog Management (Categories, Brands, Variants, Specs)" as AdminCat
    rectangle "Inventory Control (Warehouse stock, Cycle counts, Audit logs)" as AdminInv
    rectangle "Order Fulfilment (Picklists, Waybill booking, Courier sync)" as AdminOrders
    rectangle "Customer Management (Profiles, Addresses, Purchase history)" as AdminCust
    rectangle "Promotions & Discounts (Coupons, Flash sales, Min spend)" as AdminPromos
    rectangle "Returns & Warranty Management (Inspections, Paystack refunds)" as AdminReturns
    rectangle "RBAC & Staff Administration (Roles, Permissions, Activity audit)" as AdminRBAC
    rectangle "Financial & Analytics Reports (Sales, Tax, Courier performance)" as AdminReports
}

Root --> Home
Home --> Discovery
Home --> Checkout
Home --> Account
Home --> Info

AdminRoot --> AdminDash
AdminDash --> AdminCat
AdminDash --> AdminInv
AdminDash --> AdminOrders
AdminDash --> AdminCust
AdminDash --> AdminPromos
AdminDash --> AdminReturns
AdminDash --> AdminRBAC
AdminDash --> AdminReports
@enduml
"""

# CUSTOMER JOURNEY MAP
other_diagrams["customer_journey.puml"] = """@startuml customer_journey
!pragma layout smetana
skinparam backgroundColor #FFFFFF
skinparam defaultFontName "Helvetica", "Arial", sans-serif

title Healthy Way Global - End-to-End Customer Journey Map

|Stage 1: Discovery & Awareness|
:Customer experiences muscle pain or starts home fitness routine;
:Discovers Healthy Way Global via Google Search, Instagram Ads, or Referral;
:Lands on responsive homepage;
:Sees certified genuine brands, Nigerian warranty, and physical Lagos service center;

|Stage 2: Evaluation & Consideration|
:Searches for "Deep Tissue Massage Gun" or takes "Wellness Product Selector Quiz";
:Filters by Price (₦), Battery Capacity (mAh), and Stall Force (lbs);
:Opens Product Detail Page (PDP);
:Watches technician video demonstration and checks unboxing specs;
:Compares 2 models side-by-side on the Specification Comparison page;
:Reads verified Nigerian buyer reviews and warranty terms;

|Stage 3: Decision & Purchase|
:Adds preferred variant to cart;
:Enters promo code "HEALTHYWAY10" for 10% discount;
:Selects Delivery Address (Lagos State, Ikeja LGA);
:System computes accurate courier shipping fee;
:15-minute inventory reservation locks item;
:Completes payment via Paystack (Card / Direct Bank Transfer / USSD);
:Receives instant WhatsApp and SMS confirmation with Order ID;

|Stage 4: Fulfilment & Delivery|
:Warehouse team picks, inspects, and securely packs equipment;
:Courier (GIG Logistics) collects package and scans waybill;
:Customer receives WhatsApp milestone alerts ("Dispatched", "Out for Delivery");
:Courier delivers package to customer doorstep;
:Customer inspects parcel and signs receipt;

|Stage 5: After-Sales, Review & Loyalty|
:Customer unboxes wellness gear and scans QR code for digital warranty registration;
:Customer receives automated email on Day 3: "How is your recovery routine going?";
:Customer leaves 5-star verified review on the platform;
:Customer earns 500 loyalty points toward future resistance bands or foam roller purchases;
stop
@enduml
"""

for fname, content in other_diagrams.items():
    with open(os.path.join(DIAGRAMS_DIR, fname), "w", encoding="utf-8") as f:
        f.write(content)
print(f"Generated {len(other_diagrams)} architectural and flow diagrams")
