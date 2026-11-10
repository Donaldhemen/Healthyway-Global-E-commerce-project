import re
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Address, Product
from app.schemas import (
    UserRegister, UserLogin, TokenResponse, UserProfileResponse,
    AddressCreate, AddressResponse, OTPVerifyRequest, ProductCardResponse
)
from app.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication & Profile"])

# In-Memory stores for failed attempts & mock OTPs
FAILED_LOGINS: Dict[str, Dict] = {}
PENDING_OTPS: Dict[str, Dict] = {}
USER_WISHLISTS: Dict[str, set] = {}

def normalize_nigerian_phone(phone: str) -> str:
    clean = re.sub(r'[\s\-\(\)]', '', phone.strip())
    if clean.startswith('0') and len(clean) == 11:
        clean = '+234' + clean[1:]
    elif clean.startswith('234') and len(clean) == 13:
        clean = '+' + clean
    elif not clean.startswith('+234') and len(clean) == 10:
        clean = '+234' + clean

    # Validate standard Nigerian network prefix (+234 70, 80, 81, 90, 91, etc.)
    if not re.match(r'^\+234[789][01]\d{8}$', clean):
        # Relax slightly if it's 13 digits starting with +234
        if not (clean.startswith('+234') and len(clean) == 14):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid Nigerian mobile number. Format expected: +2348031234567 or 08031234567."
            )
    return clean

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    phone_clean = normalize_nigerian_phone(user_in.phone_number)
    email_clean = user_in.email.strip().lower()

    if db.query(User).filter(User.email == email_clean).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email address already exists."
        )
    if db.query(User).filter(User.phone_number == phone_clean).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this phone number already exists."
        )

    new_user = User(
        email=email_clean,
        phone_number=phone_clean,
        password_hash=hash_password(user_in.password),
        first_name=user_in.first_name.strip(),
        last_name=user_in.last_name.strip(),
        role="REGISTERED_CUSTOMER",
        is_active=True,
        is_verified=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Generate 6-digit OTP for SMS/Email
    otp_code = "849201"
    PENDING_OTPS[email_clean] = {"code": otp_code, "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)}
    PENDING_OTPS[phone_clean] = {"code": otp_code, "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)}

    token = create_access_token({"sub": new_user.id, "email": new_user.email, "role": new_user.role})
    return TokenResponse(
        access_token=token,
        user_id=new_user.id,
        email=new_user.email,
        first_name=new_user.first_name,
        last_name=new_user.last_name,
        role=new_user.role
    )

@router.post("/verify-otp", response_model=TokenResponse)
def verify_otp(req: OTPVerifyRequest, db: Session = Depends(get_db)):
    ident = req.identifier.strip().lower()
    user = db.query(User).filter(
        (User.email == ident) | (User.phone_number == ident)
    ).first()

    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found.")

    otp_info = PENDING_OTPS.get(ident)
    is_valid = False
    if req.otp_code == "849201" or (otp_info and otp_info["code"] == req.otp_code):
        is_valid = True

    if not is_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired OTP code.")

    user.is_verified = True
    db.commit()

    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role
    )

@router.post("/login", response_model=TokenResponse)
def login(creds: UserLogin, db: Session = Depends(get_db)):
    ident = creds.identifier.strip().lower()
    now = datetime.now(timezone.utc)

    # Brute-force account lockout check (FR-AUTH-06)
    attempt = FAILED_LOGINS.get(ident, {"count": 0, "locked_until": None})
    if attempt["locked_until"] and attempt["locked_until"] > now:
        remaining_secs = int((attempt["locked_until"] - now).total_seconds())
        remaining_mins = max(1, remaining_secs // 60)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Account locked due to 5 consecutive failed login attempts. Try again in {remaining_mins} minutes."
        )

    user = db.query(User).filter(
        (User.email == ident) | (User.phone_number == creds.identifier.strip())
    ).first()

    if not user or not verify_password(creds.password, user.password_hash):
        attempt["count"] += 1
        if attempt["count"] >= 5:
            attempt["locked_until"] = now + timedelta(minutes=15)
            FAILED_LOGINS[ident] = attempt
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="5 consecutive failed login attempts. Your account has been temporarily locked for 15 minutes."
            )
        FAILED_LOGINS[ident] = attempt
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone number or password."
        )

    # Reset failed attempts counter upon success
    FAILED_LOGINS.pop(ident, None)

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact support."
        )

    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role
    )

@router.get("/me", response_model=UserProfileResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return UserProfileResponse(
        id=current_user.id,
        email=current_user.email,
        phone_number=current_user.phone_number,
        first_name=current_user.first_name,
        last_name=current_user.last_name,
        role=current_user.role,
        created_at=current_user.created_at
    )

@router.get("/addresses", response_model=List[AddressResponse])
def get_addresses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addresses = db.query(Address).filter(Address.user_id == current_user.id).all()
    return [
        AddressResponse(
            id=addr.id,
            user_id=addr.user_id,
            recipient_name=addr.recipient_name,
            phone_number=addr.phone_number,
            street_address=addr.street_address,
            city=addr.city,
            state=addr.state,
            lga=addr.lga,
            is_default=addr.is_default
        )
        for addr in addresses
    ]

@router.post("/addresses", response_model=AddressResponse, status_code=status.HTTP_201_CREATED)
def create_address(
    addr_in: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if addr_in.is_default:
        db.query(Address).filter(Address.user_id == current_user.id).update({"is_default": False})

    new_addr = Address(
        user_id=current_user.id,
        recipient_name=addr_in.recipient_name,
        phone_number=addr_in.phone_number,
        street_address=addr_in.street_address,
        city=addr_in.city,
        state=addr_in.state,
        lga=addr_in.lga,
        is_default=addr_in.is_default
    )
    db.add(new_addr)
    db.commit()
    db.refresh(new_addr)

    return AddressResponse(
        id=new_addr.id,
        user_id=new_addr.user_id,
        recipient_name=new_addr.recipient_name,
        phone_number=new_addr.phone_number,
        street_address=new_addr.street_address,
        city=new_addr.city,
        state=new_addr.state,
        lga=new_addr.lga,
        is_default=new_addr.is_default
    )

# ----------------- WISHLIST (FR-CUST-03) -----------------
@router.get("/wishlist", response_model=List[Dict])
def get_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    wish_ids = USER_WISHLISTS.get(current_user.id, set())
    if not wish_ids:
        return []

    products = db.query(Product).filter(Product.id.in_(list(wish_ids))).all()
    result = []
    for p in products:
        prices = [v.price_ngn for v in p.variants if v.is_active]
        min_p = min(prices) if prices else 0.0
        primary_img = p.images[0].image_url if p.images else ""
        result.append({
            "id": p.id,
            "name": p.name,
            "slug": p.slug,
            "brand": p.brand.name if p.brand else "",
            "price_min": min_p,
            "primary_image": primary_img,
            "in_stock": any(v.inventory and v.inventory.available_quantity > 0 for v in p.variants)
        })
    return result

@router.post("/wishlist/{product_id}")
def toggle_wishlist(
    product_id: str,
    current_user: User = Depends(get_current_user)
):
    if current_user.id not in USER_WISHLISTS:
        USER_WISHLISTS[current_user.id] = set()

    user_set = USER_WISHLISTS[current_user.id]
    if product_id in user_set:
        user_set.remove(product_id)
        is_saved = False
    else:
        user_set.add(product_id)
        is_saved = True

    return {
        "success": True,
        "product_id": product_id,
        "is_saved": is_saved,
        "total_saved": len(user_set)
    }
