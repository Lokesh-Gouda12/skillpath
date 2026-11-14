"""Change the admin email and password without losing any data.
Run from the backend folder (with the venv active):   python change_admin.py
"""
import sys
from getpass import getpass

from email_validator import EmailNotValidError, validate_email
from sqlalchemy import select

from app.database import SessionLocal
from app.models import User
from app.security import hash_password

email_in = input("New admin email: ").strip()
try:
    # same check the login form uses, so you can never lock yourself out
    email = validate_email(email_in, check_deliverability=False).normalized.lower()
except EmailNotValidError as e:
    sys.exit(f"Invalid email: {e}")

password = getpass("New admin password (8-72 characters): ")
if not 8 <= len(password) <= 72:
    sys.exit("Password must be between 8 and 72 characters.")
if password != getpass("Repeat the password: "):
    sys.exit("Passwords do not match.")

with SessionLocal() as db:
    admin = db.scalar(select(User).where(User.role == "admin"))
    if not admin:
        sys.exit("No admin account found. Start the backend once so it can create one.")
    clash = db.scalar(select(User).where(User.email == email, User.id != admin.id))
    if clash:
        sys.exit("That email already belongs to another account. Choose a different one.")
    admin.email = email
    admin.hashed_password = hash_password(password)
    admin.is_active = True
    db.commit()
print(f"Done. Admin login is now: {email}")