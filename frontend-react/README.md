# Healthy Way Global — Modern React & TypeScript E-Commerce Frontend

Premium, clinical wellness, massage, and fitness equipment e-commerce frontend for **Healthy Way Global (Nigeria)**. Built with React 18, TypeScript, Tailwind CSS, and full integration with the FastAPI asynchronous backend.

---

## 🌟 Key Features & Capabilities

1. **Brand Identity & Nigerian Localization:**
   - Settled and displayed strictly in **Nigerian Naira (₦ / NGN)**.
   - Deep forest green (`#0F3A2A`), soft sage (`#E8F5EE`), and gold accents.
   - Cascading dropdown for all **36 Nigerian States + FCT** populating verified **LGAs**.
   - GIG Logistics & Kwik Courier rate calculations (Lagos Standard/Express vs Regional vs Nationwide).
   - **Complimentary Lagos Delivery** for orders ≥ ₦250,000 (`BR-03`).
   - **Complimentary White-Glove Technician Assembly** for treadmills and heavy equipment > 75kg in Lagos & Abuja (`BR-05`).

2. **Therapeutic Product Discovery:**
   - 4-step interactive **60-Second Wellness Recommendation Quiz** tailoring clinical recovery packages to physical pain points (Cervical tension, Plantar fasciitis, Post-workout soreness, Cardio, Strength).
   - Side-by-side **Specification Comparison Matrix** evaluating up to 3 wellness devices across motor stall force, battery capacity, warranty, and noise levels (`FR-DISC-03`).
   - Faceted search with real-time query matching, category filtering, brand selection, and price sliders.
   - Dedicated **Recently Viewed Equipment Carousel** synced via `localStorage` (`FR-DISC-05`).

3. **Cart & 15-Minute Inventory Lock:**
   - Persistent guest session tokens and automatic cart merging upon customer sign-in.
   - Real-time stock boundary enforcement against available warehouse inventory (`quantity_on_hand - quantity_reserved`).
   - Dynamic free shipping progress bar (Target: ₦250,000).
   - Promo code coupon engine (`RECOVERY10` 10% off, `WELLNESS5K` ₦5,000 off).
   - 15-minute distributed stock reservation lock during checkout (`FR-INV-01`, `BR-02`).

4. **Paystack Payment Gateway Simulation:**
   - Virtual Nigerian NIBSS Bank Transfer with 1-click copy temporary account numbers.
   - Mastercard, Visa, and Verve card tokenization simulation.
   - Instant verification generating official GIG Logistics waybills (`GIGL-LOS-...`).

5. **Customer Self-Service & RMA Returns Portal:**
   - User registration and login with Nigerian phone normalization (`+234...`).
   - Cryptographic 6-digit OTP verification (`FR-AUTH-03`).
   - 15-minute brute-force account lockout protection (`FR-AUTH-06`).
   - Saved Address Book manager with default designations.
   - Order history with printable **Commercial Tax Invoices** (`FR-CUST-01`).
   - Public **Courier Consignment Tracking** milestone timeline (`FR-ORD-05`).
   - **7-Day Return Request (RMA) Portal** capturing defect explanations and photo/video proof URLs (`FR-RET-01`, `FR-RET-02`).

6. **Executive Back-Office Operations Center (Protected):**
   - Live KPI metric cards: Realized GMV in NGN, Order volume, Average Order Value (AOV), Pending Dispatches, Low-Stock alerts, and Pending RMA Returns.
   - Warehouse Inventory Control table with manual stock replenishment modal and immutable audit trails (`AuditLog`, `FR-ADM-03`).
   - Digital Warehouse Picklist viewer with SKU barcodes and exact warehouse bin allocations (`FR-ORD-03`).
   - RMA Return Inspection & QA sign-off executing Paystack refunds (`FR-RET-03`, `FR-RET-04`).

---

## 🏗️ Architecture & Folder Structure

