# Frontend Project Folder Structure & UI Architecture Guide

**Platform:** Healthy Way Global Responsive Web Application  
**Framework:** React 18+ with TypeScript (Vite or Next.js App Router)  
**Styling:** Tailwind CSS + Headless UI / Radix Primitives  
**State Management:** Zustand (Client state & Cart) + TanStack Query v5 (Server cache)  
**Form Handling & Validation:** React Hook Form + Zod  
**Iconography:** Lucide React  

---

## 1. Directory Tree

```
healthyway-frontend/
├── public/
│   ├── favicon.ico
│   ├── manifest.json               # Progressive Web App (PWA) manifest
│   ├── robots.txt
│   └── assets/
│       ├── logos/
│       │   ├── hwg-logo-primary.svg
│       │   └── hwg-logo-white.svg
│       └── badges/
│           ├── paystack-secured.svg
│           ├── warranty-1year.svg
│           └── nigerian-delivery.svg
│
├── src/
│   ├── app/                        # Route pages / Next.js App Router or React Router
│   │   ├── (storefront)/           # Public storefront layout
│   │   │   ├── page.tsx            # Homepage
│   │   │   ├── categories/
│   │   │   │   ├── page.tsx        # All categories
│   │   │   │   └── [slug]/page.tsx # Category PLP with filters
│   │   │   ├── products/
│   │   │   │   ├── [slug]/page.tsx # Product Detail Page (PDP)
│   │   │   │   └── compare/page.tsx# Side-by-side spec comparison
│   │   │   ├── search/page.tsx     # Full-text search results
│   │   │   ├── quiz/page.tsx       # Interactive Wellness Product Selector
│   │   │   ├── cart/page.tsx       # Full cart review
│   │   │   ├── checkout/page.tsx   # Multi-step checkout (State/LGA & Payment)
│   │   │   └── payment/result/page.tsx # Paystack callback confirmation
│   │   │
│   │   ├── (account)/              # Authenticated customer portal layout
│   │   │   ├── dashboard/page.tsx  # Customer overview
│   │   │   ├── orders/
│   │   │   │   ├── page.tsx        # Order history
│   │   │   │   └── [id]/page.tsx   # Order detail & live tracking
│   │   │   ├── addresses/page.tsx  # Nigerian address book
│   │   │   ├── wishlist/page.tsx   # Saved products
│   │   │   └── returns/
│   │   │       ├── page.tsx        # RMA history
│   │   │       └── new/page.tsx    # Return request submission form
│   │   │
│   │   ├── (admin)/                # Secure staff back-office layout
│   │   │   ├── admin/dashboard/page.tsx
│   │   │   ├── admin/catalog/page.tsx
│   │   │   ├── admin/inventory/page.tsx
│   │   │   ├── admin/orders/page.tsx
│   │   │   ├── admin/returns/page.tsx
│   │   │   └── admin/audit-logs/page.tsx
│   │   │
│   │   └── layout.tsx              # Root HTML, Fonts, Providers
│   │
│   ├── components/                 # Modular, reusable UI components
│   │   ├── ui/                     # Design system primitives (Tailwind styled)
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── Tabs.tsx
│   │   │   └── Accordion.tsx
│   │   │
│   │   ├── common/                 # Global UI structures
│   │   │   ├── Header.tsx          # Top bar, search bar, mini-cart badge, account dropdown
│   │   │   ├── Footer.tsx          # Store locations, trust marks, newsletter, policy links
│   │   │   ├── NavigationMenu.tsx  # Multi-level mega-menu for equipment categories
│   │   │   ├── MiniCartDrawer.tsx  # Slide-over cart preview
│   │   │   ├── NairaPrice.tsx      # Formatter: ₦55,000.00
│   │   │   └── Breadcrumbs.tsx
│   │   │
│   │   ├── catalog/                # Product discovery components
│   │   │   ├── ProductCard.tsx     # Price, rating, warranty badge, Quick Add
│   │   │   ├── ProductGrid.tsx
│   │   │   ├── FilterSidebar.tsx   # Price slider, brand checkboxes, motor specs
│   │   │   ├── GalleryZoom.tsx     # High-res photo gallery with thumbnail selector
│   │   │   ├── SpecTable.tsx       # Grouped technical specifications
│   │   │   └── ComparisonMatrix.tsx# Horizontal comparison layout
│   │   │
│   │   ├── checkout/               # Checkout components
│   │   │   ├── StateLgaSelector.tsx# Cascading dropdown: 36 States -> LGAs
│   │   │   ├── ShippingMethodRadio.tsx
│   │   │   ├── PromoCodeInput.tsx
│   │   │   └── PaystackTriggerButton.tsx
│   │   │
│   │   └── admin/                  # Back-office components
│   │       ├── MetricCard.tsx
│   │       ├── StockAdjustmentModal.tsx
│   │       ├── WaybillPrintPreview.tsx
│   │       └── InspectionVerdictModal.tsx
│   │
│   ├── hooks/                      # Custom React hooks
│   │   ├── useCart.ts              # Cart mutation and sync
│   │   ├── useAuth.ts              # Current user identity and role checks
│   │   ├── useNigerianLGA.ts       # State to LGA cascading data lookup
│   │   └── useDebounce.ts          # Search input debouncing
│   │
│   ├── stores/                     # Zustand client stores
│   │   ├── cartStore.ts            # Client-side cart state and optimistic updates
│   │   └── uiStore.ts              # Drawer states, search modal toggle
│   │
│   ├── services/                   # API interaction clients (Axios)
│   │   ├── api.ts                  # Axios instance with JWT interceptor & refresh queue
│   │   ├── authService.ts
│   │   ├── catalogService.ts
│   │   ├── checkoutService.ts
│   │   └── returnService.ts
│   │
│   ├── types/                      # TypeScript domain interfaces
│   │   ├── product.ts
│   │   ├── order.ts
│   │   ├── cart.ts
│   │   ├── user.ts
│   │   └── shipping.ts
│   │
│   ├── constants/                  # Static platform constants
│   │   ├── nigerianLocations.ts    # Complete dictionary of 36 States + FCT and LGAs
│   │   ├── routes.ts
│   │   └── brandColors.ts          # Emerald Green, Deep Slate, Gold Accents
│   │
│   └── utils/                      # Helper utilities
│       ├── currencyFormatter.ts    # Formats NGN currency strings
│       ├── phoneValidator.ts       # Validates +234 Nigerian mobile numbers
│       └── dateHelpers.ts
│
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── README.md
```

---

## 2. Key UX Architectural Patterns

1. **Optimistic Cart UI**:  
   - Quantity increments immediately update local state, with rolling synchronization to `/api/v1/cart/items` in the background.
2. **Cascading State and LGA Picker**:  
   - The `StateLgaSelector` component uses a validated local dictionary of all 774 Nigerian Local Government Areas across the 36 states and the FCT, ensuring delivery calculations match courier rate zones without server latency.
3. **Responsive Breakpoints**:  
   - Mobile-first design optimized for mobile shopping (`360px` to `480px`), tablets (`768px`), laptops (`1024px`), and wide desktop displays (`1440px+`).
