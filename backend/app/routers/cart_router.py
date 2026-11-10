import uuid
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Cart, CartItem, ProductVariant, Inventory, User
from app.schemas import (
    CartResponse, CartItemResponse, CartItemAdd, CartItemUpdate, CartMergeRequest
)
from app.auth import get_optional_current_user

router = APIRouter(prefix="/api/v1/cart", tags=["Shopping Cart"])

def get_or_create_cart(
    db: Session,
    session_token: Optional[str] = None,
    current_user: Optional[User] = None
) -> Cart:
    cart = None
    if current_user:
        # Search by user_id first
        cart = db.query(Cart).filter(Cart.user_id == current_user.id).first()
        if not cart and session_token:
            cart = db.query(Cart).filter(Cart.session_token == session_token).first()
            if cart:
                cart.user_id = current_user.id
                db.commit()

    if not cart and session_token:
        cart = db.query(Cart).filter(Cart.session_token == session_token).first()

    if not cart:
        token = session_token if session_token else str(uuid.uuid4())
        cart = Cart(
            session_token=token,
            user_id=current_user.id if current_user else None
        )
        db.add(cart)
        db.commit()
        db.refresh(cart)

    return cart

def build_cart_response(cart: Cart) -> CartResponse:
    item_responses = []
    subtotal = 0.0
    total_qty = 0

    for item in cart.items:
        v = item.variant
        if not v:
            continue
        line_total = item.quantity * item.unit_price_snapshot
        subtotal += line_total
        total_qty += item.quantity

        p = v.product
        img_url = ""
        if p and p.images:
            sorted_imgs = sorted(p.images, key=lambda x: (not x.is_primary, x.display_order))
            img_url = sorted_imgs[0].image_url

        available = v.inventory.available_quantity if v.inventory else 0

        item_responses.append(
            CartItemResponse(
                id=item.id,
                variant_id=v.id,
                product_id=p.id if p else "",
                product_name=p.name if p else "Product",
                variant_name=v.variant_name,
                sku=v.sku,
                unit_price_ngn=item.unit_price_snapshot,
                quantity=item.quantity,
                line_total_ngn=round(line_total, 2),
                image_url=img_url,
                available_stock=available
            )
        )

    return CartResponse(
        cart_id=cart.id,
        session_token=cart.session_token,
        total_items=total_qty,
        subtotal_ngn=round(subtotal, 2),
        items=item_responses
    )

@router.get("", response_model=CartResponse)
def get_cart(
    x_session_token: Optional[str] = Header(None, alias="X-Session-Token"),
    session_token: Optional[str] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    token = x_session_token or session_token
    cart = get_or_create_cart(db, token, current_user)
    return build_cart_response(cart)

@router.post("/items", response_model=CartResponse)
def add_to_cart(
    item_in: CartItemAdd,
    x_session_token: Optional[str] = Header(None, alias="X-Session-Token"),
    session_token: Optional[str] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    variant = db.query(ProductVariant).filter(ProductVariant.id == item_in.product_variant_id).first()
    if not variant or not variant.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product variant not found or inactive.")

    avail = variant.inventory.available_quantity if variant.inventory else 0
    if avail <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Item '{variant.variant_name}' is currently out of stock."
        )

    token = x_session_token or session_token
    cart = get_or_create_cart(db, token, current_user)

    # Check if item already in cart
    existing_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.product_variant_id == variant.id
    ).first()

    target_qty = item_in.quantity
    if existing_item:
        target_qty += existing_item.quantity

    if target_qty > avail:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested quantity ({target_qty}) exceeds available stock ({avail}) for '{variant.variant_name}'."
        )

    if existing_item:
        existing_item.quantity = target_qty
        existing_item.unit_price_snapshot = variant.price_ngn
    else:
        new_item = CartItem(
            cart_id=cart.id,
            product_variant_id=variant.id,
            quantity=item_in.quantity,
            unit_price_snapshot=variant.price_ngn
        )
        db.add(new_item)

    db.commit()
    db.refresh(cart)
    return build_cart_response(cart)

@router.put("/items/{item_id}", response_model=CartResponse)
def update_cart_item(
    item_id: str,
    update_in: CartItemUpdate,
    x_session_token: Optional[str] = Header(None, alias="X-Session-Token"),
    session_token: Optional[str] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    token = x_session_token or session_token
    cart = get_or_create_cart(db, token, current_user)

    cart_item = db.query(CartItem).filter(
        CartItem.id == item_id,
        CartItem.cart_id == cart.id
    ).first()

    if not cart_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found.")

    v = cart_item.variant
    avail = v.inventory.available_quantity if v and v.inventory else 0
    if update_in.quantity > avail:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested quantity ({update_in.quantity}) exceeds available stock ({avail})."
        )

    cart_item.quantity = update_in.quantity
    db.commit()
    db.refresh(cart)
    return build_cart_response(cart)

@router.delete("/items/{item_id}", response_model=CartResponse)
def remove_cart_item(
    item_id: str,
    x_session_token: Optional[str] = Header(None, alias="X-Session-Token"),
    session_token: Optional[str] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    token = x_session_token or session_token
    cart = get_or_create_cart(db, token, current_user)

    cart_item = db.query(CartItem).filter(
        CartItem.id == item_id,
        CartItem.cart_id == cart.id
    ).first()

    if not cart_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found.")

    db.delete(cart_item)
    db.commit()
    db.refresh(cart)
    return build_cart_response(cart)

@router.post("/clear", response_model=CartResponse)
def clear_cart(
    x_session_token: Optional[str] = Header(None, alias="X-Session-Token"),
    session_token: Optional[str] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    token = x_session_token or session_token
    cart = get_or_create_cart(db, token, current_user)
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()
    db.refresh(cart)
    return build_cart_response(cart)

@router.post("/merge", response_model=CartResponse)
def merge_guest_cart(
    merge_in: CartMergeRequest,
    current_user: User = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required to merge cart.")

    guest_cart = db.query(Cart).filter(Cart.session_token == merge_in.session_token).first()
    user_cart = db.query(Cart).filter(Cart.user_id == current_user.id).first()

    if not user_cart:
        if guest_cart:
            guest_cart.user_id = current_user.id
            db.commit()
            db.refresh(guest_cart)
            return build_cart_response(guest_cart)
        return build_cart_response(get_or_create_cart(db, current_user=current_user))

    if guest_cart and guest_cart.id != user_cart.id:
        for g_item in guest_cart.items:
            existing = db.query(CartItem).filter(
                CartItem.cart_id == user_cart.id,
                CartItem.product_variant_id == g_item.product_variant_id
            ).first()
            if existing:
                existing.quantity += g_item.quantity
            else:
                db.add(CartItem(
                    cart_id=user_cart.id,
                    product_variant_id=g_item.product_variant_id,
                    quantity=g_item.quantity,
                    unit_price_snapshot=g_item.unit_price_snapshot
                ))
        db.delete(guest_cart)
        db.commit()
        db.refresh(user_cart)

    return build_cart_response(user_cart)