```text
frontend-react/
├── .env.example              # Sample environment variables
├── .env                      # Local environment configuration
├── index.html                # HTML entrypoint with Plus Jakarta Sans typography
├── package.json              # NPM dependencies & scripts
├── postcss.config.js         # PostCSS configuration
├── tailwind.config.js        # Brand color tokens (brand, sage, gold) & custom shadows
├── tsconfig.json             # TypeScript compiler settings with @/* path aliases
├── tsconfig.node.json
├── vite.config.ts            # Vite bundler configuration with backend proxy
└── src/
    ├── App.tsx               # Root application router & modal orchestration
    ├── main.tsx              # React DOM mounting entry
    ├── index.css             # Tailwind layers, scrollbars, and glassmorphism
    ├── types/
    │   └── index.ts          # Comprehensive TypeScript interfaces for all backend schemas
    ├── data/
    │   └── nigeriaData.ts    # 36 Nigerian States + FCT and verified LGAs dictionary
    ├── services/
    │   ├── apiClient.ts      # Centralized HTTP client (JWT auth, Session tokens, Error handling)
    │   ├── catalogService.ts # Categories, brands, products, compare, quiz, reviews
    │   ├── authService.ts    # Login, register, OTP, profile, addresses, wishlist
    │   ├── cartService.ts    # Get cart, add item, update, remove, clear, merge
    │   ├── checkoutService.ts# Shipping calculation, promo code validation, checkout initiate
    │   ├── paymentService.ts # Paystack verification
    │   ├── orderService.ts   # Orders listing, details, invoices, picklists, tracking
    │   ├── returnService.ts  # 7-day RMA returns filing & staff decision
    │   └── adminService.ts   # Executive metrics, inventory adjustment, order status, audit logs
    ├── context/
    │   ├── AuthContext.tsx   # User profile, tokens, OTP, RBAC, address book
    │   ├── CartContext.tsx   # Cart mutations, free shipping progress, quantity guards
    │   ├── WishlistContext.tsx# Saved products toggle and local/cloud persistence
    │   └── ToastContext.tsx  # Stacked toast notification system
    ├── components/
    │   ├── common/           # Navbar, Footer, AnnouncementBar, CurrencyDisplay, RatingStars, Modal
    │   ├── products/         # ProductCard, ProductComparisonModal, WellnessQuizModal
    │   ├── cart/             # CartDrawer (Slide-over with free shipping tracker)
    │   ├── checkout/         # CheckoutModal (Cascading states/LGAs), PaystackModal
    │   ├── auth/             # AuthModal (Sign In / Register / Password toggle)
    │   ├── order/            # OrderReceiptModal, TrackingModal, InvoiceModal, PicklistModal
    │   └── admin/            # StockAdjustmentModal, RmaReviewModal
    └── pages/
        ├── HomePage.tsx      # Hero, categories, best sellers, video showcase, reviews
        ├── ShopPage.tsx      # Faceted catalog filters, price slider, brand & stock toggles
        ├── ProductDetailsPage.tsx # Gallery, variant selector, specs table, review submit form
        ├── CustomerAccountPage.tsx # Profile, saved addresses, order history, RMA filing
        ├── AdminDashboardPage.tsx # Real-time GMV, orders queue, inventory control, audit logs
        ├── AboutUsPage.tsx   # Company story, clinical philosophy, Lagos & Abuja centers
        └── ContactPage.tsx   # Contact form, showroom details, WhatsApp desk
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher (v24 recommended).
- **FastAPI Backend**: Running at `http://localhost:8000`.

### 2. Installation
```bash
cd frontend-react
npm install
```

### 3. Environment Variables
Create a `.env` file in `frontend-react/` (or copy from `.env.example`):
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_STORE_NAME="Healthy Way Global"
VITE_SUPPORT_PHONE="+2348039990001"
VITE_SUPPORT_EMAIL="support@healthywayglobal.ng"
VITE_PAYSTACK_PUBLIC_KEY="pk_test_hwg_demo_mock_key_2026"
```

### 4. Running the Development Server
```bash
npm run dev
```
The React development server will start at `http://localhost:3000`.

### 5. Building for Production
```bash
npm run build
```
This produces an optimized production bundle in `dist/`.

---

## 🔐 Demo Credentials

- **Staff Administrator:** `admin@healthywayglobal.ng` / `AdminPassword@2026`
  - Access to Back-Office Admin Dashboard (`/admin`), inventory adjustments, warehouse picklists, and audit logs.
- **Registered Shopper:** `chidi@example.com` / `CustomerPassword@2026`
  - Access to Customer Account (`/account`), address book, and order history.
- **Default Test OTP:** `849201`
- **Active Promotional Codes:**
  - `RECOVERY10` (10% off, minimum spend ₦15,000)
  - `WELLNESS5K` (₦5,000 off, minimum spend ₦40,000)

