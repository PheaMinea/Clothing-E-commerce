from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import auth, models, models_extensions as ext, schemas
from ..database import get_db
from ..config import Config

router = APIRouter(tags=["admin management"])

DEFAULT_STORE_SETTINGS = {
    "store_name": "Ecommerce Store", "store_logo_url": None, "store_email": "",
    "store_phone": None, "store_address": None, "currency": "USD",
    "time_zone": "Asia/Phnom_Penh", "language": "en",
    "shipping_methods": ["standard"], "standard_shipping_fee": 0,
    "express_shipping_fee": 0, "delivery_enabled": True, "tax_enabled": False,
    "tax_rate": 0, "email_notifications": True, "system_notifications": True,
    "theme": "light",
}


def _settings_integrations():
    return {
        "khqr": {"available": True, "credentials_managed_by": "backend environment"},
        "aba_payway": {"available": False, "reason": "No ABA PayWay provider integration exists in this backend."},
    }


@router.get("/settings")
def get_store_settings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_admin_user),
):
    record = db.query(ext.StoreSettingsRecord).filter(ext.StoreSettingsRecord.id == 1).first()
    return {"settings": record.settings_json if record else DEFAULT_STORE_SETTINGS, "integrations": _settings_integrations()}


@router.put("/settings")
def update_store_settings(
    data: schemas.StoreSettingsPayload,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_admin_user),
):
    record = db.query(ext.StoreSettingsRecord).filter(ext.StoreSettingsRecord.id == 1).with_for_update().first()
    if record is None:
        record = ext.StoreSettingsRecord(id=1, settings_json=data.model_dump(mode="json"), updated_by_id=current_user.id)
        db.add(record)
    else:
        record.settings_json = data.model_dump(mode="json")
        record.updated_by_id = current_user.id
    _audit(db, current_user.id, "settings.updated", "store_settings", "1", {"fields": sorted(data.model_fields_set)})
    db.commit()
    db.refresh(record)
    return {"settings": record.settings_json, "integrations": _settings_integrations()}


@router.post("/settings/password")
def change_admin_password(
    data: schemas.AdminPasswordChange,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_admin_user),
):
    user = db.query(models.User).filter(models.User.id == current_user.id).with_for_update().first()
    if not user or not auth.verify_password(data.current_password, user.password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.password = auth.get_password_hash(data.new_password)
    _audit(db, current_user.id, "security.password_changed", "user", current_user.id)
    db.commit()
    return {"message": "Password updated successfully"}


def _page(skip: int, limit: int):
    return max(skip, 0), min(max(limit, 1), 200)


def _audit(db: Session, actor_id: int, action: str, resource: str, resource_id=None, details=None):
    db.add(ext.AuditLog(
        actor_user_id=actor_id,
        action=action,
        resource_type=resource,
        resource_id=str(resource_id) if resource_id is not None else None,
        details=jsonable_encoder(details) if details is not None else None,
    ))


def _commit(db: Session, conflict_message: str):
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=conflict_message) from exc


# Categories
@router.get("/categories")
def list_categories(
    skip: int = 0, limit: int = 100, search: Optional[str] = None,
    is_active: Optional[bool] = None, db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_admin_user),
):
    query = db.query(ext.Category)
    if search:
        query = query.filter(or_(ext.Category.name.ilike(f"%{search.strip()}%"), ext.Category.slug.ilike(f"%{search.strip()}%")))
    if is_active is not None:
        query = query.filter(ext.Category.is_active == is_active)
    skip, limit = _page(skip, limit)
    return query.order_by(ext.Category.name.asc()).offset(skip).limit(limit).all()


