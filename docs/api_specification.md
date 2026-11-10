# RESTful API Specification & Endpoint Catalogue

**Platform:** Healthy Way Global E-Commerce Application  
**Base URL:** `https://api.healthywayglobal.ng/api/v1`  
**Protocol:** HTTPS / TLS 1.3  
**Data Format:** JSON (`application/json`)  
**Authentication:** JWT Bearer Token (`Authorization: Bearer <access_token>`)  

---

## 1. Global Standards & Status Codes

All responses adhere to standard REST conventions and RFC 7807 Problem Details for HTTP APIs:

- `200 OK`: Request succeeded.
- `201 Created`: Resource successfully created.
- `400 Bad Request`: Validation failure or malformed payload.
- `401 Unauthorized`: Missing, invalid, or expired JWT token.
- `403 Forbidden`: Authenticated user lacks required RBAC permission.
- `404 Not Found`: Target resource does not exist.
- `409 Conflict`: Business rule violation (e.g. email already exists, insufficient stock).
- `422 Unprocessable Entity`: Schema validation error (Pydantic).
- `429 Too Many Requests`: Rate limit exceeded.
- `500 Internal Server Error`: Unhandled server exception.

### Standard Response Envelope
```json
{
  "success": true,
  "status_code": 200,
  "message": "Operation completed successfully",
  "data": {},
  "timestamp": "2026-11-10T03:30:00Z"
}
```

### Standard Error Response Envelope
```json
{
  "success": false,
  "status_code": 400,
  "error": "INSUFFICIENT_STOCK",
  "message": "Only 2 units of SKU 'HWG-MG-BLK-30' are currently available",
  "details": [
    {
      "field": "quantity",
      "issue": "Requested quantity exceeds available stock"
    }
  ],
  "timestamp": "2026-11-10T03:30:00Z"
}
```

---

## 2. Authentication & Authorization Endpoints

### 2.1 Register Customer Account
- **Method:** `POST`
- **URL:** `/auth/register`
- **Auth Required:** No
- **Rate Limit:** 10 requests / hour per IP
- **Request Body:**
```json
{
  "email": "chidi.okonkwo@example.com",
  "phone_number": "+2348031234567",
  "password": "StrongPassword@2026",
  "first_name": "Chidi",
  "last_name": "Okonkwo"
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "status_code": 201,
  "message": "Verification OTP sent to your phone and email",
  "data": {
    "user_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "email": "chidi.okonkwo@example.com",
    "phone_number": "+2348031234567",
    "otp_expiry_seconds": 600
  }
}
```

### 2.2 Verify Registration OTP
- **Method:** `POST`
- **URL:** `/auth/verify-otp`
- **Auth Required:** No
- **Request Body:**
```json
{
  "user_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "otp_code": "849201"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "message": "Phone number verified successfully",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "Bearer",
    "expires_in": 900,
    "user": {
      "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "email": "chidi.okonkwo@example.com",
      "full_name": "Chidi Okonkwo",
      "roles": ["REGISTERED_CUSTOMER"]
    }
  }
}
```

### 2.3 User Login
- **Method:** `POST`
- **URL:** `/auth/login`
- **Auth Required:** No
- **Rate Limit:** 5 failed attempts / 5 mins
- **Request Body:**
```json
{
  "identifier": "chidi.okonkwo@example.com",
  "password": "StrongPassword@2026"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "Bearer",
    "expires_in": 900,
    "roles": ["REGISTERED_CUSTOMER"]
  }
}
```

---

## 3. Product Catalog & Discovery

