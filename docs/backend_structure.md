# Backend Project Folder Structure & Architecture Guide

**Language:** Python 3.12+  
**Framework:** FastAPI + Pydantic v2 + SQLAlchemy 2.0 (Async)  
**Database:** PostgreSQL 16  
**In-Memory Store:** Redis 7  
**Task Queue:** Celery 5 / Redis Broker  
**Architecture Pattern:** Clean Modular Monolith with Domain-Driven Design (DDD) boundaries  

---

## 1. Directory Tree

```
healthyway-backend/
├── .github/
│   └── workflows/
│       ├── ci-tests.yml
│       └── cd-deploy.yml
├── alembic/
│   ├── versions/
│   │   ├── 001_initial_schema.py
│   │   └── 002_add_pg_trgm_index.py
│   ├── env.py
│   └── script.py.mako
├── app/
│   ├── __init__.py
│   ├── main.py                     # Application entry point, CORS, lifespan, router mounting
│   ├── core/                       # Cross-cutting foundational concerns
│   │   ├── __init__.py
│   │   ├── config.py               # Pydantic BaseSettings (env vars, secrets, Paystack keys)
│   │   ├── security.py             # Password hashing (Argon2id), JWT encode/decode
│   │   ├── dependencies.py         # FastAPI dependency injection (get_db, get_current_user)
│   │   ├── exceptions.py           # Custom exception classes and global exception handlers
│   │   ├── logging.py              # Structured JSON logging with correlation IDs
│   │   └── redis.py                # Redis connection pool and distributed lock client
│   │
│   ├── db/                         # Database engine and base classes
│   │   ├── __init__.py
│   │   ├── session.py              # AsyncSession generator, engine configuration
│   │   └── base_class.py           # DeclarativeBase with common timestamps and UUID mixins
│   │
│   ├── modules/                    # Self-contained domain modules (Modular Monolith)
│   │   ├── auth/                   # Identity, RBAC & Authentication
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # User, Role, Permission, UserRole, RolePermission
│   │   │   ├── schemas.py          # UserRegister, UserLogin, TokenResponse, OTPVerify
│   │   │   ├── service.py          # Password validation, OTP generation, token issuance
│   │   │   ├── router.py           # /api/v1/auth routes
│   │   │   └── permissions.py      # RBAC permission check decorators
│   │   │
│   │   ├── catalog/                # Categories, Brands, Products, Variants, Specs
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Category, Brand, Product, ProductVariant, ProductImage
│   │   │   ├── schemas.py          # ProductDetail, ProductCreate, SpecMatrix, FacetQuery
│   │   │   ├── service.py          # Full-text search queries, comparison matrix builder
│   │   │   └── router.py           # /api/v1/products, /api/v1/categories
│   │   │
│   │   ├── cart/                   # Shopping Cart & Session Persistence
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Cart, CartItem
│   │   │   ├── schemas.py          # CartResponse, CartItemCreate, CartItemUpdate
│   │   │   ├── service.py          # Cart calculations, guest-to-user cart merging
│   │   │   └── router.py           # /api/v1/cart
│   │   │
│   │   ├── checkout/               # Nigerian Shipping Matrix & Promo Code Engine
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Promotion, PromotionRedemption
│   │   │   ├── schemas.py          # ShippingFeeQuery, PromoApplyRequest, CheckoutSummary
│   │   │   ├── shipping_engine.py  # Volumetric weight calculator, 36 States/LGA fee rules
│   │   │   ├── promo_service.py    # Discount validation, usage limit checks
│   │   │   └── router.py           # /api/v1/checkout
│   │   │
│   │   ├── orders/                 # Order Orchestration & State Machine
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Order, OrderItem
│   │   │   ├── schemas.py          # OrderCreate, OrderDetail, OrderStatusHistory
│   │   │   ├── service.py          # Order placement, price snapshotting, cancellation
│   │   │   └── router.py           # /api/v1/orders
│   │   │
│   │   ├── payments/               # Paystack & Flutterwave Gateway Integrations
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Payment, PaymentTransaction
│   │   │   ├── schemas.py          # PaymentInitRequest, PaymentVerifyResponse
│   │   │   ├── paystack_client.py  # Paystack API wrapper (Transaction Init, Verify, Refund)
│   │   │   ├── flutterwave_client.py# Flutterwave fallback API wrapper
│   │   │   ├── webhook_handler.py  # HMAC-SHA512 verification & idempotency guards
│   │   │   └── router.py           # /api/v1/payments
│   │   │
│   │   ├── inventory/              # Warehouse Stock Control & Distributed Locking
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Inventory, InventoryTransaction
│   │   │   ├── schemas.py          # StockAdjustmentRequest, LowStockAlertResponse
│   │   │   ├── reservation_svc.py  # 15-minute Redis distributed lock & TTL reservation
│   │   │   └── router.py           # /api/v1/inventory
│   │   │
│   │   ├── shipments/              # Courier Logistics (GIGL, Kwik, DHL NG)
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Courier, Shipment, ShipmentTrackingEvent
│   │   │   ├── schemas.py          # WaybillCreateRequest, TrackingMilestoneEvent
│   │   │   ├── gigl_client.py      # GIG Logistics pickup booking and tracking API
│   │   │   ├── kwik_client.py      # Kwik Delivery on-demand dispatch API
│   │   │   └── router.py           # /api/v1/shipments
│   │   │
│   │   ├── returns/                # 7-Day Returns, RMA & Warranty Management
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # ReturnRequest, ReturnItem, Refund
│   │   │   ├── schemas.py          # ReturnSubmission, InspectionApproval, RefundExecution
│   │   │   ├── service.py          # Eligibility validation, RMA approval workflow
│   │   │   └── router.py           # /api/v1/returns
│   │   │
│   │   ├── notifications/          # Multi-Channel Transactional Messaging
│   │   │   ├── __init__.py
│   │   │   ├── models.py           # Notification
│   │   │   ├── email_service.py    # SendGrid HTML invoice template renderer
│   │   │   ├── sms_service.py      # Termii SMS gateway client (+234 routing)
│   │   │   └── whatsapp_service.py # Meta WhatsApp Cloud API / Termii WhatsApp
│   │   │
│   │   └── audit/                  # Enterprise Compliance & Activity Logging
│   │       ├── __init__.py
│   │       ├── models.py           # AuditLog
│   │       ├── middleware.py       # Interceptor logging administrative mutations
│   │       └── router.py           # /api/v1/admin/audit-logs
│   │
│   └── workers/                    # Celery Background Workers & Schedulers
│       ├── __init__.py
│       ├── celery_app.py           # Celery configuration and Redis broker settings
│       ├── tasks_notifications.py  # Async dispatch of invoices, SMS, and WhatsApp alerts
│       ├── tasks_inventory.py      # Reconciliation of expired 15-min stock reservations
│       └── tasks_tracking.py       # Hourly courier API poll for shipment updates
│
├── tests/
│   ├── conftest.py                 # Pytest fixtures, test database, mock gateway clients
│   ├── unit/                       # Unit tests for domain logic and calculation rules
│   │   ├── test_shipping_matrix.py
│   │   ├── test_promotions.py
│   │   └── test_inventory_locks.py
│   ├── integration/                # Integration tests with PostgreSQL and Redis testcontainers
│   │   ├── test_auth_pipeline.py
│   │   ├── test_checkout_flow.py
│   │   └── test_webhook_idempotency.py
│   └── e2e/                        # End-to-end API simulation
│       └── test_full_order_cycle.py
│
├── scripts/
│   ├── seed_categories.py          # Seed standard wellness taxonomy
│   ├── seed_nigerian_lgas.py       # Seed 774 LGAs across 36 States + FCT
│   └── run_migrations.sh
│
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── pyproject.toml
└── README.md
```

---

## 2. Design Rationale

1. **Modular Monolith over Microservices for MVP**:  
   - Operating as a single deployable unit eliminates distributed transaction overhead (Two-Phase Commit / Sagas) while preserving clean, decoupled domain interfaces.
   - Modules communicate via in-process service calls, allowing future extraction into dedicated microservices (e.g. Payments or Logistics) as volume scales.
2. **Asynchronous I/O with SQLAlchemy 2.0 and asyncpg**:  
   - Handles high concurrent browsing traffic in Nigeria without blocking backend threads during external network calls to Paystack or courier APIs.
3. **Pydantic v2 Performance**:  
   - Native C-based parsing provides high-throughput schema validation and automatic OpenAPI 3.1 documentation generation.
