from typing import Optional, Callable
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Header
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..database import get_db, check_db_connection
from ..models.user import User
from ..schemas.user import UserCreate, UserLogin, UserResponse, TokenResponse
from ..utils.security import hash_password, verify_password, create_access_token, decode_access_token
from ..utils.audit import record_audit_log

router = APIRouter(prefix="/auth", tags=["Authentication & Access Control"])

def get_current_user(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> User:
    """Dependency extracting and verifying the JWT Bearer token."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header missing or invalid",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:
        user_id = int(payload["sub"])
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed token subject")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account not found")

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is deactivated")

    return user

def require_roles(*allowed_roles: str) -> Callable:
    """Factory creating a FastAPI dependency enforcing strict role-based access control."""
    allowed_set = {r.upper() for r in allowed_roles}

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        user_role = (current_user.role or "").upper()
        if user_role not in allowed_set:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied: role '{user_role}' does not have permission for this resource."
            )
        return current_user

    return _checker

class ProfileLocationUpdate(BaseModel):
    address: Optional[str] = None
    lat: float = Field(..., ge=-90.0, le=90.0)
    lng: float = Field(..., ge=-180.0, le=180.0)

@router.post("/register", response_model=TokenResponse, summary="Register new user account")
def register(payload: UserCreate, db: Session = Depends(get_db)):
    is_connected, msg = check_db_connection()
    if not is_connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database is offline: {msg}"
        )

    normalized_email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An account with email '{normalized_email}' already exists"
        )

    role_normalized = payload.role.upper().strip()
    valid_roles = ["DONOR", "NGO", "VOLUNTEER"]
    if role_normalized not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role '{payload.role}'. Must be one of {valid_roles}"
        )

    if len(payload.password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must not exceed 72 bytes."
        )

    # Assign default metropolitan fallback coordinates if not supplied during signup
    default_lat = payload.lat if payload.lat is not None else 13.0418
    default_lng = payload.lng if payload.lng is not None else 80.2341

    new_user = User(
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role=role_normalized,
        organization_name=payload.organization_name.strip() if payload.organization_name else None,
        phone=payload.phone.strip() if payload.phone else None,
        address=payload.address.strip() if payload.address else "Chennai Metropolitan Area",
        lat=default_lat,
        lng=default_lng,
        is_available=True,
        vehicle_info=payload.vehicle_info or ("Two-Wheeler Rescue Unit" if role_normalized == "VOLUNTEER" else None),
        capacity_kg=payload.capacity_kg or (400.0 if role_normalized == "NGO" else None),
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    record_audit_log(
        db,
        action="USER_REGISTERED",
        details=f"Registered {new_user.role} account '{new_user.email}' ({new_user.organization_name or new_user.full_name}).",
        user=new_user,
        commit=True
    )

    token = create_access_token({
        "sub": str(new_user.id),
        "email": new_user.email,
        "role": new_user.role,
        "name": new_user.full_name
    })

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(new_user)
    )

@router.post("/login", response_model=TokenResponse, summary="Log in with email and password")
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    is_connected, msg = check_db_connection()
    if not is_connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database is offline: {msg}"
        )

    normalized_email = credentials.email.lower().strip()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact administrator."
        )

    token = create_access_token({
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "name": user.full_name
    })

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )

@router.get("/me", response_model=UserResponse, summary="Get current authenticated user profile")
def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)

@router.put("/location", response_model=UserResponse, summary="Update authenticated user's base address & GPS coordinates")
def update_my_location(
    payload: ProfileLocationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    current_user.lat = payload.lat
    current_user.lng = payload.lng
    if payload.address:
        current_user.address = payload.address.strip()
    current_user.last_location_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)
