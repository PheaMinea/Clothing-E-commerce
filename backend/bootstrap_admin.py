"""Create an initial admin account only when explicitly invoked.

Set ADMIN_EMAIL and ADMIN_PASSWORD in the backend environment, then run:
    python bootstrap_admin.py
"""
from app import crud
from app.config import Config
from app.database import SessionLocal


def main():
    if not Config.ADMIN_EMAIL or not Config.ADMIN_PASSWORD:
        raise SystemExit("Set ADMIN_EMAIL and ADMIN_PASSWORD before bootstrapping an admin")
    if len(Config.ADMIN_PASSWORD) < 12 or len(Config.ADMIN_PASSWORD.encode("utf-8")) > 72:
        raise SystemExit("ADMIN_PASSWORD must be 12–72 UTF-8 bytes")

    db = SessionLocal()
    try:
        existing = crud.get_user_by_email(db, Config.ADMIN_EMAIL)
        if existing:
            print("Admin account already exists; no account data was changed.")
        else:
            crud.create_admin_user(db)
            print("Admin account created.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