@router.get("/categories/{category_id}")
def get_category(category_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    category = db.query(ext.Category).filter(ext.Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.post("/categories", status_code=status.HTTP_201_CREATED)
def create_category(data: schemas.CategoryCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    if data.parent_id == 0:
        raise HTTPException(status_code=422, detail="parent_id must reference an existing category")
    if data.parent_id and not db.query(ext.Category.id).filter(ext.Category.id == data.parent_id).first():
        raise HTTPException(status_code=404, detail="Parent category not found")
    category = ext.Category(**data.model_dump())
    db.add(category)
    db.flush()
    _audit(db, current_user.id, "category.created", "category", category.id, {"slug": category.slug})
    _commit(db, "Category slug already exists")
    db.refresh(category)
    return category


@router.put("/categories/{category_id}")
def update_category(category_id: int, data: schemas.CategoryUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    category = db.query(ext.Category).filter(ext.Category.id == category_id).with_for_update().first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    updates = data.model_dump(exclude_unset=True)
    if updates.get("parent_id") == category_id:
        raise HTTPException(status_code=422, detail="A category cannot be its own parent")
    if updates.get("parent_id") and not db.query(ext.Category.id).filter(ext.Category.id == updates["parent_id"]).first():
        raise HTTPException(status_code=404, detail="Parent category not found")
    for key, value in updates.items():
        setattr(category, key, value)
    _audit(db, current_user.id, "category.updated", "category", category.id, updates)
    _commit(db, "Category slug already exists")
    db.refresh(category)
    return category


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    category = db.query(ext.Category).filter(ext.Category.id == category_id).with_for_update().first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    _audit(db, current_user.id, "category.deleted", "category", category.id, {"slug": category.slug})
    db.delete(category)
    db.commit()
    return None


# Product images and variants are attached to existing product records.
@router.get("/products/{product_id}/images")
def list_product_images(product_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    if not db.query(models.Product.id).filter(models.Product.id == product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    return db.query(ext.ProductImage).filter(ext.ProductImage.product_id == product_id).order_by(ext.ProductImage.sort_order, ext.ProductImage.id).all()


@router.post("/products/{product_id}/images", status_code=status.HTTP_201_CREATED)
def create_product_image(product_id: int, data: schemas.ProductImageCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    if not db.query(models.Product.id).filter(models.Product.id == product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    if data.is_primary:
        db.query(ext.ProductImage).filter(ext.ProductImage.product_id == product_id).update({ext.ProductImage.is_primary: False})
    image = ext.ProductImage(product_id=product_id, **data.model_dump())
    db.add(image)
    db.flush()
    _audit(db, current_user.id, "product_image.created", "product_image", image.id, {"product_id": product_id})
    db.commit()
    db.refresh(image)
    return image


@router.delete("/products/{product_id}/images/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product_image(product_id: int, image_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    image = db.query(ext.ProductImage).filter(ext.ProductImage.id == image_id, ext.ProductImage.product_id == product_id).first()
    if not image:
        raise HTTPException(status_code=404, detail="Product image not found")
    _audit(db, current_user.id, "product_image.deleted", "product_image", image.id, {"product_id": product_id})
    db.delete(image)
    db.commit()
    return None


@router.get("/products/{product_id}/variants")
def list_product_variants(product_id: int, skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    if not db.query(models.Product.id).filter(models.Product.id == product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    skip, limit = _page(skip, limit)
    return db.query(ext.ProductVariant).filter(ext.ProductVariant.product_id == product_id).order_by(ext.ProductVariant.id).offset(skip).limit(limit).all()


@router.post("/products/{product_id}/variants", status_code=status.HTTP_201_CREATED)
def create_product_variant(product_id: int, data: schemas.ProductVariantCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    if not db.query(models.Product.id).filter(models.Product.id == product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    variant = ext.ProductVariant(product_id=product_id, **data.model_dump())
    db.add(variant)
    db.flush()
    _audit(db, current_user.id, "product_variant.created", "product_variant", variant.id, {"product_id": product_id, "sku": variant.sku})
    _commit(db, "SKU already exists for this product")
    db.refresh(variant)
    return variant


@router.put("/variants/{variant_id}")
def update_product_variant(variant_id: int, data: schemas.ProductVariantUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    variant = db.query(ext.ProductVariant).filter(ext.ProductVariant.id == variant_id).with_for_update().first()
    if not variant:
        raise HTTPException(status_code=404, detail="Product variant not found")
    updates = data.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(variant, key, value)
    _audit(db, current_user.id, "product_variant.updated", "product_variant", variant.id, updates)
    _commit(db, "SKU already exists")
    db.refresh(variant)
    return variant


@router.delete("/variants/{variant_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product_variant(variant_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    variant = db.query(ext.ProductVariant).filter(ext.ProductVariant.id == variant_id).first()
    if not variant:
        raise HTTPException(status_code=404, detail="Product variant not found")
    if db.query(ext.InventoryTransaction.id).filter(ext.InventoryTransaction.variant_id == variant_id).first():
        raise HTTPException(status_code=409, detail="Variant has inventory history; deactivate it instead")
    _audit(db, current_user.id, "product_variant.deleted", "product_variant", variant.id, {"sku": variant.sku})
    db.delete(variant)
    db.commit()
    return None


# Payment transaction records. Verification remains in the existing provider-backed endpoint.
@router.get("/payments")
def list_payments(
    skip: int = 0, limit: int = 100, search: Optional[str] = None,
    payment_status: Optional[str] = None, db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_admin_user),
):
    skip, limit = _page(skip, limit)
    query = db.query(ext.Payment).join(models.Order, ext.Payment.order_id == models.Order.id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(models.Order.transaction_id.ilike(term), ext.Payment.provider_transaction_id.ilike(term)))
    if payment_status:
        query = query.filter(ext.Payment.status == payment_status)
    records = query.order_by(ext.Payment.created_at.desc()).offset(skip).limit(limit).all()
    results = [{
        "id": payment.id, "order_id": payment.order_id,
        "transaction_id": payment.order.transaction_id,
        "provider_transaction_id": payment.provider_transaction_id,
        "provider": payment.provider, "payment_method_id": payment.payment_method_id,
        "amount": payment.amount, "currency": payment.currency,
        "status": payment.status, "paid_at": payment.paid_at,
        "created_at": payment.created_at, "source": "payments",
    } for payment in records]

    # Preserve visibility of historical payments stored on legacy orders.
    legacy_payment_order_ids = db.query(ext.Payment.order_id)
    legacy_query = db.query(models.Order).filter(~models.Order.id.in_(legacy_payment_order_ids))
    if search:
        term = f"%{search.strip()}%"
        legacy_query = legacy_query.filter(or_(models.Order.transaction_id.ilike(term), models.Order.customer_email.ilike(term)))
    if payment_status:
        legacy_query = legacy_query.filter(models.Order.payment_status == payment_status)
    for order in legacy_query.order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all():
        results.append({
            "id": f"legacy-{order.id}", "order_id": order.id,
            "transaction_id": order.transaction_id, "provider_transaction_id": None,
            "provider": "KHQR", "payment_method_id": None,
            "amount": order.total_amount, "currency": "USD",
            "status": order.payment_status, "paid_at": None,
            "created_at": order.created_at, "source": "orders",
        })
    return results


@router.get("/payments/{payment_id}")
def get_payment(payment_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    payment = db.query(ext.Payment).filter(ext.Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return {
        "id": payment.id, "order_id": payment.order_id,
        "transaction_id": payment.order.transaction_id if payment.order else None,
        "provider_transaction_id": payment.provider_transaction_id,
        "provider": payment.provider, "payment_method_id": payment.payment_method_id,
        "amount": payment.amount, "currency": payment.currency,
        "status": payment.status, "response_data": payment.response_data,
        "paid_at": payment.paid_at, "created_at": payment.created_at,
    }


# Inventory stock and immutable movement history.
@router.get("/inventory")
def list_inventory(
    skip: int = 0, limit: int = 100, search: Optional[str] = None,
    low_stock: bool = False, threshold: int = Query(5, ge=0, le=100000),
    db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user),
):
    skip, limit = _page(skip, limit)
    query = db.query(models.Product)
    if search:
        query = query.filter(or_(models.Product.name.ilike(f"%{search.strip()}%"), models.Product.category.ilike(f"%{search.strip()}%")))
    if low_stock:
        query = query.filter(models.Product.stock_quantity <= threshold)
    return [{
        "product_id": p.id, "name": p.name, "category": p.category,
        "stock_quantity": p.stock_quantity, "image_url": p.image_url,
        "regular_price": p.regular_price, "final_price": p.final_price,
        "variants": [{"id": v.id, "sku": v.sku, "color": v.color, "size": v.size, "stock_quantity": v.stock_quantity}
                     for v in db.query(ext.ProductVariant).filter(ext.ProductVariant.product_id == p.id).all()],
    } for p in query.order_by(models.Product.name.asc()).offset(skip).limit(limit).all()]


@router.get("/inventory/transactions")
def list_inventory_transactions(
    skip: int = 0, limit: int = 100, product_id: Optional[int] = None,
    variant_id: Optional[int] = None, db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_admin_user),
):
    query = db.query(ext.InventoryTransaction)
    if product_id is not None:
        query = query.filter(ext.InventoryTransaction.product_id == product_id)
    if variant_id is not None:
        query = query.filter(ext.InventoryTransaction.variant_id == variant_id)
    skip, limit = _page(skip, limit)
    return query.order_by(ext.InventoryTransaction.created_at.desc()).offset(skip).limit(limit).all()


@router.post("/inventory/adjustments", status_code=status.HTTP_201_CREATED)
def adjust_inventory(data: schemas.InventoryAdjustment, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    target = None
    if data.product_id is not None:
        target = db.query(models.Product).filter(models.Product.id == data.product_id).with_for_update().first()
        if not target:
            raise HTTPException(status_code=404, detail="Product not found")
        resulting_stock = (target.stock_quantity or 0) + data.quantity_change
        product_id, variant_id = target.id, None
    else:
        target = db.query(ext.ProductVariant).filter(ext.ProductVariant.id == data.variant_id).with_for_update().first()
        if not target:
            raise HTTPException(status_code=404, detail="Product variant not found")
        resulting_stock = target.stock_quantity + data.quantity_change
        product_id, variant_id = None, target.id
    if resulting_stock < 0:
        raise HTTPException(status_code=422, detail="Stock cannot become negative")
    target.stock_quantity = resulting_stock
    transaction = ext.InventoryTransaction(
        product_id=product_id, variant_id=variant_id,
        quantity_change=data.quantity_change, reason=data.reason,
        reference_type=data.reference_type, reference_id=data.reference_id,
        created_by=current_user.id, note=data.note,
    )
    db.add(transaction)
    db.flush()
    _audit(db, current_user.id, "inventory.adjusted", "product_variant" if variant_id else "product", variant_id or product_id,
           {"change": data.quantity_change, "reason": data.reason, "resulting_stock": resulting_stock})
    db.commit()
    db.refresh(transaction)
    return {"transaction": transaction, "stock_quantity": resulting_stock}


# Shipments: record and update carrier/status information, without carrier integrations.
@router.get("/shipments")
def list_shipments(
    skip: int = 0, limit: int = 100, shipment_status: Optional[str] = None,
    search: Optional[str] = None, db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_admin_user),
):
    query = db.query(ext.Shipment)
    if shipment_status:
        query = query.filter(ext.Shipment.status == shipment_status)
    if search:
        term = f"%{search.strip()}%"
        query = query.join(models.Order).filter(or_(models.Order.transaction_id.ilike(term), ext.Shipment.tracking_number.ilike(term)))
    skip, limit = _page(skip, limit)
    return query.order_by(ext.Shipment.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/shipments/{shipment_id}")
def get_shipment(shipment_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    shipment = db.query(ext.Shipment).filter(ext.Shipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return shipment


@router.post("/shipments", status_code=status.HTTP_201_CREATED)
def create_shipment(data: schemas.ShipmentCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    if not db.query(models.Order.id).filter(models.Order.id == data.order_id).first():
        raise HTTPException(status_code=404, detail="Order not found")
    shipment = ext.Shipment(**data.model_dump())
    db.add(shipment)
    db.flush()
    _audit(db, current_user.id, "shipment.created", "shipment", shipment.id, {"order_id": shipment.order_id})
    _commit(db, "Tracking number already exists")
    db.refresh(shipment)
    return shipment


@router.patch("/shipments/{shipment_id}")
def update_shipment(shipment_id: int, data: schemas.ShipmentUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    shipment = db.query(ext.Shipment).filter(ext.Shipment.id == shipment_id).with_for_update().first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    updates = data.model_dump(exclude_unset=True)
    if updates.get("status") == "shipped" and shipment.shipped_at is None:
        shipment.shipped_at = datetime.utcnow()
    if updates.get("status") == "delivered" and shipment.delivered_at is None:
        shipment.delivered_at = datetime.utcnow()
    for key, value in updates.items():
        setattr(shipment, key, value)
    _audit(db, current_user.id, "shipment.updated", "shipment", shipment.id, updates)
    _commit(db, "Tracking number already exists")
    db.refresh(shipment)
    return shipment


# Coupons
@router.get("/coupons")
def list_coupons(skip: int = 0, limit: int = 100, search: Optional[str] = None, active: Optional[bool] = None,
                 db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    query = db.query(ext.Coupon)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(ext.Coupon.code.ilike(term), ext.Coupon.description.ilike(term)))
    if active is not None:
        query = query.filter(ext.Coupon.is_active == active)
    skip, limit = _page(skip, limit)
    return query.order_by(ext.Coupon.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/coupons/{coupon_id}")
def get_coupon(coupon_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    coupon = db.query(ext.Coupon).filter(ext.Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    return coupon


@router.post("/coupons", status_code=status.HTTP_201_CREATED)
def create_coupon(data: schemas.CouponCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    if data.ends_at and data.starts_at and data.ends_at <= data.starts_at:
        raise HTTPException(status_code=422, detail="ends_at must be after starts_at")
    if data.discount_type == "percent" and data.discount_value > 100:
        raise HTTPException(status_code=422, detail="Percentage discount cannot exceed 100")
    coupon = ext.Coupon(**data.model_dump())
    coupon.code = coupon.code.strip().upper()
    db.add(coupon)
    db.flush()
    _audit(db, current_user.id, "coupon.created", "coupon", coupon.id, {"code": coupon.code})
    _commit(db, "Coupon code already exists or coupon values conflict")
    db.refresh(coupon)
    return coupon


@router.put("/coupons/{coupon_id}")
def update_coupon(coupon_id: int, data: schemas.CouponUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    coupon = db.query(ext.Coupon).filter(ext.Coupon.id == coupon_id).with_for_update().first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    updates = data.model_dump(exclude_unset=True)
    start = updates.get("starts_at", coupon.starts_at)
    end = updates.get("ends_at", coupon.ends_at)
    discount_type = updates.get("discount_type", coupon.discount_type)
    discount_value = updates.get("discount_value", coupon.discount_value)
    if start and end and end <= start:
        raise HTTPException(status_code=422, detail="ends_at must be after starts_at")
    if discount_type == "percent" and discount_value > 100:
        raise HTTPException(status_code=422, detail="Percentage discount cannot exceed 100")
    if "code" in updates and updates["code"] is not None:
        updates["code"] = updates["code"].strip().upper()
    for key, value in updates.items():
        setattr(coupon, key, value)
    _audit(db, current_user.id, "coupon.updated", "coupon", coupon.id, updates)
    _commit(db, "Coupon code already exists or coupon values conflict")
    db.refresh(coupon)
    return coupon


@router.delete("/coupons/{coupon_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_coupon(coupon_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    coupon = db.query(ext.Coupon).filter(ext.Coupon.id == coupon_id).with_for_update().first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    if db.query(ext.CouponUsage.id).filter(ext.CouponUsage.coupon_id == coupon_id).first():
        raise HTTPException(status_code=409, detail="Coupon has usage history; deactivate it instead")
    _audit(db, current_user.id, "coupon.deleted", "coupon", coupon.id, {"code": coupon.code})
    db.delete(coupon)
    db.commit()
    return None


# Reviews and refunds are moderated/tracked here; no unsupported money movement is attempted.
@router.get("/reviews")
def list_reviews(skip: int = 0, limit: int = 100, review_status: Optional[str] = None, product_id: Optional[int] = None,
                 db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    query = db.query(ext.Review)
    if review_status:
        query = query.filter(ext.Review.status == review_status)
    if product_id is not None:
        query = query.filter(ext.Review.product_id == product_id)
    skip, limit = _page(skip, limit)
    return query.order_by(ext.Review.created_at.desc()).offset(skip).limit(limit).all()


@router.patch("/reviews/{review_id}")
def moderate_review(review_id: int, data: schemas.ReviewModeration, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    review = db.query(ext.Review).filter(ext.Review.id == review_id).with_for_update().first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    review.status = data.status
    _audit(db, current_user.id, "review.moderated", "review", review.id, {"status": data.status})
    db.commit()
    db.refresh(review)
    return review


@router.get("/refunds")
def list_refunds(skip: int = 0, limit: int = 100, refund_status: Optional[str] = None, order_id: Optional[int] = None,
                 db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    query = db.query(ext.Refund)
    if refund_status:
        query = query.filter(ext.Refund.status == refund_status)
    if order_id is not None:
        query = query.filter(ext.Refund.order_id == order_id)
    skip, limit = _page(skip, limit)
    return query.order_by(ext.Refund.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/refunds/{refund_id}")
def get_refund(refund_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    refund = db.query(ext.Refund).filter(ext.Refund.id == refund_id).first()
    if not refund:
        raise HTTPException(status_code=404, detail="Refund not found")
    return refund


# Notifications and audit logs are read/acknowledge APIs only.
@router.get("/notifications")
def list_notifications(skip: int = 0, limit: int = 100, unread_only: bool = False,
                       db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    query = db.query(ext.Notification)
    if unread_only:
        query = query.filter(ext.Notification.read_at.is_(None))
    skip, limit = _page(skip, limit)
    return query.order_by(ext.Notification.created_at.desc()).offset(skip).limit(limit).all()


@router.patch("/notifications/{notification_id}/read")
def mark_notification_read(notification_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    notification = db.query(ext.Notification).filter(ext.Notification.id == notification_id).with_for_update().first()
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notification.read_at is None:
        notification.read_at = datetime.utcnow()
        db.commit()
        db.refresh(notification)
    return notification


@router.get("/audit-logs")
def list_audit_logs(skip: int = 0, limit: int = 100, resource_type: Optional[str] = None,
                    db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    query = db.query(ext.AuditLog)
    if resource_type:
        query = query.filter(ext.AuditLog.resource_type == resource_type)
    skip, limit = _page(skip, limit)
    return query.order_by(ext.AuditLog.created_at.desc()).offset(skip).limit(limit).all()


# Role records are inspectable, while assignments/authorization remain on the existing admin flag.
@router.get("/roles")
def list_roles(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_admin_user)):
    skip, limit = _page(skip, limit)
    return db.query(ext.Role).order_by(ext.Role.name.asc()).offset(skip).limit(limit).all()
