from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import User, Address
from app.schemas import UserRegister, UserLogin, TokenResponse, UserProfileResponse, AddressCreate, AddressResponse
from app.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication & Profile"])

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    # Check if email exists
    if db.query(User).filter(User.email == user_in.email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email address already exists."
        )
    # Check if phone exists
    if db.query(User).filter(User.phone_number == user_in.phone_number).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this phone number already exists."
        )

    # Create new user
    new_user = User(
        email=user_in.email,
        phone_number=user_in.phone_number,
        password_hash=hash_password(user_in.password),
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        role="REGISTERED_CUSTOMER",
        is_active=True,
        is_verified=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token({"sub": new_user.id, "email": new_user.email, "role": new_user.role})
    return TokenResponse(
        access_token=token,
        user_id=new_user.id,
        email=new_user.email,
        first_name=new_user.first_name,
        last_name=new_user.last_name,
        role=new_user.role
    )

@router.post("/login", response_model=TokenResponse)
def login(creds: UserLogin, db: Session = Depends(get_db)):
    # Support login with either email or phone
    user = db.query(User).filter(
        (User.email == creds.identifier) | (User.phone_number == creds.identifier)
    ).first()

    if not user or not verify_password(creds.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone number or password."
        )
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
        # Unset previous defaults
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
