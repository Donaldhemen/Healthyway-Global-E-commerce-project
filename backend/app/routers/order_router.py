from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database import get_db
from app.models import Order, OrderItem, Payment, Shipment, ShipmentTrackingEvent, User
from app.schemas import (
    OrderSummaryResponse, OrderDetailResponse, PublicTrackingResponse,
    TrackingEventSchema, PicklistResponse, PicklistItem, InvoiceResponse, InvoiceItem
)
from app.auth import get_current_user, get_optional_current_user

router = APIRouter(prefix="/api/v1/orders", tags=["Order Orchestration & Tracking"])

def serialize_order_detail(order: Order) -> OrderDetailResponse:
    items_data = []
    for item in order.items:
        items_data.append({
            "id": item.id,
            "product_variant_id": item.product_variant_id,
            "product_name": item.product_name_snapshot,
            "variant_name": item.variant_name_snapshot,
            "sku": item.sku_snapshot,
            "unit_price_ngn": item.unit_price_ngn,
            "quantity": item.quantity,
            "line_total_ngn": item.line_total_ngn,
            "image_url": item.image_url_snapshot or ""
        })

    payment_info = None
    if order.payments:
        p = order.payments[0]
        payment_info = {
            "id": p.id,
            "reference": p.payment_reference,
            "provider": p.gateway_provider,
            "channel": p.payment_channel,
            "amount_ngn": p.amount_ngn,
            "status": p.status,
            "verified_at": p.verified_at.isoformat() if p.verified_at else None
        }

    shipment_info = None
    if order.shipments:
        s = order.shipments[0]
        events_data = [
            {
                "status_code": ev.status_code,
                "status_description": ev.status_description,
                "location": ev.location,
                "event_timestamp": ev.event_timestamp.isoformat()
            }
            for ev in sorted(s.tracking_events, key=lambda x: x.event_timestamp)
        ]
        shipment_info = {
            "id": s.id,
            "courier_name": s.courier_name,
            "waybill_number": s.waybill_number,
            "tracking_url": s.tracking_url,
            "status": s.status,
            "dispatched_at": s.dispatched_at.isoformat() if s.dispatched_at else None,
            "estimated_delivery_date": s.estimated_delivery_date,
            "events": events_data
        }

    return OrderDetailResponse(
        id=order.id,
        order_number=order.order_number,
        customer_name=order.customer_name,
        customer_email=order.customer_email,
        customer_phone=order.customer_phone,
        shipping_street=order.shipping_street,
        shipping_city=order.shipping_city,
        shipping_state=order.shipping_state,
        shipping_lga=order.shipping_lga,
        subtotal_ngn=order.subtotal_ngn,
        delivery_fee_ngn=order.delivery_fee_ngn,
        discount_total_ngn=order.discount_total_ngn,
        grand_total_ngn=order.grand_total_ngn,
        promo_code=order.promo_code,
        order_status=order.order_status,
        created_at=order.created_at,
        items=items_data,
        payment=payment_info,
        shipment=shipment_info
    )

@router.get("", response_model=List[OrderSummaryResponse])
def list_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Order)
    # If not staff, filter by user_id
    if current_user.role not in ["ADMIN", "SUPER_ADMIN", "FULFILMENT_MANAGER", "CUSTOMER_SUPPORT"]:
        query = query.filter(Order.user_id == current_user.id)

    orders = query.order_by(desc(Order.created_at)).all()
    return [
        OrderSummaryResponse(
            id=o.id,
            order_number=o.order_number,
            customer_name=o.customer_name,
            grand_total_ngn=o.grand_total_ngn,
            order_status=o.order_status,
            total_items=sum(item.quantity for item in o.items),
            created_at=o.created_at
        )
        for o in orders
    ]

