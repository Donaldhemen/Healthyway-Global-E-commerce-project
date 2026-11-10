import uuid
import random
from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import (
    Cart, CartItem, ProductVariant, Inventory, InventoryTransaction,
    Order, OrderItem, Payment, Promotion, User
)
from app.schemas import (
    CalculateShippingRequest, ShippingOption, ShippingCalculationResponse,
    ApplyPromoRequest, PromoResponse, CheckoutInitiateRequest, PaymentInitResponse
)
from app.auth import get_optional_current_user

router = APIRouter(prefix="/api/v1/checkout", tags=["Checkout & Shipping"])

def reconcile_expired_reservations(db: Session) -> int:
    cutoff = datetime.utcnow() - timedelta(minutes=settings.STOCK_RESERVATION_MINUTES)
    expired_orders = db.query(Order).filter(
        Order.order_status == "PENDING_PAYMENT",
        Order.created_at < cutoff
    ).all()
    reconciled_count = 0

    for ord in expired_orders:
        for item in ord.items:
            v = item.variant
            if v and v.inventory:
                inv = v.inventory
                inv.quantity_reserved = max(0, inv.quantity_reserved - item.quantity)
                db.add(InventoryTransaction(
                    inventory_id=inv.id,
                    transaction_type="RESERVATION_EXPIRED",
                    quantity_changed=-item.quantity,
                    balance_after=inv.quantity_on_hand,
                    reference_id=ord.order_number,
                    notes=f"15-minute checkout lock timeout for order {ord.order_number}"
                ))
        ord.order_status = "CANCELLED_EXPIRED"
        reconciled_count += 1

    if reconciled_count > 0:
        db.commit()

    return reconciled_count

@router.post("/reconcile-expired-reservations")
def trigger_reconcile_reservations(db: Session = Depends(get_db)):
    count = reconcile_expired_reservations(db)
    return {
        "success": True,
        "reconciled_orders_count": count,
        "message": f"Successfully released stock locks for {count} expired checkout sessions."
    }

def compute_shipping_matrix(state: str, lga: str, weight_kg: float, subtotal_ngn: float = 0.0):
    state_normalized = state.strip().title()
    options: List[ShippingOption] = []
    is_free = False

    # Check Lagos free shipping rule (BR-03)
    if state_normalized == "Lagos" and subtotal_ngn >= settings.FREE_SHIPPING_THRESHOLD_LAGOS:
        is_free = True
        options.append(
            ShippingOption(
                carrier_code="GIGL_FREE",
                carrier_name="GIG Logistics Free Standard (Orders ₦250k+)",
                rate_ngn=0.0,
                estimated_delivery="1 - 2 Business Days"
            )
        )
        options.append(
            ShippingOption(
                carrier_code="KWIK_EXPRESS",
                carrier_name="Kwik Same-Day Courier (Lagos Express)",
                rate_ngn=4500.0,
                estimated_delivery="Same Day (Orders before 12pm)"
            )
        )
        return is_free, options

    extra_kg = max(0.0, weight_kg - 2.0)

    if state_normalized == "Lagos":
        gigl_rate = 2500.0 + (extra_kg * 500.0)
        options.append(
            ShippingOption(
                carrier_code="GIGL_STD",
                carrier_name="GIG Logistics Express",
                rate_ngn=round(gigl_rate, 2),
                estimated_delivery="1 - 2 Business Days"
            )
        )
        options.append(
            ShippingOption(
                carrier_code="KWIK_EXPRESS",
                carrier_name="Kwik Same-Day Courier (Lagos)",
                rate_ngn=4500.0,
                estimated_delivery="Same Day (Orders before 12pm)"
            )
        )
    elif state_normalized in ["Abuja", "Abuja Fct", "Fct", "Rivers", "Oyo", "Ogun"]:
        gigl_rate = 4500.0 + (extra_kg * 800.0)
        options.append(
            ShippingOption(
                carrier_code="GIGL_REGIONAL",
                carrier_name="GIG Logistics Regional Express",
                rate_ngn=round(gigl_rate, 2),
                estimated_delivery="2 - 3 Business Days"
            )
        )
    else:
        # Nationwide standard
        gigl_rate = 6000.0 + (extra_kg * 900.0)
        options.append(
            ShippingOption(
                carrier_code="GIGL_INTERSTATE",
                carrier_name="GIG Logistics Nationwide",
                rate_ngn=round(gigl_rate, 2),
                estimated_delivery="3 - 5 Business Days"
            )
        )

    return is_free, options

