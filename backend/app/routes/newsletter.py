from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models_extensions as ext, schemas
from ..database import get_db

router = APIRouter(prefix="/api/newsletter", tags=["newsletter"])


@router.post("/subscribe", status_code=201)
def subscribe(data: schemas.NewsletterSubscribe, db: Session = Depends(get_db)):
    email = str(data.email).strip().lower()
    subscriber = db.query(ext.NewsletterSubscriber).filter(
        ext.NewsletterSubscriber.email == email
    ).first()
    if subscriber is None:
        subscriber = ext.NewsletterSubscriber(email=email)
        db.add(subscriber)
        db.commit()
        db.refresh(subscriber)
        return {"subscribed": True, "delivery_configured": False}
    if not subscriber.is_active:
        subscriber.is_active = True
        db.commit()
    return {"subscribed": True, "delivery_configured": False}
