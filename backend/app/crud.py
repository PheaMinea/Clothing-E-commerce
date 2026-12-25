from sqlalchemy.orm import Session
from sqlalchemy import func
from . import models, schemas
from .auth import get_password_hash
from .models_extensions import Payment
import hashlib
import secrets
from decimal import Decimal, InvalidOperation
from datetime import datetime
from typing import Optional, List, Dict, Any
from .config import Config

# User CRUD
def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def get_user_by_id(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        password=hashed_password,
        full_name=user.full_name,
        is_admin=False
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def create_admin_user(db: Session):
    admin = get_user_by_email(db, Config.ADMIN_EMAIL)
    if not admin:
        hashed_password = get_password_hash(Config.ADMIN_PASSWORD)
        db_admin = models.User(
            email=Config.ADMIN_EMAIL,
            password=hashed_password,
            full_name="Admin User",
            is_admin=True
        )
        db.add(db_admin)
        db.commit()
        db.refresh(db_admin)
        return db_admin
    return admin

def update_user_profile(db: Session, user_id: int, user_update: dict):
    user = get_user_by_id(db, user_id)
    if user:
        for key, value in user_update.items():
            setattr(user, key, value)
        db.commit()
        db.refresh(user)
    return user

# Product CRUD
def get_products(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Product).offset(skip).limit(limit).all()

def get_product(db: Session, product_id: int):
    return db.query(models.Product).filter(models.Product.id == product_id).first()

def get_products_by_category(db: Session, category: str, skip: int = 0, limit: int = 100):
    return db.query(models.Product).filter(models.Product.category == category).offset(skip).limit(limit).all()

def search_products(db: Session, query: str, skip: int = 0, limit: int = 100):
    return db.query(models.Product).filter(
        models.Product.name.contains(query) | models.Product.description.contains(query)
    ).offset(skip).limit(limit).all()

def create_product(db: Session, product: schemas.ProductCreate):
    final_price = product.regular_price * (1 - product.discount_percent / 100)
    db_product = models.Product(
        **product.dict(),
        final_price=round(final_price, 2)
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

def update_product(db: Session, product_id: int, product_update: schemas.ProductUpdate):
    db_product = get_product(db, product_id)
    if db_product:
        update_data = product_update.dict(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_product, key, value)
        
        # Recalculate final price if regular_price or discount_percent changed
        if 'regular_price' in update_data or 'discount_percent' in update_data:
            final_price = db_product.regular_price * (1 - db_product.discount_percent / 100)
            db_product.final_price = round(final_price, 2)
        
        db.commit()
        db.refresh(db_product)
    return db_product

def delete_product(db: Session, product_id: int):
    db_product = get_product(db, product_id)
    if db_product:
        db.delete(db_product)
        db.commit()
        return True
    return False

def update_stock(db: Session, product_id: int, quantity_change: int):
    product = get_product(db, product_id)
    if product:
        product.stock_quantity += quantity_change
        db.commit()
        db.refresh(product)
    return product

# Order CRUD
# Order CRUD
def create_order(db: Session, order: schemas.OrderCreate, user_id: Optional[int] = None):
    # Nonsequential public identifier; never encode user IDs or timestamps.
    transaction_id = f"ORD_{secrets.token_urlsafe(24)}"
    
    # Calculate total amount
    total_amount = 0
    order_items = []
    
    # Define test products (same as in products.py)
    TEST_PRODUCTS = [
        {
            "id": 99901,
            "name": "Test T-Shirt - $0.01",
            "final_price": 0.01,
            "stock_quantity": 100
        },
        {
            "id": 99902,
            "name": "Test Hoodie - $0.01",
            "final_price": 0.01,
            "stock_quantity": 50
        },
        {
            "id": 99903,
            "name": "Test Jeans - $0.01",
            "final_price": 0.01,
            "stock_quantity": 75
        },
        {
            "id": 99904,
            "name": "Test Sneakers - $0.01",
            "final_price": 0.01,
            "stock_quantity": 60
        },
        {
            "id": 99905,
            "name": "Test Cap - $0.01",
            "final_price": 0.01,
            "stock_quantity": 150
        }
    ]
    
    # Create a dictionary for quick lookup
    test_products_dict = {p["id"]: p for p in TEST_PRODUCTS}
    
    for item in order.items:
        product = None
        is_test_product = False
        
        # Check if it's a test product
        if item.product_id in test_products_dict:
            if Config.ENVIRONMENT == "production":
                raise ValueError("Test products are unavailable")
            test_product = test_products_dict[item.product_id]
            product = type('Product', (), {
                'id': test_product["id"],
                'name': test_product["name"],
                'final_price': test_product["final_price"],
                'stock_quantity': test_product["stock_quantity"]
            })()
            is_test_product = True
        else:
            # Get regular product from database
            product = db.query(models.Product).filter(
                models.Product.id == item.product_id
            ).with_for_update().first()
        
        if not product:
            raise ValueError(f"Product {item.product_id} not found")

        if product.colors and item.color not in product.colors:
            raise ValueError(f"Invalid color for product {product.name}")
        if product.sizes and item.size not in product.sizes:
            raise ValueError(f"Invalid size for product {product.name}")
        
        if product.stock_quantity < item.quantity:
            raise ValueError(f"Insufficient stock for product {product.name}")
        
        item_total = product.final_price * item.quantity
        total_amount += item_total
        
        # Update stock (only for database products, not for test products)
        if not is_test_product:
            product.stock_quantity -= item.quantity
            db.add(product)
        
        order_items.append({
            "product_id": item.product_id,
            "product_name": product.name,
            "quantity": item.quantity,
            "price": product.final_price,
            "color": item.color,
            "size": item.size
        })
    
    # Create order
    db_order = models.Order(
        transaction_id=transaction_id,
        user_id=user_id,
        customer_name=order.customer_name,
        customer_email=order.customer_email,
        customer_phone=order.customer_phone,
        shipping_address=order.shipping_address,
        total_amount=total_amount,
        status="pending",
        payment_status="pending"
    )
    db.add(db_order)
    db.flush()
    
    # Create order items
    for item_data in order_items:
        db_item = models.OrderItem(
            order_id=db_order.id,
            **item_data
        )
        db.add(db_item)
    
    db.commit()
    db.refresh(db_order)
    return db_order

def get_order(db: Session, order_id: int):
    return db.query(models.Order).filter(models.Order.id == order_id).first()

def get_order_by_transaction(db: Session, transaction_id: str):
    return db.query(models.Order).filter(models.Order.transaction_id == transaction_id).first()


def payment_amount_matches_order(order: models.Order, provider_data: dict) -> bool:
    """Require an authoritative provider amount before finalizing payment."""
    if not isinstance(provider_data, dict) or provider_data.get("amount") is None:
        return False
    try:
        provider_amount = Decimal(str(provider_data["amount"])).quantize(Decimal("0.01"))
        order_amount = Decimal(str(order.total_amount)).quantize(Decimal("0.01"))
    except (InvalidOperation, TypeError):
        return False
    if provider_amount != order_amount:
        return False
    provider_currency = provider_data.get("currency")
    if not provider_currency or str(provider_currency).upper() != "USD":
        return False
    provider_transaction = provider_data.get("transaction_id")
    return provider_transaction is None or str(provider_transaction) == order.transaction_id

def get_orders(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Order).order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all()

def get_orders_by_user(db: Session, user_id: int, skip: int = 0, limit: int = 100):
    return db.query(models.Order).filter(models.Order.user_id == user_id).order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all()

def get_user_orders(db: Session, user_id: int, skip: int = 0, limit: int = 100):
    return get_orders_by_user(db, user_id, skip, limit)

def update_order_status(db: Session, order_id: int, status: str):
    order = get_order(db, order_id)
    if order:
        order.status = status
        db.commit()
        db.refresh(order)
    return order

def update_order_payment(db: Session, transaction_id: str, payment_data: dict, status: str):
    """Update order payment status"""
    order = db.query(models.Order).filter(
        models.Order.transaction_id == transaction_id
    ).with_for_update().first()
    if order:
        # Repeated successful provider notifications must not recreate or
        # rewrite an already finalized payment record.
        if order.payment_status in {"success", "paid", "succeeded"} and status == "success":
            return order
        old_status = order.payment_status
        old_order_status = order.status
        
        order.payment_status = status
        if status == "success":
            order.status = "paid"  # Automatically update order status to paid
        order.payment_data = payment_data

        normalized_status = "succeeded" if status == "success" else status
        provider_transaction_id = (
            payment_data.get("payment_id") or
            payment_data.get("provider_transaction_id") or
            payment_data.get("transaction_id") or
            order.transaction_id
        )
        payment = db.query(Payment).filter(Payment.order_id == order.id).with_for_update().first()
        if payment is None:
            payment = Payment(
                order_id=order.id,
                provider="KHQR",
                provider_transaction_id=str(provider_transaction_id),
                amount=order.total_amount,
                currency="USD",
                status=normalized_status,
                response_data=payment_data,
                paid_at=datetime.utcnow() if normalized_status == "succeeded" else None,
            )
            db.add(payment)
        else:
            payment.provider_transaction_id = str(provider_transaction_id)
            payment.amount = order.total_amount
            payment.status = normalized_status
            payment.response_data = payment_data
            if normalized_status == "succeeded" and payment.paid_at is None:
                payment.paid_at = datetime.utcnow()
        
        db.commit()
        db.refresh(order)
        
        # Log the update for debugging
        print(f"=== PAYMENT UPDATE ===")
        print(f"Transaction: {transaction_id}")
        print(f"Payment status changed: {old_status} -> {order.payment_status}")
        print(f"Order status changed: {old_order_status} -> {order.status}")
        print(f"=====================")
        
    return order

def get_orders_by_status(db: Session, status: str, skip: int = 0, limit: int = 100):
    return db.query(models.Order).filter(models.Order.status == status).order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all()

def get_orders_by_date_range(db: Session, start_date: datetime, end_date: datetime, skip: int = 0, limit: int = 100):
    return db.query(models.Order).filter(
        models.Order.created_at >= start_date,
        models.Order.created_at <= end_date
    ).order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all()

# Order Items CRUD
def get_order_items(db: Session, order_id: int):
    return db.query(models.OrderItem).filter(models.OrderItem.order_id == order_id).all()

def get_order_item(db: Session, item_id: int):
    return db.query(models.OrderItem).filter(models.OrderItem.id == item_id).first()

# Dashboard/Statistics CRUD
def get_total_sales(db: Session):
    result = db.query(func.sum(models.Order.total_amount)).filter(models.Order.payment_status == "success").scalar()
    return result or 0

def get_total_orders(db: Session):
    return db.query(models.Order).count()

def get_total_products(db: Session):
    return db.query(models.Product).count()

def get_total_users(db: Session):
    return db.query(models.User).count()

def get_recent_orders(db: Session, limit: int = 10):
    return db.query(models.Order).order_by(models.Order.created_at.desc()).limit(limit).all()

def get_top_products(db: Session, limit: int = 10):
    # This is a complex query that might need adjustment based on your needs
    from sqlalchemy import func
    return db.query(
        models.Product,
        func.sum(models.OrderItem.quantity).label('total_sold')
    ).join(models.OrderItem).join(models.Order).filter(
        models.Order.payment_status == "success"
    ).group_by(models.Product.id).order_by(func.sum(models.OrderItem.quantity).desc()).limit(limit).all()

# KHQR Payment helpers
def generate_payment_hash(secret_key: str, transaction_id: str, amount: float, success_url: str, remark: str):
    raw_string = secret_key + transaction_id + str(amount) + success_url + remark
    return hashlib.sha1(raw_string.encode()).hexdigest()

def generate_verify_hash(profile_key: str, transaction_id: str):
    return hashlib.sha1((profile_key + transaction_id).encode()).hexdigest()

# Validation helpers
def validate_stock(db: Session, items: List[dict]):
    for item in items:
        product = get_product(db, item['product_id'])
        if not product or product.stock_quantity < item['quantity']:
            return False, product
    return True, None

def calculate_order_total(db: Session, items: List[dict]):
    total = 0
    for item in items:
        product = get_product(db, item['product_id'])
        if product:
            total += product.final_price * item['quantity']
    return total