@router.post("/calculate-shipping", response_model=ShippingCalculationResponse)
def calculate_shipping(
    req: CalculateShippingRequest,
    subtotal: Optional[float] = 0.0,
    db: Session = Depends(get_db)
):
    is_free, options = compute_shipping_matrix(req.state, req.lga, req.total_weight_kg, subtotal or 0.0)
    return ShippingCalculationResponse(
        state=req.state,
        lga=req.lga,
        total_weight_kg=req.total_weight_kg,
        is_free_shipping=is_free,
        options=options
    )

@router.post("/apply-promo", response_model=PromoResponse)
def apply_promo(req: ApplyPromoRequest, db: Session = Depends(get_db)):
    code = req.promo_code.strip().upper()
    promo = db.query(Promotion).filter(Promotion.promo_code == code, Promotion.is_active == True).first()

    if not promo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Promo code '{code}' is invalid or expired."
        )

    if promo.usage_count >= promo.usage_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Promo code '{code}' has reached its maximum redemption limit."
        )

    if req.subtotal_ngn < promo.min_order_value_ngn:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Promo code '{code}' requires a minimum spend of ₦{promo.min_order_value_ngn:,.2f}."
        )

    if promo.discount_type == "PERCENTAGE":
        discount = req.subtotal_ngn * (promo.discount_value / 100.0)
    else:
        discount = promo.discount_value

    discount = min(discount, req.subtotal_ngn)
    new_subtotal = max(0.0, req.subtotal_ngn - discount)

    return PromoResponse(
        promo_code=promo.promo_code,
        discount_type=promo.discount_type,
        discount_value=promo.discount_value,
        discount_amount_ngn=round(discount, 2),
        new_subtotal_ngn=round(new_subtotal, 2)
    )

