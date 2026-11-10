from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from app.database import get_db
from app.models import (
    Order, OrderItem, ProductVariant, Inventory, InventoryTransaction,
    Shipment, ShipmentTrackingEvent, AuditLog, User, ReturnRequest
)
from app.schemas import (
    AdminMetricsResponse, OrderSummaryResponse, StockAdjustmentRequest,
    OrderStatusUpdateRequest
)
from app.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/v1/admin", tags=["Back-Office Administration & Operations"])

STAFF_ROLES = ["ADMIN", "SUPER_ADMIN", "INVENTORY_MANAGER", "FULFILMENT_MANAGER", "CATALOGUE_MANAGER"]

@router.get("/metrics", response_model=AdminMetricsResponse)
def get_admin_metrics(
    current_user: User = Depends(require_roles(STAFF_ROLES)),
    db: Session = Depends(get_db)
):
    # Total revenue from paid / active orders
    revenue_res = db.query(func.sum(Order.grand_total_ngn)).filter(
        Order.order_status.in_(["PAID", "PROCESSING", "DISPATCHED", "IN_TRANSIT", "DELIVERED"])
    ).scalar() or 0.0

    total_orders = db.query(Order).count()

    pending_dispatch = db.query(Order).filter(
        Order.order_status.in_(["PAID", "PROCESSING"])
    ).count()

    # Low stock items: where quantity_on_hand <= reorder_threshold
    low_stock_count = db.query(Inventory).filter(
        Inventory.quantity_on_hand <= Inventory.reorder_threshold
    ).count()

    recent_orders_db = db.query(Order).order_by(desc(Order.created_at)).limit(10).all()
    recent_orders = [
        OrderSummaryResponse(
            id=o.id,
            order_number=o.order_number,
            customer_name=o.customer_name,
            grand_total_ngn=o.grand_total_ngn,
            order_status=o.order_status,
            total_items=sum(item.quantity for item in o.items),
            created_at=o.created_at
        )
        for o in recent_orders_db
    ]

    # Pending return requests (FR-ADM-01)
    pending_returns = db.query(ReturnRequest).filter(ReturnRequest.status == "UNDER_REVIEW").count()
    aov = (revenue_res / total_orders) if total_orders > 0 else 0.0

    return AdminMetricsResponse(
        total_revenue_ngn=round(revenue_res, 2),
        total_orders_count=total_orders,
        pending_dispatch_count=pending_dispatch,
        low_stock_items_count=low_stock_count,
        average_order_value_ngn=round(aov, 2),
        pending_returns_count=pending_returns,
        recent_orders=recent_orders
    )

@router.get("/inventory", response_model=List[Dict[str, Any]])
def get_inventory_status(
    current_user: User = Depends(require_roles(STAFF_ROLES)),
    db: Session = Depends(get_db)
):
    variants = db.query(ProductVariant).all()
    result = []
    for v in variants:
        inv = v.inventory
        on_hand = inv.quantity_on_hand if inv else 0
        reserved = inv.quantity_reserved if inv else 0
        avail = max(0, on_hand - reserved)
        reorder = inv.reorder_threshold if inv else 5
        warehouse = inv.warehouse_location if inv else "Ikeja Main Warehouse"

        result.append({
            "variant_id": v.id,
            "sku": v.sku,
            "product_name": v.product.name if v.product else "N/A",
            "variant_name": v.variant_name,
            "price_ngn": v.price_ngn,
            "quantity_on_hand": on_hand,
            "quantity_reserved": reserved,
            "available_stock": avail,
            "reorder_threshold": reorder,
            "warehouse_location": warehouse,
            "is_low_stock": on_hand <= reorder
        })
    return result