@router.get("/track/{reference}", response_model=PublicTrackingResponse)
def track_shipment(reference: str, db: Session = Depends(get_db)):
    ref = reference.strip()
    # Check by waybill number or order number
    shipment = db.query(Shipment).filter(Shipment.waybill_number == ref).first()
    order = None
    if not shipment:
        order = db.query(Order).filter(Order.order_number == ref).first()
        if order and order.shipments:
            shipment = order.shipments[0]

    if not shipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Tracking reference '{ref}' not found."
        )

    parent_order = shipment.order or order
    ord_number = parent_order.order_number if parent_order else "N/A"

    events = [
        TrackingEventSchema(
            status_code=ev.status_code,
            status_description=ev.status_description,
            location=ev.location,
            event_timestamp=ev.event_timestamp
        )
        for ev in sorted(shipment.tracking_events, key=lambda x: x.event_timestamp)
    ]

    return PublicTrackingResponse(
        order_number=ord_number,
        courier_name=shipment.courier_name,
        waybill_number=shipment.waybill_number,
        status=shipment.status,
        estimated_delivery_date=shipment.estimated_delivery_date,
        dispatched_at=shipment.dispatched_at,
        events=events
    )

@router.get("/{identifier}", response_model=OrderDetailResponse)
def get_order_by_identifier(
    identifier: str,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    ident = identifier.strip()
    order = db.query(Order).filter(
        (Order.order_number == ident) | (Order.id == ident)
    ).first()

    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    # Check permission if user is logged in
    if current_user and current_user.role not in ["ADMIN", "SUPER_ADMIN", "FULFILMENT_MANAGER", "CUSTOMER_SUPPORT"]:
        if order.user_id and order.user_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this order.")

    return serialize_order_detail(order)

@router.get("/{identifier}/invoice", response_model=InvoiceResponse)
def get_order_invoice(
    identifier: str,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    ident = identifier.strip()
    order = db.query(Order).filter(
        (Order.order_number == ident) | (Order.id == ident)
    ).first()

    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    if current_user and current_user.role not in ["ADMIN", "SUPER_ADMIN", "FULFILMENT_MANAGER", "CUSTOMER_SUPPORT"]:
        if order.user_id and order.user_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    invoice_items = [
        InvoiceItem(
            sku=item.sku_snapshot,
            description=f"{item.product_name_snapshot} ({item.variant_name_snapshot})",
            quantity=item.quantity,
            unit_price_ngn=item.unit_price_ngn,
            line_total_ngn=item.line_total_ngn
        )
        for item in order.items
    ]

    payment = order.payments[0] if order.payments else None
    shipment = order.shipments[0] if order.shipments else None

    return InvoiceResponse(
        invoice_number=f"INV-{order.order_number.replace('HWG-ORD-', '')}",
        order_number=order.order_number,
        invoice_date=order.created_at,
        customer_name=order.customer_name,
        customer_email=order.customer_email,
        customer_phone=order.customer_phone,
        shipping_address=f"{order.shipping_street}, {order.shipping_lga}, {order.shipping_city}, {order.shipping_state} State, Nigeria",
        items=invoice_items,
        subtotal_ngn=order.subtotal_ngn,
        delivery_fee_ngn=order.delivery_fee_ngn,
        discount_total_ngn=order.discount_total_ngn,
        grand_total_ngn=order.grand_total_ngn,
        payment_reference=payment.payment_reference if payment else None,
        payment_status=payment.status if payment else "PENDING",
        waybill_number=shipment.waybill_number if shipment else None
    )

@router.get("/{identifier}/picklist", response_model=PicklistResponse)
def get_order_picklist(
    identifier: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ident = identifier.strip()
    order = db.query(Order).filter(
        (Order.order_number == ident) | (Order.id == ident)
    ).first()

    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    items_list = []
    for item in order.items:
        v = item.variant
        warehouse_loc = v.inventory.warehouse_location if v and v.inventory else "Ikeja Main Warehouse"
        # Deterministic bin location
        bin_loc = f"{warehouse_loc} - Zone B, Shelf {abs(hash(item.sku_snapshot)) % 20 + 1:02d}"
        items_list.append(PicklistItem(
            sku=item.sku_snapshot,
            product_name=item.product_name_snapshot,
            variant_name=item.variant_name_snapshot,
            bin_location=bin_loc,
            quantity=item.quantity,
            unit_price_ngn=item.unit_price_ngn
        ))

    shipment = order.shipments[0] if order.shipments else None

    return PicklistResponse(
        order_number=order.order_number,
        customer_name=order.customer_name,
        shipping_destination=f"{order.shipping_city}, {order.shipping_state}",
        courier_name=shipment.courier_name if shipment else "GIG Logistics",
        waybill_number=shipment.waybill_number if shipment else None,
        created_at=order.created_at,
        items=items_list
    )

