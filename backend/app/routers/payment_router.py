import hmac
import hashlib
import json
import random
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import (
    Order, OrderItem, Payment, Inventory, InventoryTransaction,
    Shipment, ShipmentTrackingEvent
)
from app.schemas import PaymentVerifyRequest, PaymentVerifyResponse

router = APIRouter(prefix="/api/v1/payments", tags=["Payment Processing & Gateways"])

def process_successful_payment(payment: Payment, db: Session) -> str:
    order = payment.order
    if not order:
        return ""

    payment.status = "SUCCESSFUL"
    payment.verified_at = datetime.utcnow()
    order.order_status = "PAID"

    # Commit Inventory deduction
    for item in order.items:
        v = item.variant
        if v and v.inventory:
            inv = v.inventory
            # Release reservation & deduct actual stock
            inv.quantity_reserved = max(0, inv.quantity_reserved - item.quantity)
            inv.quantity_on_hand = max(0, inv.quantity_on_hand - item.quantity)
            
            db.add(InventoryTransaction(
                inventory_id=inv.id,
                transaction_type="DEDUCTION_FULFILLMENT",
                quantity_changed=-item.quantity,
                balance_after=inv.quantity_on_hand,
                reference_id=order.order_number,
                notes=f"Order {order.order_number} confirmed paid via Paystack"
            ))

    # Auto-generate GIG Logistics Waybill & initial tracking event
    existing_shipment = db.query(Shipment).filter(Shipment.order_id == order.id).first()
    waybill_no = ""
    if not existing_shipment:
        date_str = datetime.utcnow().strftime("%Y%m%d")
        rand_suffix = random.randint(100000, 999999)
        waybill_no = f"GIGL-LOS-{date_str}-{rand_suffix}"

        shipment = Shipment(
            order_id=order.id,
            courier_name="GIG Logistics",
            waybill_number=waybill_no,
            tracking_url=f"https://track.healthywayglobal.ng/{waybill_no}",
            status="READY_FOR_PICKUP",
            estimated_delivery_date="1 - 2 Business Days" if order.shipping_state.strip().title() == "Lagos" else "2 - 4 Business Days"
        )
        db.add(shipment)
        db.flush()

        # Initial tracking event
        db.add(ShipmentTrackingEvent(
            shipment_id=shipment.id,
            status_code="CONFIRMED_PICKLIST_GENERATED",
            status_description="Payment confirmed. Warehouse picklist generated with barcode tags.",
            location="Ikeja Main Warehouse, Lagos"
        ))
    else:
        waybill_no = existing_shipment.waybill_number

    db.commit()
    return waybill_no

@router.post("/verify", response_model=PaymentVerifyResponse)
def verify_payment(req: PaymentVerifyRequest, db: Session = Depends(get_db)):
    payment = db.query(Payment).filter(Payment.payment_reference == req.payment_reference).first()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Payment reference '{req.payment_reference}' not found."
        )

    order = payment.order
    if not order:
        raise HTTPException(status_code=400, detail="Associated order not found.")

    if payment.status == "SUCCESSFUL":
        shipment = db.query(Shipment).filter(Shipment.order_id == order.id).first()
        return PaymentVerifyResponse(
            success=True,
            message="Payment already verified and confirmed.",
            order_number=order.order_number,
            order_status=order.order_status,
            amount_paid_ngn=payment.amount_ngn,
            waybill_number=shipment.waybill_number if shipment else None
        )

    # Process and confirm payment
    waybill = process_successful_payment(payment, db)

    return PaymentVerifyResponse(
        success=True,
        message="Payment verified successfully. Order confirmed and dispatched for warehouse packing.",
        order_number=order.order_number,
        order_status=order.order_status,
        amount_paid_ngn=payment.amount_ngn,
        waybill_number=waybill
    )

@router.post("/webhooks/paystack")
async def paystack_webhook(
    request: Request,
    x_paystack_signature: Optional[str] = Header(None, alias="x-paystack-signature"),
    db: Session = Depends(get_db)
):
    body_bytes = await request.body()

    # Validate HMAC signature if provided
    if x_paystack_signature and settings.ENVIRONMENT == "production":
        expected_sig = hmac.new(
            settings.PAYSTACK_SECRET_KEY.encode("utf-8"),
            body_bytes,
            hashlib.sha512
        ).hexdigest()
        if not hmac.compare_digest(expected_sig, x_paystack_signature):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid HMAC signature.")

    try:
        payload = json.loads(body_bytes.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed JSON webhook payload.")

    event = payload.get("event")
    data = payload.get("data", {})

    if event == "charge.success":
        ref = data.get("reference")
        if ref:
            payment = db.query(Payment).filter(Payment.payment_reference == ref).first()
            if payment and payment.status != "SUCCESSFUL":
                process_successful_payment(payment, db)

    return {"status": "success", "message": "Paystack webhook processed."}

