from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import auth, models_extensions as ext, schemas
from ..database import get_db

router = APIRouter(prefix="/api/addresses", tags=["customer addresses"])


def _owned_address(db: Session, address_id: int, user_id: int):
    address = db.query(ext.CustomerAddress).filter(
        ext.CustomerAddress.id == address_id,
        ext.CustomerAddress.user_id == user_id,
    ).first()
    if address is None:
        raise HTTPException(status_code=404, detail="Address not found")
    return address


@router.get("")
def list_addresses(db: Session = Depends(get_db), current_user: schemas.User = Depends(auth.get_current_active_user)):
    return db.query(ext.CustomerAddress).filter(
        ext.CustomerAddress.user_id == current_user.id,
    ).order_by(ext.CustomerAddress.is_default.desc(), ext.CustomerAddress.created_at.desc()).all()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_address(data: schemas.CustomerAddressPayload, db: Session = Depends(get_db), current_user: schemas.User = Depends(auth.get_current_active_user)):
    is_first = db.query(ext.CustomerAddress.id).filter(ext.CustomerAddress.user_id == current_user.id).first() is None
    if data.is_default or is_first:
        db.query(ext.CustomerAddress).filter(ext.CustomerAddress.user_id == current_user.id).update(
            {ext.CustomerAddress.is_default: False}, synchronize_session=False,
        )
    address = ext.CustomerAddress(user_id=current_user.id, **data.model_dump(exclude={"is_default"}), is_default=data.is_default or is_first)
    db.add(address)
    db.commit()
    db.refresh(address)
    return address


@router.put("/{address_id}")
def update_address(address_id: int, data: schemas.CustomerAddressPayload, db: Session = Depends(get_db), current_user: schemas.User = Depends(auth.get_current_active_user)):
    address = _owned_address(db, address_id, current_user.id)
    if data.is_default:
        db.query(ext.CustomerAddress).filter(
            ext.CustomerAddress.user_id == current_user.id,
            ext.CustomerAddress.id != address_id,
        ).update({ext.CustomerAddress.is_default: False}, synchronize_session=False)
    for key, value in data.model_dump().items():
        setattr(address, key, value)
    db.commit()
    db.refresh(address)
    return address


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_address(address_id: int, db: Session = Depends(get_db), current_user: schemas.User = Depends(auth.get_current_active_user)):
    address = _owned_address(db, address_id, current_user.id)
    was_default = address.is_default
    db.delete(address)
    db.flush()
    if was_default:
        next_address = db.query(ext.CustomerAddress).filter(
            ext.CustomerAddress.user_id == current_user.id,
        ).order_by(ext.CustomerAddress.created_at.asc()).first()
        if next_address:
            next_address.is_default = True
    db.commit()
    return None
