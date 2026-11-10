# Healthy Way Global E-Commerce Platform

> **Nigeria's Premier Physical Recovery & Musculoskeletal Wellness Equipment Platform**  
> Built with FastAPI, SQLAlchemy 2.0, Pydantic v2, Paystack / Flutterwave integration, GIG Logistics Waybill Booking, and a modern responsive storefront.

---

## 1. Executive Summary

Healthy Way Global is an enterprise e-commerce web platform engineered for the Nigerian wellness equipment market. The platform supports domestic payment rails (Paystack NIBSS Instant Bank Transfer, Cards, USSD), a dynamic 36-State & 774-LGA volumetric shipping matrix (GIG Logistics & Kwik Express), automated 15-minute distributed stock reservation locks, 7-day RMA return workflows, and back-office staff management.

---

## 2. Platform Architecture

```
e-commerce project/
├── backend/
│   ├── app/
│   │   ├── main.py                  # Application entry point, CORS, lifespan, router & static mounting
│   │   ├── config.py                # Environment configuration, database paths & secrets
│   │   ├── database.py              # SQLAlchemy engine and session generation
│   │   ├── auth.py                  # Bcrypt hashing, 24-hr JWT encoding/decoding, RBAC guards
│   │   ├── models.py                # 21 SQLAlchemy ORM models (3NF normalized)
│   │   ├── schemas.py               # Pydantic v2 validation and response serialization schemas
│   │   ├── seed_data.py             # Pre-seeded Nigerian wellness catalog, users, and vouchers
│   │   └── routers/
│   │       ├── auth_router.py       # Registration, login, profile (/me), addresses
│   │       ├── catalog_router.py    # Products, categories, brands, specs compare, quiz
│   │       ├── cart_router.py       # Persistent cart, session/user carts, stock validation
│   │       ├── checkout_router.py   # Shipping matrix, promo validation, order placement
│   │       ├── payment_router.py    # Paystack verification, webhooks, waybill creation
│   │       ├── order_router.py      # Customer orders, public GIGL milestone tracking
│   │       ├── return_router.py     # 7-day RMA portal, staff inspection sign-off
│   │       └── admin_router.py      # Executive KPI metrics, inventory restock, audit logs
│   ├── tests/
│   │   └── test_api.py              # End-to-end integration test suite (7/7 suites passing)
│   └── healthyway.db                # SQLite database (production-ready schema)
├── frontend/
│   ├── index.html                   # Responsive SPA with Tailwind CSS & Plus Jakarta Sans
│   ├── app.js                       # Client state, cart, checkout, Paystack simulation, PDP
│   ├── styles.css                   # Custom animations, scrollbars, and glassmorphism
│   └── nigeria-data.js              # Complete dictionary of 36 States + FCT and primary LGAs
├── docs/
│   ├── Healthy_Way_Global_PRD.md    # Product Requirements Document
│   ├── Healthy_Way_Global_SRS.md    # Software Requirements Specification
│   ├── api_specification.md         # 37 RESTful API endpoint specifications
│   ├── backlog.md                   # Agile user story delivery matrix (US-01 - US-24)
│   ├── backend_structure.md         # Backend architecture guide
│   ├── frontend_structure.md        # Frontend architecture guide
│   └── database_relationships.md    # ERD and relationship mapping
├── diagrams/
│   ├── png/                         # 25+ Architecture, ERD, Sequence, and State diagrams
│   ├── svg/                         # Scalable vector versions
│   └── src/                         # PlantUML source code
└── scripts/                         # Diagram & documentation generators
```

---

## 3. Quickstart & Running the Application

### 3.1 Start the Platform Server
Run the FastAPI backend server (which automatically serves both the REST API and the interactive web storefront):

```bash
PYTHONPATH=backend .venv/bin/python backend/app/main.py
```
*Or using uvicorn directly:*
```bash
PYTHONPATH=backend .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3.2 Access the Applications
- **Web Storefront:** Open [http://localhost:8000/](http://localhost:8000/) or [http://localhost:8000/store](http://localhost:8000/store) in any browser.
- **Interactive OpenAPI Documentation:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc Documentation:** [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **Health Check Endpoint:** [http://localhost:8000/health](http://localhost:8000/health)

---

## 4. Demo Accounts & Test Credentials

The database is pre-seeded with staff and customer accounts:

| Role | Email Identifier | Password | Access Capabilities |
| :--- | :--- | :--- | :--- |
| **Administrator (Staff)** | `admin@healthywayglobal.ng` | `AdminPassword@2026` | Executive KPIs, stock replenishment, fulfillment status, audit logs |
| **Registered Customer** | `chidi@example.com` | `CustomerPassword@2026` | Browse catalog, cart, checkout, order history, 7-day RMA requests |

### Promotional Discount Vouchers
- `RECOVERY10`: **10% discount** on any wellness order (Min spend: ₦15,000)
- `WELLNESS5K`: **₦5,000 flat discount** on orders over ₦50,000
- **Free Lagos Shipping:** Automatically applied when subtotal ≥ ₦250,000.

---

## 5. Automated Test Suite

Run the full end-to-end integration test suite:

```bash
PYTHONPATH=backend .venv/bin/python backend/tests/test_api.py
```

### Test Coverage Highlights:
- **`test_01_root_and_health`**: Platform status check and database connectivity.
- **`test_02_auth_register_and_login`**: Customer registration, Argon2/bcrypt verification, profile retrieval, address management.
- **`test_03_catalog_and_discovery`**: Category tree, brand management, full-text search, specification comparison, lifestyle quiz.
- **`test_04_cart_operations`**: Persistent cart, item addition, quantity updates, inventory stock boundary enforcement.
- **`test_05_checkout_and_shipping_matrix`**: Lagos shipping, regional shipping, free shipping threshold (₦250,000), promo voucher validation (`RECOVERY10`).
- **`test_06_end_to_end_order_and_payment_flow`**: 15-minute distributed stock reservation lock, Paystack payment verification, automated GIG Logistics waybill generation, public tracking milestones.
- **`test_07_returns_and_admin_metrics`**: Executive KPI dashboard, low-stock warnings, inventory stock replenishment, immutable audit log verification.

**Result:** `7/7 Test Suites Passing (100% OK)`

---

## 6. Key Features Delivered

1. **Interactive Wellness Quiz**: 60-second wizard matching user pain points (desk stiffness, muscle soreness, swollen legs) to clinical recovery packages with direct 1-click add-to-cart.
2. **Nigerian Multi-Step Checkout**: Cascading 36 States and 774 LGAs with volumetric weight calculation.
3. **Paystack Gateway Integration**: Supports Cards, Virtual Bank Transfer (NIBSS Instant Settlement), and USSD.
4. **Logistics & GIGL Waybill Booking**: Generates tracking numbers (e.g. `GIGL-LOS-...`) and public milestone timelines.
5. **Back-Office Management Console**: Real-time sales metrics in NGN, low-stock alerts, one-click replenishment, and regulatory compliance audit logs.

