from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database import get_db
from app.config import settings
from app.models import ReturnRequest, Order, User, AuditLog
from app.schemas import (
    ReturnRequestCreate, ReturnRequestResponse, ReturnDecisionRequest
)
from app.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/v1/returns", tags=["Returns, RMA & Warranty"])

@router.post("", response_model=ReturnRequestResponse, status_code=status.HTTP_201_CREATED)
def submit_return_request(
    req: ReturnRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(
        (Order.id == req.order_id) | (Order.order_number == req.order_id)
    ).first()

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found for return request."
        )

    # Enforce customer ownership if not admin
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"] and order.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only submit return requests for your own orders."
        )

    # 7-Day return policy cutoff check
    order_age = datetime.utcnow() - order.created_at
    if order_age > timedelta(days=settings.RETURN_WINDOW_DAYS):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Return window expired. Healthy Way Global accepts returns within {settings.RETURN_WINDOW_DAYS} days of delivery."
        )

    # Check if a return request already exists
    existing = db.query(ReturnRequest).filter(ReturnRequest.order_id == order.id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A return request has already been filed for this order."
        )

    new_return = ReturnRequest(
        order_id=order.id,
        user_id=current_user.id,
        status="UNDER_REVIEW",
        reason=req.reason,
        customer_notes=req.customer_notes,
        proof_media_url=req.proof_media_url
    )
    db.add(new_return)
    db.commit()
    db.refresh(new_return)

    return ReturnRequestResponse(
        id=new_return.id,
        order_id=order.id,
        order_number=order.order_number,
        status=new_return.status,
        reason=new_return.reason,
        customer_notes=new_return.customer_notes,
        proof_media_url=new_return.proof_media_url,
        admin_notes=new_return.admin_notes,
        requested_at=new_return.requested_at
    )

@router.get("", response_model=List[ReturnRequestResponse])
def list_return_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(ReturnRequest)
    if current_user.role not in ["ADMIN", "SUPER_ADMIN", "CUSTOMER_SUPPORT"]:
        query = query.filter(ReturnRequest.user_id == current_user.id)

    returns = query.order_by(desc(ReturnRequest.requested_at)).all()
    return [
        ReturnRequestResponse(
            id=r.id,
            order_id=r.order_id,
            order_number=r.order.order_number if r.order else "N/A",
            status=r.status,
            reason=r.reason,
            customer_notes=r.customer_notes,
            proof_media_url=r.proof_media_url,
            admin_notes=r.admin_notes,
            requested_at=r.requested_at
        )
        for r in returns
    ]

@router.post("/{return_id}/decision", response_model=ReturnRequestResponse)
def review_return_decision(
    return_id: str,
    decision_in: ReturnDecisionRequest,
    current_user: User = Depends(require_roles(["ADMIN", "SUPER_ADMIN", "CUSTOMER_SUPPORT", "FULFILMENT_MANAGER"])),
    db: Session = Depends(get_db)
):
    rma = db.query(ReturnRequest).filter(ReturnRequest.id == return_id).first()
    if not rma:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Return request not found.")

    rma.status = decision_in.decision
    if decision_in.admin_notes:
        rma.admin_notes = decision_in.admin_notes

    # If refunded, update order status
    if decision_in.decision == "REFUNDED" and rma.order:
        rma.order.order_status = "REFUNDED"

    # Audit log
    db.add(AuditLog(
        user_id=current_user.id,
        action=f"RMA_DECISION_{decision_in.decision}",
        entity_name="ReturnRequest",
        entity_id=rma.id,
        details=f"Admin {current_user.email} marked return request as {decision_in.decision}. Notes: {decision_in.admin_notes or 'None'}"
    ))

    db.commit()
    db.refresh(rma)

    return ReturnRequestResponse(
        id=rma.id,
        order_id=rma.order_id,
        order_number=rma.order.order_number if rma.order else "N/A",
        status=rma.status,
        reason=rma.reason,
        customer_notes=rma.customer_notes,
        proof_media_url=rma.proof_media_url,
        admin_notes=rma.admin_notes,
        requested_at=rma.requested_at
    )

