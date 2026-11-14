from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import StudentProfile, User, now
from ..schemas import LoginIn, PasswordChangeIn, RegisterIn, UserOut
from ..security import create_token, hash_password, verify_password
from ..services.engine import log

router = APIRouter(prefix="/auth", tags=["1. Authentication"])


def _token_response(user: User):
    return {"access_token": create_token(user.id, user.role), "token_type": "bearer",
            "user": UserOut.model_validate(user)}


def _login(db: Session, email: str, password: str):
    user = db.scalar(select(User).where(User.email == email.lower()))
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(401, "Incorrect email or password")
    if not user.is_active:
        raise HTTPException(403, "This account has been disabled")
    user.last_login = now()
    log(db, user.id, "login")
    db.commit()
    return _token_response(user)


@router.post("/register", status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Email already registered")
    user = User(email=email, hashed_password=hash_password(data.password),
                full_name=data.full_name.strip(), role="student")
    user.profile = StudentProfile()
    db.add(user)
    db.flush()
    log(db, user.id, "register")
    db.commit()
    return _token_response(user)


@router.post("/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    """JSON login - use this from the React frontend."""
    return _login(db, data.email, data.password)


@router.post("/token", include_in_schema=True)
def token(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Form login - used by the Swagger 'Authorize' button (username = email)."""
    return _login(db, form.username, form.password)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/change-password")
def change_password(data: PasswordChangeIn, user: User = Depends(get_current_user),
                    db: Session = Depends(get_db)):
    if not verify_password(data.old_password, user.hashed_password):
        raise HTTPException(400, "Old password is incorrect")
    user.hashed_password = hash_password(data.new_password)
    db.commit()
    return {"message": "Password updated"}