### 3.1 Search & Filter Products
- **Method:** `GET`
- **URL:** `/products/search`
- **Auth Required:** No
- **Query Parameters:**
  - `q` (string): Keyword query (e.g. `massage gun`, `treadmill`).
  - `category` (string): Category slug (e.g. `massage-guns`).
  - `brand` (string): Brand slug (e.g. `hyperice`).
  - `min_price` (numeric): Minimum price in NGN.
  - `max_price` (numeric): Maximum price in NGN.
  - `sort` (string): `price_asc`, `price_desc`, `rating_desc`, `newest`.
  - `page` (integer): Default 1.
  - `page_size` (integer): Default 20, max 100.
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "data": {
    "items": [
      {
        "id": "11111111-2222-3333-4444-555555555555",
        "name": "HealthyWay Pro Percussion Massage Gun",
        "slug": "healthyway-pro-percussion-massage-gun",
        "category_name": "Percussion Massagers",
        "brand_name": "HealthyWay",
        "rating_average": 4.8,
        "review_count": 64,
        "warranty_months": 12,
        "price_range_ngn": {
          "min": 45000.00,
          "max": 65000.00
        },
        "primary_image_url": "https://assets.healthywayglobal.ng/products/mg-pro-1.jpg",
        "in_stock": true
      }
    ],
    "pagination": {
      "total_items": 18,
      "total_pages": 1,
      "current_page": 1,
      "page_size": 20
    }
  }
}
```

### 3.2 Product Detail Page (PDP)
- **Method:** `GET`
- **URL:** `/products/{slug}`
- **Auth Required:** No
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "data": {
    "id": "11111111-2222-3333-4444-555555555555",
    "name": "HealthyWay Pro Percussion Massage Gun",
    "slug": "healthyway-pro-percussion-massage-gun",
    "warranty_months": 12,
    "short_description": "High-torque brushless motor delivering 30 speed levels for deep myofascial release.",
    "full_description": "<p>Designed for athletes and office workers suffering from chronic neck and back stiffness...</p>",
    "images": [
      {"url": "https://assets.healthywayglobal.ng/mg-1.jpg", "alt": "Angle view", "is_primary": true},
      {"url": "https://assets.healthywayglobal.ng/mg-2.jpg", "alt": "Attachment heads", "is_primary": false}
    ],
    "variants": [
      {
        "id": "var-1111-aaaa",
        "sku": "HWG-MG-PRO-BLK",
        "variant_name": "Matte Black / 6 Heads",
        "price_ngn": 55000.00,
        "compare_at_price_ngn": 65000.00,
        "weight_kg": 1.2,
        "in_stock": true,
        "quantity_available": 14
      }
    ],
    "specifications": [
      {"group": "Motor & Power", "key": "Stall Force", "value": "45 lbs"},
      {"group": "Motor & Power", "key": "Speed Range", "value": "1200 - 3200 RPM"},
      {"group": "Battery", "key": "Battery Capacity", "value": "2600 mAh Li-ion (6-hour runtime)"}
    ]
  }
}
```

### 3.3 Compare Products
- **Method:** `GET`
- **URL:** `/products/compare`
- **Query Parameters:** `ids=uuid1,uuid2,uuid3` (Max 4 items)
- **Response `200 OK`:** Returns structured side-by-side comparison matrix.

---

## 4. Shopping Cart & Inventory Validation

### 4.1 Add Item to Cart
- **Method:** `POST`
- **URL:** `/cart/items`
- **Auth Required:** Optional (uses Header `X-Session-Token` for guests)
- **Request Body:**
```json
{
  "product_variant_id": "var-1111-aaaa",
  "quantity": 1
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "message": "Item added to cart",
  "data": {
    "cart_id": "c9284019-3910-4820-9481-984029104820",
    "total_items": 1,
    "subtotal_ngn": 55000.00,
    "items": [
      {
        "id": "ci-948201",
        "variant_id": "var-1111-aaaa",
        "sku": "HWG-MG-PRO-BLK",
        "product_name": "HealthyWay Pro Percussion Massage Gun (Matte Black)",
        "unit_price_ngn": 55000.00,
        "quantity": 1,
        "line_total_ngn": 55000.00
      }
    ]
  }
}
```

---

## 5. Checkout & Shipping Calculation

### 5.1 Calculate Shipping Fee
- **Method:** `POST`
- **URL:** `/checkout/calculate-shipping`
- **Auth Required:** Optional / Session-based
- **Request Body:**
```json
{
  "cart_id": "c9284019-3910-4820-9481-984029104820",
  "state": "Lagos",
  "lga": "Ikeja"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "data": {
    "state": "Lagos",
    "lga": "Ikeja",
    "total_weight_kg": 1.2,
    "shipping_options": [
      {
        "carrier_code": "GIGL",
        "carrier_name": "GIG Logistics Express",
        "rate_ngn": 3000.00,
        "estimated_delivery_days": "1 - 2 Business Days"
      },
      {
        "carrier_code": "KWIK",
        "carrier_name": "Kwik Same-Day Delivery (Lagos Only)",
        "rate_ngn": 4500.00,
        "estimated_delivery_days": "Same Day (Orders before 12pm)"
      }
    ]
  }
}
```

