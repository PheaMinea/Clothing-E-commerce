from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import auth, models, models_extensions as ext, schemas
from ..database import get_db

router = APIRouter(prefix="/api/wishlist", tags=["wishlist"])


def _default_wishlist(db: Session, user_id: int):
    wishlist = db.query(ext.Wishlist).filter(
        ext.Wishlist.user_id == user_id,
        ext.Wishlist.is_default.is_(True),
    ).first()
    if wishlist is None:
        wishlist = ext.Wishlist(user_id=user_id, name="Saved items", is_default=True)
        db.add(wishlist)
        db.flush()
    return wishlist


@router.get("")
def get_wishlist(
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user),
):
    wishlist = db.query(ext.Wishlist).filter(
        ext.Wishlist.user_id == current_user.id,
        ext.Wishlist.is_default.is_(True),
    ).first()
    if wishlist is None:
        return []
    return [{
        "product_id": item.product_id,
        "name": item.product.name,
        "category": item.product.category,
        "image_url": item.product.image_url,
        "regular_price": item.product.regular_price,
        "final_price": item.product.final_price,
        "discount_percent": item.product.discount_percent,
        "stock_quantity": item.product.stock_quantity,
    } for item in wishlist.items]


@router.post("/{product_id}", status_code=status.HTTP_201_CREATED)
def add_to_wishlist(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user),
):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    wishlist = _default_wishlist(db, current_user.id)
    exists = db.query(ext.WishlistItem).filter(
        ext.WishlistItem.wishlist_id == wishlist.id,
        ext.WishlistItem.product_id == product_id,
    ).first()
    if exists is None:
        db.add(ext.WishlistItem(wishlist_id=wishlist.id, product_id=product_id))
    db.commit()
    return {"product_id": product_id, "saved": True}


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_wishlist(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user),
):
    wishlist = db.query(ext.Wishlist).filter(
        ext.Wishlist.user_id == current_user.id,
        ext.Wishlist.is_default.is_(True),
    ).first()
    if wishlist:
        db.query(ext.WishlistItem).filter(
            ext.WishlistItem.wishlist_id == wishlist.id,
            ext.WishlistItem.product_id == product_id,
        ).delete(synchronize_session=False)
        db.commit()
    return None
