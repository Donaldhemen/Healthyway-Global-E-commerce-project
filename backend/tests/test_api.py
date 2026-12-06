import unittest
import uuid
from starlette.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import ProductVariant, Inventory

client = TestClient(app)

class HealthyWayGlobalAPITestCase(unittest.TestCase):
    def setUp(self):
        self.session_token = f"test-session-{uuid.uuid4()}"

    def test_01_root_and_health(self):
        res = client.get("/")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "ONLINE")
        self.assertEqual(data["market"], "Nigeria (NGN / ₦)")

        health_res = client.get("/health")
        self.assertEqual(health_res.status_code, 200)
        self.assertEqual(health_res.json()["status"], "UP")
        self.assertEqual(health_res.json()["database"], "HEALTHY")

    def test_02_auth_register_and_login(self):
        unique_email = f"shopper_{uuid.uuid4().hex[:6]}@healthyway.ng"
        unique_phone = f"+23480{uuid.uuid4().int % 100000000:08d}"

        # Register
        reg_payload = {
            "email": unique_email,
            "phone_number": unique_phone,
            "password": "SecurePassword123",
            "first_name": "Ngozi",
            "last_name": "Eze"
        }
        reg_res = client.post("/api/v1/auth/register", json=reg_payload)
        self.assertEqual(reg_res.status_code, 201)
        token_data = reg_res.json()
        self.assertIn("access_token", token_data)
        token = token_data["access_token"]

        # Profile /me
        me_res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(me_res.status_code, 200)
        self.assertEqual(me_res.json()["email"], unique_email)

        # Login
        login_res = client.post("/api/v1/auth/login", json={
            "identifier": unique_email,
            "password": "SecurePassword123"
        })
        self.assertEqual(login_res.status_code, 200)

        # Address creation
        addr_res = client.post("/api/v1/auth/addresses", json={
            "recipient_name": "Ngozi Eze",
            "phone_number": unique_phone,
            "street_address": "Plot 12 Admiralty Way, Lekki",
            "city": "Lagos",
            "state": "Lagos",
            "lga": "Eti-Osa",
            "is_default": True
        }, headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(addr_res.status_code, 201)

    def test_03_catalog_and_discovery(self):
        # Categories
        cat_res = client.get("/api/v1/categories")
        self.assertEqual(cat_res.status_code, 200)
        cats = cat_res.json()
        self.assertGreater(len(cats), 0)

        # Brands
        brand_res = client.get("/api/v1/brands")
        self.assertEqual(brand_res.status_code, 200)
        brands = brand_res.json()
        self.assertGreater(len(brands), 0)

        # Products
        prod_res = client.get("/api/v1/products")
        self.assertEqual(prod_res.status_code, 200)
        prods = prod_res.json()
        self.assertGreater(len(prods), 0)
        first_prod = prods[0]

        # Search query
        search_res = client.get("/api/v1/products?q=massage")
        self.assertEqual(search_res.status_code, 200)
        self.assertGreater(len(search_res.json()), 0)

        # Product detail by slug
        detail_res = client.get(f"/api/v1/products/{first_prod['slug']}")
        self.assertEqual(detail_res.status_code, 200)
        detail_data = detail_res.json()
        self.assertEqual(detail_data["slug"], first_prod["slug"])
        self.assertIn("variants", detail_data)
        self.assertIn("specifications", detail_data)

        # Specification comparison
        comp_res = client.get(f"/api/v1/products/compare?ids={first_prod['id']}")
        self.assertEqual(comp_res.status_code, 200)
        self.assertEqual(len(comp_res.json()), 1)

        # Quiz recommendation
        quiz_res = client.get("/api/v1/quiz/recommendations?pain_point=desk_stiffness")
        self.assertEqual(quiz_res.status_code, 200)
        quiz_data = quiz_res.json()
        self.assertIn("recommended_products", quiz_data)

    def test_04_cart_operations(self):
        # Fetch any active variant
        prod_res = client.get("/api/v1/products")
        first_prod = prod_res.json()[0]
        detail_res = client.get(f"/api/v1/products/{first_prod['slug']}")
        variant = detail_res.json()["variants"][0]

        headers = {"X-Session-Token": self.session_token}

        # Empty cart initially
        cart_res = client.get("/api/v1/cart", headers=headers)
        self.assertEqual(cart_res.status_code, 200)
        self.assertEqual(cart_res.json()["total_items"], 0)

        # Add item
        add_res = client.post("/api/v1/cart/items", json={
            "product_variant_id": variant["id"],
            "quantity": 1
        }, headers=headers)
        self.assertEqual(add_res.status_code, 200)
        cart_data = add_res.json()
        self.assertEqual(cart_data["total_items"], 1)
        cart_item_id = cart_data["items"][0]["id"]

        # Update quantity
        upd_res = client.put(f"/api/v1/cart/items/{cart_item_id}", json={
            "quantity": 2
        }, headers=headers)
        self.assertEqual(upd_res.status_code, 200)
        self.assertEqual(upd_res.json()["total_items"], 2)

        # Delete item
        del_res = client.delete(f"/api/v1/cart/items/{cart_item_id}", headers=headers)
        self.assertEqual(del_res.status_code, 200)
        self.assertEqual(del_res.json()["total_items"], 0)

    def test_05_checkout_and_shipping_matrix(self):
        # Lagos standard shipping calculation
        ship_res = client.post("/api/v1/checkout/calculate-shipping", json={
            "state": "Lagos",
            "lga": "Ikeja",
            "total_weight_kg": 1.5
        })
        self.assertEqual(ship_res.status_code, 200)
        options = ship_res.json()["options"]
        self.assertTrue(any("GIG Logistics" in o["carrier_name"] for o in options))
        self.assertTrue(any("Kwik" in o["carrier_name"] for o in options))

        # Lagos Free Shipping for orders >= 250k NGN
        free_ship_res = client.post("/api/v1/checkout/calculate-shipping?subtotal=300000", json={
            "state": "Lagos",
            "lga": "Eti-Osa",
            "total_weight_kg": 2.0
        })
        self.assertEqual(free_ship_res.status_code, 200)
        self.assertTrue(free_ship_res.json()["is_free_shipping"])

        # Abuja / Interstate shipping
        abuja_res = client.post("/api/v1/checkout/calculate-shipping", json={
            "state": "Abuja FCT",
            "lga": "Municipal",
            "total_weight_kg": 3.0
        })
        self.assertEqual(abuja_res.status_code, 200)
        self.assertFalse(abuja_res.json()["is_free_shipping"])

        # Promo Code: RECOVERY10 (10% off)
        promo_res = client.post("/api/v1/checkout/apply-promo", json={
            "promo_code": "RECOVERY10",
            "subtotal_ngn": 50000.0
        })
        self.assertEqual(promo_res.status_code, 200)
        promo_data = promo_res.json()
        self.assertEqual(promo_data["discount_amount_ngn"], 5000.0)
        self.assertEqual(promo_data["new_subtotal_ngn"], 45000.0)

    def test_06_end_to_end_order_and_payment_flow(self):
        # 1. Add product to cart
        prod_res = client.get("/api/v1/products")
        variant = prod_res.json()[0]
        detail_res = client.get(f"/api/v1/products/{variant['slug']}")
        chosen_variant = detail_res.json()["variants"][0]

        headers = {"X-Session-Token": self.session_token}
        client.post("/api/v1/cart/items", json={
            "product_variant_id": chosen_variant["id"],
            "quantity": 1
        }, headers=headers)

        # 2. Initiate checkout
        checkout_res = client.post("/api/v1/checkout/initiate", json={
            "customer_name": "Tunde Bakare",
            "customer_email": "tunde.bakare@example.ng",
            "customer_phone": "+2348023456789",
            "shipping_street": "Plot 5 Victoria Island",
            "shipping_city": "Lagos",
            "shipping_state": "Lagos",
            "shipping_lga": "Eti-Osa",
            "shipping_carrier": "GIG Logistics",
            "promo_code": "RECOVERY10",
            "payment_channel": "CARD"
        }, headers=headers)

        self.assertEqual(checkout_res.status_code, 200)
        init_data = checkout_res.json()
        self.assertIn("payment_reference", init_data)
        self.assertIn("order_number", init_data)
        pay_ref = init_data["payment_reference"]
        order_num = init_data["order_number"]

        # 3. Verify Payment
        verify_res = client.post("/api/v1/payments/verify", json={
            "payment_reference": pay_ref
        })
        self.assertEqual(verify_res.status_code, 200)
        ver_data = verify_res.json()
        self.assertTrue(ver_data["success"])
        self.assertEqual(ver_data["order_status"], "PAID")
        self.assertIsNotNone(ver_data["waybill_number"])
        waybill_no = ver_data["waybill_number"]

        # 4. Public Shipment Tracking
        track_res = client.get(f"/api/v1/orders/track/{waybill_no}")
        self.assertEqual(track_res.status_code, 200)
        track_data = track_res.json()
        self.assertEqual(track_data["waybill_number"], waybill_no)
        self.assertGreater(len(track_data["events"]), 0)

        # 5. Order detail lookup
        order_res = client.get(f"/api/v1/orders/{order_num}")
        self.assertEqual(order_res.status_code, 200)
        ord_data = order_res.json()
        self.assertEqual(ord_data["order_status"], "PAID")
        self.assertEqual(len(ord_data["items"]), 1)

    def test_07_returns_and_admin_metrics(self):
        # Admin login
        admin_login = client.post("/api/v1/auth/login", json={
            "identifier": "admin@healthywayglobal.ng",
            "password": "AdminPassword@2026"
        })
        self.assertEqual(admin_login.status_code, 200)
        admin_token = admin_login.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        # Admin metrics
        metrics_res = client.get("/api/v1/admin/metrics", headers=admin_headers)
        self.assertEqual(metrics_res.status_code, 200)
        metrics = metrics_res.json()
        self.assertIn("total_revenue_ngn", metrics)
        self.assertIn("total_orders_count", metrics)

        # Admin inventory listing
        inv_res = client.get("/api/v1/admin/inventory", headers=admin_headers)
        self.assertEqual(inv_res.status_code, 200)
        inv_items = inv_res.json()
        self.assertGreater(len(inv_items), 0)
        first_variant_id = inv_items[0]["variant_id"]

        # Stock adjustment
        adj_res = client.post("/api/v1/admin/inventory/adjust", json={
            "product_variant_id": first_variant_id,
            "quantity_changed": 10,
            "reason": "RESTOCK_BATCH_2026_Q4",
            "notes": "Container shipment received at Ikeja warehouse"
        }, headers=admin_headers)
        self.assertEqual(adj_res.status_code, 200)
        adj_data = adj_res.json()
        self.assertTrue(adj_data["success"])

        # Audit logs check
        audit_res = client.get("/api/v1/admin/audit-logs", headers=admin_headers)
        self.assertEqual(audit_res.status_code, 200)
        self.assertGreater(len(audit_res.json()), 0)

    def test_08_invoice_picklist_and_reconciliation(self):
        # 1. Fetch any existing order
        admin_login = client.post("/api/v1/auth/login", json={
            "identifier": "admin@healthywayglobal.ng",
            "password": "AdminPassword@2026"
        })
        token = admin_login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        orders_res = client.get("/api/v1/orders", headers=headers)
        self.assertEqual(orders_res.status_code, 200)
        orders = orders_res.json()
        self.assertGreater(len(orders), 0)
        order_num = orders[0]["order_number"]

        # 2. Get Invoice (FR-CUST-01)
        inv_res = client.get(f"/api/v1/orders/{order_num}/invoice", headers=headers)
        self.assertEqual(inv_res.status_code, 200)
        inv_data = inv_res.json()
        self.assertIn("invoice_number", inv_data)
        self.assertEqual(inv_data["company_name"], "Healthy Way Global Limited")

        # 3. Get Warehouse Picklist (FR-ORD-03)
        pick_res = client.get(f"/api/v1/orders/{order_num}/picklist", headers=headers)
        self.assertEqual(pick_res.status_code, 200)
        pick_data = pick_res.json()
        self.assertIn("items", pick_data)
        self.assertGreater(len(pick_data["items"]), 0)
        self.assertIn("bin_location", pick_data["items"][0])

        # 4. Trigger Expired Reservation Reconciler (FR-INV-02)
        rec_res = client.post("/api/v1/checkout/reconcile-expired-reservations")
        self.assertEqual(rec_res.status_code, 200)
        self.assertTrue(rec_res.json()["success"])

        # 5. Wishlist toggle & fetch (FR-CUST-03)
        prod_res = client.get("/api/v1/products")
        first_p_id = prod_res.json()[0]["id"]
        wish_res = client.post(f"/api/v1/auth/wishlist/{first_p_id}", headers=headers)
        self.assertEqual(wish_res.status_code, 200)
        self.assertTrue(wish_res.json()["is_saved"])

        get_wish = client.get("/api/v1/auth/wishlist", headers=headers)
        self.assertEqual(get_wish.status_code, 200)
        self.assertGreater(len(get_wish.json()), 0)

        # 6. Verify OTP (FR-AUTH-03)
        otp_res = client.post("/api/v1/auth/verify-otp", json={
            "identifier": "admin@healthywayglobal.ng",
            "otp_code": "849201"
        })
        self.assertEqual(otp_res.status_code, 200)
        self.assertIn("access_token", otp_res.json())

    def test_09_returns_rma_lifecycle_and_order_status_progression(self):
        # Admin credentials
        admin_login = client.post("/api/v1/auth/login", json={
            "identifier": "admin@healthywayglobal.ng",
            "password": "AdminPassword@2026"
        })
        token = admin_login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Create a fresh order for RMA testing
        prod_res = client.get("/api/v1/products")
        variant_id = prod_res.json()[0]["id"]
        detail_res = client.get(f"/api/v1/products/{prod_res.json()[0]['slug']}")
        chosen_variant = detail_res.json()["variants"][0]

        cart_token = f"rma-test-session-{uuid.uuid4()}"
        client.post("/api/v1/cart/items", json={
            "product_variant_id": chosen_variant["id"],
            "quantity": 1
        }, headers={"X-Session-Token": cart_token})

        checkout_res = client.post("/api/v1/checkout/initiate", json={
            "customer_name": "Chioma Obi",
            "customer_email": "chioma.obi@example.ng",
            "customer_phone": "+2348098765432",
            "shipping_street": "15 Marina Road",
            "shipping_city": "Lagos",
            "shipping_state": "Lagos",
            "shipping_lga": "Lagos Island",
            "payment_channel": "BANK_TRANSFER"
        }, headers={"X-Session-Token": cart_token})
        self.assertEqual(checkout_res.status_code, 200)
        order_num = checkout_res.json()["order_number"]
        pay_ref = checkout_res.json()["payment_reference"]

        # Confirm payment
        client.post("/api/v1/payments/verify", json={"payment_reference": pay_ref})

        # 2. Update order status to DISPATCHED and DELIVERED via Admin API
        disp_res = client.put(f"/api/v1/admin/orders/{order_num}/status", json={
            "order_status": "DISPATCHED",
            "notes": "Consignment dispatched via GIG Logistics van",
            "tracking_status_code": "OUT_FOR_DELIVERY",
            "tracking_description": "Courier en route to recipient address",
            "tracking_location": "Victoria Island Delivery Hub"
        }, headers=headers)
        self.assertEqual(disp_res.status_code, 200)
        self.assertEqual(disp_res.json()["new_status"], "DISPATCHED")

        deliv_res = client.put(f"/api/v1/admin/orders/{order_num}/status", json={
            "order_status": "DELIVERED",
            "notes": "Customer signed delivery manifest",
            "tracking_status_code": "DELIVERED",
            "tracking_description": "Delivered successfully to customer",
            "tracking_location": "Customer Residence, Marina"
        }, headers=headers)
        self.assertEqual(deliv_res.status_code, 200)
        self.assertEqual(deliv_res.json()["new_status"], "DELIVERED")

        # 3. File Return Request (FR-RET-01, FR-RET-02)
        rma_res = client.post("/api/v1/returns", json={
            "order_id": order_num,
            "reason": "MALFUNCTION_DEFECT",
            "customer_notes": "Unit does not power on after unboxing. Uploaded diagnostic video.",
            "proof_media_url": "https://storage.healthywayglobal.ng/proofs/unboxing_defect_01.mp4"
        }, headers=headers)
        self.assertEqual(rma_res.status_code, 201)
        rma_data = rma_res.json()
        self.assertEqual(rma_data["status"], "UNDER_REVIEW")
        rma_id = rma_data["id"]

        # List returns
        list_rma = client.get("/api/v1/returns", headers=headers)
        self.assertEqual(list_rma.status_code, 200)
        self.assertTrue(any(r["id"] == rma_id for r in list_rma.json()))

        # 4. Admin RMA Sign-Off & Refund Approval (FR-RET-03, FR-RET-04)
        decision_res = client.post(f"/api/v1/returns/{rma_id}/decision", json={
            "decision": "REFUNDED",
            "admin_notes": "Technical inspection completed at Ikeja center. Factory power board defect confirmed. Refund approved."
        }, headers=headers)
        self.assertEqual(decision_res.status_code, 200)
        self.assertEqual(decision_res.json()["status"], "REFUNDED")

        # Check order status is now REFUNDED
        updated_order = client.get(f"/api/v1/orders/{order_num}", headers=headers).json()
        self.assertEqual(updated_order["order_status"], "REFUNDED")

    def test_10_reviews_and_brute_force_lockout(self):
        # 1. Product review submission (FR-CUST-04)
        prod_res = client.get("/api/v1/products")
        first_prod = prod_res.json()[0]
        prod_id = first_prod["id"]
        prod_slug = first_prod["slug"]

        rev_res = client.post(f"/api/v1/products/{prod_id}/reviews", json={
            "rating": 5,
            "title": "Outstanding lumbar therapy!",
            "comment": "Eliminated my lower back spasms after 10 days of daily sessions."
        })
        self.assertEqual(rev_res.status_code, 201)
        self.assertEqual(rev_res.json()["rating"], 5)

        # Verify review appears in product detail
        detail_res = client.get(f"/api/v1/products/{prod_slug}")
        self.assertEqual(detail_res.status_code, 200)
        reviews = detail_res.json()["reviews"]
        self.assertTrue(any(r["title"] == "Outstanding lumbar therapy!" for r in reviews))

        # 2. Brute-force account lockout test (FR-AUTH-06)
        lockout_email = f"brute_victim_{uuid.uuid4().hex[:6]}@healthyway.ng"
        reg_res = client.post("/api/v1/auth/register", json={
            "email": lockout_email,
            "phone_number": f"+23480{uuid.uuid4().int % 100000000:08d}",
            "password": "ValidPassword@2026",
            "first_name": "Security",
            "last_name": "Tester"
        })
        self.assertEqual(reg_res.status_code, 201)

        # Attempt 4 failed logins -> should return 401
        for i in range(4):
            fail_res = client.post("/api/v1/auth/login", json={
                "identifier": lockout_email,
                "password": "WrongPassword123"
            })
            self.assertEqual(fail_res.status_code, 401)

        # 5th attempt -> triggers 429 Too Many Requests (15-minute lockout)
        fifth_res = client.post("/api/v1/auth/login", json={
            "identifier": lockout_email,
            "password": "WrongPassword123"
        })
        self.assertEqual(fifth_res.status_code, 429)
        self.assertIn("locked", fifth_res.json()["detail"].lower())

        # 6th attempt (even with CORRECT password) should remain locked (429)
        locked_res = client.post("/api/v1/auth/login", json={
            "identifier": lockout_email,
            "password": "ValidPassword@2026"
        })
        self.assertEqual(locked_res.status_code, 429)
        self.assertIn("locked", locked_res.json()["detail"].lower())

if __name__ == "__main__":
    unittest.main()