@router.post("/initiate", response_model=PaymentInitResponse)
def initiate_checkout(
    req: CheckoutInitiateRequest,
    x_session_token: Optional[str] = Header(None, alias="X-Session-Token"),
    session_token: Optional[str] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    # Auto-release any expired 15-minute stock reservations (FR-INV-02)
    reconcile_expired_reservations(db)

    token = x_session_token or session_token
    # Locate user or guest cart
    cart = None
    if current_user:
        cart = db.query(Cart).filter(Cart.user_id == current_user.id).first()
    if not cart and token:
        cart = db.query(Cart).filter(Cart.session_token == token).first()

    if not cart or not cart.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your shopping cart is empty. Add wellness products before checkout."
        )

    # Calculate subtotal and total weight
    subtotal = 0.0
    total_weight = 0.0
    for ci in cart.items:
        v = ci.variant
        if not v or not v.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"An item in your cart is no longer active."
            )
        subtotal += ci.quantity * ci.unit_price_snapshot
        total_weight += (v.weight_kg or 1.0) * ci.quantity

    # 15-Minute Inventory Lock & Validation
    for ci in cart.items:
        v = ci.variant
        avail = v.inventory.available_quantity if v.inventory else 0
        if avail < ci.quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Insufficient stock for '{v.variant_name}'. Only {avail} units available."
            )

    # Calculate shipping
    is_free, shipping_opts = compute_shipping_matrix(req.shipping_state, req.shipping_lga, total_weight, subtotal)
    delivery_fee = 0.0
    if not is_free and shipping_opts:
        # Match carrier or pick first
        matched = next((o for o in shipping_opts if req.shipping_carrier in o.carrier_name), shipping_opts[0])
        delivery_fee = matched.rate_ngn

    # Apply promo discount if present
    discount_amount = 0.0
    promo_code_applied = None
    if req.promo_code:
        code = req.promo_code.strip().upper()
        promo = db.query(Promotion).filter(Promotion.promo_code == code, Promotion.is_active == True).first()
        if promo and promo.usage_count < promo.usage_limit and subtotal >= promo.min_order_value_ngn:
            if promo.discount_type == "PERCENTAGE":
                discount_amount = subtotal * (promo.discount_value / 100.0)
            else:
                discount_amount = promo.discount_value
            discount_amount = min(discount_amount, subtotal)
            promo_code_applied = promo.promo_code
            promo.usage_count += 1

    grand_total = max(0.0, subtotal - discount_amount + delivery_fee)

    # Generate Order Number
    date_str = datetime.utcnow().strftime("%Y%m%d")
    random_suffix = random.randint(10000, 99999)
    order_num = f"HWG-ORD-{date_str}-{random_suffix}"

    # Lock stock (quantity_reserved += quantity) & create inventory transactions
    for ci in cart.items:
        inv = ci.variant.inventory
        inv.quantity_reserved += ci.quantity
        inv_tx = InventoryTransaction(
            inventory_id=inv.id,
            transaction_type="RESERVATION",
            quantity_changed=ci.quantity,
            balance_after=inv.quantity_on_hand,
            reference_id=order_num,
            notes=f"15-min stock lock for order {order_num}"
        )
        db.add(inv_tx)

    # Create Order
    new_order = Order(
        order_number=order_num,
        user_id=current_user.id if current_user else None,
        customer_name=req.customer_name,
        customer_email=req.customer_email,
        customer_phone=req.customer_phone,
        shipping_street=req.shipping_street,
        shipping_city=req.shipping_city,
        shipping_state=req.shipping_state,
        shipping_lga=req.shipping_lga,
        subtotal_ngn=round(subtotal, 2),
        delivery_fee_ngn=round(delivery_fee, 2),
        discount_total_ngn=round(discount_amount, 2),
        grand_total_ngn=round(grand_total, 2),
        promo_code=promo_code_applied,
        order_status="PENDING_PAYMENT",
        customer_notes=req.customer_notes
    )
    db.add(new_order)
    db.flush()

    # Create Order Items
    for ci in cart.items:
        v = ci.variant
        p = v.product
        img_url = ""
        if p and p.images:
            sorted_imgs = sorted(p.images, key=lambda x: (not x.is_primary, x.display_order))
            img_url = sorted_imgs[0].image_url

        order_item = OrderItem(
            order_id=new_order.id,
            product_variant_id=v.id,
            product_name_snapshot=p.name if p else "Product",
            variant_name_snapshot=v.variant_name,
            sku_snapshot=v.sku,
            unit_price_ngn=ci.unit_price_snapshot,
            quantity=ci.quantity,
            line_total_ngn=round(ci.quantity * ci.unit_price_snapshot, 2),
            image_url_snapshot=img_url
        )
        db.add(order_item)

    # Generate Payment reference
    pay_ref = f"HWG-TXN-{date_str}-{random.randint(100000, 999999)}"
    payment = Payment(
        order_id=new_order.id,
        payment_reference=pay_ref,
        gateway_provider="PAYSTACK",
        payment_channel=req.payment_channel or "CARD",
        amount_ngn=round(grand_total, 2),
        status="INITIALIZED"
    )
    db.add(payment)

    # Clear Cart items now that order is generated
    for ci in list(cart.items):
        db.delete(ci)

    db.commit()

    return PaymentInitResponse(
        order_id=new_order.id,
        order_number=new_order.order_number,
        payment_reference=pay_ref,
        amount_ngn=round(grand_total, 2),
        authorization_url=f"https://checkout.paystack.com/pay/{pay_ref}",
        public_key=settings.PAYSTACK_PUBLIC_KEY
    )