### 5.2 Apply Promotional Voucher
- **Method:** `POST`
- **URL:** `/checkout/apply-promo`
- **Request Body:**
```json
{
  "cart_id": "c9284019-3910-4820-9481-984029104820",
  "promo_code": "RECOVERY10"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "data": {
    "promo_code": "RECOVERY10",
    "discount_type": "PERCENTAGE",
    "discount_value": 10.0,
    "discount_amount_ngn": 5500.00,
    "original_subtotal_ngn": 55000.00,
    "new_subtotal_ngn": 49500.00
  }
}
```

---

## 6. Payment Processing & Webhooks

### 6.1 Initialize Paystack / Flutterwave Payment
- **Method:** `POST`
- **URL:** `/payments/initialize`
- **Auth Required:** Yes (`REGISTERED_CUSTOMER` or Guest Checkout Token)
- **Request Body:**
```json
{
  "order_id": "ord-84920194-4910-4820-9481-984029104820",
  "gateway_provider": "PAYSTACK",
  "payment_channel": "CARD"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "data": {
    "payment_reference": "HWG-TXN-20261110-84920",
    "amount_kobo": 5250000,
    "amount_ngn": 52500.00,
    "authorization_url": "https://checkout.paystack.com/39104820194820",
    "access_code": "39104820194820"
  }
}
```

### 6.2 Paystack Webhook Handler
- **Method:** `POST`
- **URL:** `/payments/webhooks/paystack`
- **Headers Required:** `x-paystack-signature` (HMAC SHA512 hash of request body)
- **Security Check:** Computes `HMAC_SHA512(request.body, PAYSTACK_SECRET_KEY)` and compares using timing-safe comparison.
- **Idempotency Check:** Redis `SETNX idempotency:paystack:{reference} 1` with 24-hour expiration.
- **Payload Sample:**
```json
{
  "event": "charge.success",
  "data": {
    "id": 302948102,
    "reference": "HWG-TXN-20261110-84920",
    "amount": 5250000,
    "currency": "NGN",
    "channel": "card",
    "status": "success",
    "paid_at": "2026-11-10T03:32:00.000Z",
    "customer": {
      "email": "chidi.okonkwo@example.com",
      "phone": "+2348031234567"
    }
  }
}
```
- **Response `200 OK`:** Webhook acknowledged.

---

## 7. Returns, RMA & Refund Endpoints

### 7.1 Submit Return Request (RMA)
- **Method:** `POST`
- **URL:** `/returns`
- **Auth Required:** Yes (`REGISTERED_CUSTOMER`)
- **Request Body:**
```json
{
  "order_id": "ord-84920194-4910-4820-9481-984029104820",
  "items": [
    {
      "order_item_id": "oi-948201",
      "quantity": 1,
      "reason": "DEFECTIVE_MOTOR",
      "condition": "Original packaging with all 6 massage attachments intact"
    }
  ],
  "customer_notes": "Motor cuts off abruptly when applying moderate pressure after 30 seconds of use.",
  "proof_media_urls": [
    "https://storage.healthywayglobal.ng/returns/rma-video-proof-1.mp4",
    "https://storage.healthywayglobal.ng/returns/rma-photo-proof-2.jpg"
  ]
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "status_code": 201,
  "message": "Return request submitted. Support team will review within 24 hours.",
  "data": {
    "return_request_id": "rma-10492-3910",
    "status": "UNDER_REVIEW",
    "created_at": "2026-11-10T03:35:00Z"
  }
}
```

---

## 8. Admin & Inventory Management Endpoints

### 8.1 Inventory Stock Adjustment
- **Method:** `POST`
- **URL:** `/admin/inventory/adjust`
- **Auth Required:** Yes (`INVENTORY_MANAGER` or `ADMINISTRATOR`)
- **Request Body:**
```json
{
  "product_variant_id": "var-1111-aaaa",
  "adjustment_type": "REPLENISHMENT",
  "quantity_change": 50,
  "reason_code": "SUPPLIER_SHIPMENT_BATCH_2026_Q4",
  "notes": "Received 50 units in pristine condition from container shipment."
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "status_code": 200,
  "data": {
    "product_variant_id": "var-1111-aaaa",
    "previous_on_hand": 14,
    "quantity_changed": 50,
    "new_on_hand": 64,
    "quantity_reserved": 0,
    "available_stock": 64,
    "audit_transaction_id": "itx-9482019482"
  }
}
```