@router.post("/inventory/adjust")
def adjust_inventory_stock(
    req: StockAdjustmentRequest,
    current_user: User = Depends(require_roles(["ADMIN", "SUPER_ADMIN", "INVENTORY_MANAGER"])),
    db: Session = Depends(get_db)
):
    variant = db.query(ProductVariant).filter(ProductVariant.id == req.product_variant_id).first()
    if not variant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product variant not found.")

    inv = variant.inventory
    if not inv:
        inv = Inventory(product_variant_id=variant.id, quantity_on_hand=0, quantity_reserved=0)
        db.add(inv)
        db.flush()

    prev_qty = inv.quantity_on_hand
    new_qty = prev_qty + req.quantity_changed
    if new_qty < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Adjustment would result in negative stock balance ({new_qty}). Current stock is {prev_qty}."
        )

    inv.quantity_on_hand = new_qty
    tx_type = "REPLENISHMENT" if req.quantity_changed > 0 else "MANUAL_ADJUSTMENT"

    tx = InventoryTransaction(
        inventory_id=inv.id,
        transaction_type=tx_type,
        quantity_changed=req.quantity_changed,
        balance_after=new_qty,
        reference_id=req.reason,
        notes=req.notes or f"Manual adjustment by {current_user.email}"
    )
    db.add(tx)

    # Immutable Audit Log
    db.add(AuditLog(
        user_id=current_user.id,
        action="INVENTORY_STOCK_MUTATION",
        entity_name="Inventory",
        entity_id=inv.id,
        details=f"Admin {current_user.email} adjusted SKU {variant.sku} by {req.quantity_changed:+d}. Balance: {prev_qty} -> {new_qty}. Reason: {req.reason}"
    ))

    db.commit()

    return {
        "success": True,
        "product_variant_id": variant.id,
        "sku": variant.sku,
        "previous_on_hand": prev_qty,
        "quantity_changed": req.quantity_changed,
        "new_on_hand": new_qty,
        "available_stock": max(0, new_qty - inv.quantity_reserved)
    }

@router.get("/orders", response_model=List[OrderSummaryResponse])
def get_all_orders_admin(
    order_status: Optional[str] = None,
    current_user: User = Depends(require_roles(STAFF_ROLES)),
    db: Session = Depends(get_db)
):
    query = db.query(Order)
    if order_status:
        query = query.filter(Order.order_status == order_status)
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

@router.put("/orders/{order_id}/status")
def update_order_status(
    order_id: str,
    update_in: OrderStatusUpdateRequest,
    current_user: User = Depends(require_roles(["ADMIN", "SUPER_ADMIN", "FULFILMENT_MANAGER"])),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter((Order.id == order_id) | (Order.order_number == order_id)).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    old_status = order.order_status
    order.order_status = update_in.order_status

    # If shipment exists, update shipment status and record tracking milestone
    if order.shipments:
        shipment = order.shipments[0]
        if update_in.order_status == "DISPATCHED":
            shipment.status = "IN_TRANSIT"
            shipment.dispatched_at = datetime.utcnow()
        elif update_in.order_status == "DELIVERED":
            shipment.status = "DELIVERED"

        status_code = update_in.tracking_status_code or f"STATUS_{update_in.order_status}"
        desc_text = update_in.tracking_description or f"Consignment transitioned to {update_in.order_status} by logistics operations."
        location_text = update_in.tracking_location or "Lagos Central Hub"

        db.add(ShipmentTrackingEvent(
            shipment_id=shipment.id,
            status_code=status_code,
            status_description=desc_text,
            location=location_text
        ))

    # Audit log
    db.add(AuditLog(
        user_id=current_user.id,
        action="ORDER_STATUS_TRANSITION",
        entity_name="Order",
        entity_id=order.id,
        details=f"Admin {current_user.email} updated order {order.order_number} from {old_status} to {update_in.order_status}. Notes: {update_in.notes or 'None'}"
    ))

    db.commit()

    return {
        "success": True,
        "order_number": order.order_number,
        "previous_status": old_status,
        "new_status": order.order_status
    }

@router.get("/audit-logs", response_model=List[Dict[str, Any]])
def get_audit_logs(
    limit: int = 50,
    current_user: User = Depends(require_roles(["ADMIN", "SUPER_ADMIN"])),
    db: Session = Depends(get_db)
):
    logs = db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(limit).all()
    return [
        {
            "id": l.id,
            "user_id": l.user_id,
            "action": l.action,
            "entity_name": l.entity_name,
            "entity_id": l.entity_id,
            "details": l.details,
            "ip_address": l.ip_address,
            "created_at": l.created_at.isoformat()
        }
        for l in logs
    ]

