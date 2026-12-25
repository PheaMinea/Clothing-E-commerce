from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional, Literal
from .. import schemas, crud, auth, models
from ..config import Config
from ..database import get_db
from datetime import datetime
from pathlib import Path
from uuid import uuid4
from sqlalchemy import func

router = APIRouter(tags=["products"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "products"
ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024


@router.post("/upload-image")
async def upload_product_image(
    image: UploadFile = File(...),
    current_user: schemas.User = Depends(auth.get_current_admin_user),
):
    """Store a validated product image and return its public media path."""
    extension = ALLOWED_IMAGE_TYPES.get(image.content_type or "")
    if not extension:
        raise HTTPException(status_code=415, detail="Choose a JPEG, PNG, WebP, or GIF image")
    content = await image.read(MAX_IMAGE_BYTES + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The selected image is empty")
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Images must be 5 MB or smaller")
    signatures = {
        "image/jpeg": lambda data: data.startswith(b"\xff\xd8\xff"),
        "image/png": lambda data: data.startswith(b"\x89PNG\r\n\x1a\n"),
        "image/webp": lambda data: len(data) >= 12 and data.startswith(b"RIFF") and data[8:12] == b"WEBP",
        "image/gif": lambda data: data.startswith((b"GIF87a", b"GIF89a")),
    }
    if not signatures[image.content_type](content):
        raise HTTPException(status_code=415, detail="The uploaded file does not match a supported image format")
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{extension}"
    (UPLOAD_DIR / filename).write_bytes(content)
    return {"image_url": f"/uploads/products/{filename}"}

# Static test products with $0.01 price
TEST_PRODUCTS = [
    {
        "id": 99901,
        "name": "Test T-Shirt - $0.01",
        "description": "Premium cotton t-shirt for payment testing - Only $0.01",
        "regular_price": 0.01,
        "discount_percent": 0,
        "final_price": 0.01,
        "category": "test",
        "colors": ["White", "Black", "Gray", "Navy"],
        "sizes": ["S", "M", "L", "XL", "XXL"],
        "image_url": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500",
        "stock_quantity": 100,
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    },
    {
        "id": 99902,
        "name": "Test Hoodie - $0.01",
        "description": "Comfortable hoodie for payment testing - Only $0.01",
        "regular_price": 0.01,
        "discount_percent": 0,
        "final_price": 0.01,
        "category": "test",
        "colors": ["Black", "Gray", "Navy"],
        "sizes": ["S", "M", "L", "XL"],
        "image_url": "https://images.unsplash.com/photo-1556909211-36987daf7b4d?w=500",
        "stock_quantity": 50,
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    },
    {
        "id": 99903,
        "name": "Test Jeans - $0.01",
        "description": "Classic denim jeans for payment testing - Only $0.01",
        "regular_price": 0.01,
        "discount_percent": 0,
        "final_price": 0.01,
        "category": "test",
        "colors": ["Blue", "Black"],
        "sizes": ["30", "32", "34", "36"],
        "image_url": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=500",
        "stock_quantity": 75,
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    },
    {
        "id": 99904,
        "name": "Test Sneakers - $0.01",
        "description": "Sporty sneakers for payment testing - Only $0.01",
        "regular_price": 0.01,
        "discount_percent": 0,
        "final_price": 0.01,
        "category": "test",
        "colors": ["White", "Black", "Red"],
        "sizes": ["7", "8", "9", "10", "11"],
        "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
        "stock_quantity": 60,
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    },
    {
        "id": 99905,
        "name": "Test Cap - $0.01",
        "description": "Stylish cap for payment testing - Only $0.01",
        "regular_price": 0.01,
        "discount_percent": 0,
        "final_price": 0.01,
        "category": "test",
        "colors": ["Black", "Navy", "Red"],
        "sizes": ["One Size"],
        "image_url": "https://images.unsplash.com/photo-1588850567238-307a446f57ca?w=500",
        "stock_quantity": 150,
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    }
]

# Handle both with and without trailing slash for GET all products
@router.get("/", response_model=List[schemas.Product])
@router.get("", response_model=List[schemas.Product])
def read_products(
    skip: int = 0, 
    limit: int = 100, 
    include_test: bool = Query(False, description="Include test products with $0.01 price"),
    search: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    size: Optional[str] = None,
    color: Optional[str] = None,
    sort_by: Literal["created_at", "name", "regular_price", "final_price", "stock_quantity", "popularity"] = "created_at",
    sort_order: Literal["asc", "desc"] = "desc",
    db: Session = Depends(get_db)
):
    """Get all products"""
    try:
        # Get regular products from database
        query = db.query(models.Product)
        if search:
            term = f"%{search.strip()}%"
            query = query.filter(
                models.Product.name.ilike(term) |
                models.Product.description.ilike(term) |
                models.Product.category.ilike(term)
            )
        if category:
            query = query.filter(models.Product.category.ilike(f"%{category.strip()}%"))
        if min_price is not None:
            query = query.filter(models.Product.final_price >= min_price)
        if max_price is not None:
            query = query.filter(models.Product.final_price <= max_price)
        if size:
            query = query.filter(models.Product.sizes.contains([size]))
        if color:
            query = query.filter(models.Product.colors.contains([color]))
        if sort_by == "popularity":
            sales = db.query(func.coalesce(func.sum(models.OrderItem.quantity), 0)).join(
                models.Order, models.Order.id == models.OrderItem.order_id
            ).filter(
                models.OrderItem.product_id == models.Product.id,
                models.Order.payment_status.in_(["paid", "success", "succeeded"]),
                models.Order.status != "cancelled",
            ).correlate(models.Product).scalar_subquery()
            query = query.order_by(sales.asc() if sort_order == "asc" else sales.desc(), models.Product.id.desc())
        else:
            sort_column = getattr(models.Product, sort_by)
            query = query.order_by(sort_column.asc() if sort_order == "asc" else sort_column.desc())
        db_products = query.offset(max(skip, 0)).limit(min(max(limit, 1), 200)).all()
        
        # Convert SQLAlchemy models to dict
        regular_products = []
        for product in db_products:
            product_dict = {
                "id": product.id,
                "name": product.name,
                "description": product.description,
                "regular_price": product.regular_price,
                "discount_percent": product.discount_percent,
                "final_price": product.final_price,
                "category": product.category,
                "colors": product.colors,
                "sizes": product.sizes,
                "image_url": product.image_url,
                "stock_quantity": product.stock_quantity,
                "created_at": product.created_at,
                "updated_at": product.updated_at
            }
            regular_products.append(product_dict)
        
        # Include test products if requested
        if include_test and Config.ENVIRONMENT != "production":
            all_products = TEST_PRODUCTS + regular_products
            return all_products[skip:skip+limit]
        
        return regular_products
    except Exception as e:
        print(f"Error in read_products: {e}")
        raise HTTPException(status_code=500, detail="Could not load products")


@router.get("/categories")
def read_product_categories(db: Session = Depends(get_db)):
    """Return category names currently represented by real products."""
    rows = db.query(models.Product.category).filter(
        models.Product.category.isnot(None),
        models.Product.category != "",
    ).distinct().order_by(models.Product.category.asc()).all()
    return [{"name": row[0], "slug": row[0].strip().lower()} for row in rows]

# Test products endpoints
@router.get("/test", response_model=List[schemas.Product])
@router.get("/test/", response_model=List[schemas.Product])
def get_test_products():
    """Get only test products with $0.01 price"""
    if Config.ENVIRONMENT == "production":
        raise HTTPException(status_code=404, detail="Not found")
    return TEST_PRODUCTS

@router.get("/test/{product_id}", response_model=schemas.Product)
@router.get("/test/{product_id}/", response_model=schemas.Product)
def get_test_product(product_id: int):
    """Get a specific test product by ID"""
    if Config.ENVIRONMENT == "production":
        raise HTTPException(status_code=404, detail="Not found")
    for product in TEST_PRODUCTS:
        if product["id"] == product_id:
            return product
    raise HTTPException(status_code=404, detail="Test product not found")


@router.get("/best-sellers")
def get_best_sellers(limit: int = Query(8, ge=1, le=24), db: Session = Depends(get_db)):
    """Return products ranked by paid order quantity; no synthetic fallback data."""
    rows = (
        db.query(models.Product, func.sum(models.OrderItem.quantity).label("units_sold"))
        .join(models.OrderItem, models.OrderItem.product_id == models.Product.id)
        .join(models.Order, models.Order.id == models.OrderItem.order_id)
        .filter(models.Order.payment_status.in_(["paid", "success", "succeeded"]))
        .filter(models.Order.status != "cancelled")
        .group_by(models.Product.id)
        .order_by(func.sum(models.OrderItem.quantity).desc(), models.Product.id.desc())
        .limit(limit)
        .all()
    )
    return [{
        "id": product.id,
        "name": product.name,
        "description": product.description,
        "regular_price": product.regular_price,
        "discount_percent": product.discount_percent,
        "final_price": product.final_price,
        "category": product.category,
        "colors": product.colors,
        "sizes": product.sizes,
        "image_url": product.image_url,
        "stock_quantity": product.stock_quantity,
        "created_at": product.created_at,
        "updated_at": product.updated_at,
        "units_sold": int(units_sold or 0),
    } for product, units_sold in rows]


@router.get("/reviews/{product_id}")
def get_approved_product_reviews(product_id: int, limit: int = Query(12, ge=1, le=50), db: Session = Depends(get_db)):
    """Expose approved review content only; customer details remain private."""
    from .. import models_extensions as ext
    rows = (
        db.query(ext.Review, models.User.full_name)
        .join(models.User, models.User.id == ext.Review.user_id)
        .filter(ext.Review.product_id == product_id, ext.Review.status == "approved")
        .order_by(ext.Review.created_at.desc())
        .limit(limit)
        .all()
    )
    return [{"id": review.id, "rating": review.rating, "title": review.title,
             "body": review.body, "customer_name": full_name, "created_at": review.created_at}
            for review, full_name in rows]


@router.get("/gallery/{product_id}")
def get_product_gallery(product_id: int, db: Session = Depends(get_db)):
    from .. import models_extensions as ext
    rows = db.query(ext.ProductImage).filter(
        ext.ProductImage.product_id == product_id
    ).order_by(ext.ProductImage.is_primary.desc(), ext.ProductImage.sort_order.asc(), ext.ProductImage.id.asc()).all()
    return [{"id": row.id, "image_url": row.image_url, "alt_text": row.alt_text, "is_primary": row.is_primary} for row in rows]

# Get single product by ID
@router.get("/{product_id}", response_model=schemas.Product)
@router.get("/{product_id}/", response_model=schemas.Product)
def read_product(
    product_id: int, 
    include_test: bool = Query(False, description="Check test products if not found in DB"),
    db: Session = Depends(get_db)
):
    """Get a specific product by ID"""
    # First check database
    product = crud.get_product(db, product_id=product_id)
    if product:
        return product
    
    # If not found in DB and include_test is True, check test products
    if include_test:
        for test_product in TEST_PRODUCTS:
            if test_product["id"] == product_id:
                return test_product
    
    raise HTTPException(status_code=404, detail="Product not found")

# Create product (admin only)
@router.post("/", response_model=schemas.Product, status_code=status.HTTP_201_CREATED)
@router.post("", response_model=schemas.Product, status_code=status.HTTP_201_CREATED)
def create_product(
    product: schemas.ProductCreate,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Create a new product (admin only)"""
    try:
        return crud.create_product(db=db, product=product)
    except Exception as e:
        print(f"Error creating product: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

# Update product (admin only)
@router.put("/{product_id}", response_model=schemas.Product)
@router.put("/{product_id}/", response_model=schemas.Product)
def update_product(
    product_id: int,
    product_update: schemas.ProductUpdate,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Update a product (admin only)"""
    try:
        product = crud.update_product(db, product_id, product_update)
        if product is None:
            raise HTTPException(status_code=404, detail="Product not found")
        return product
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error updating product: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

# Delete product (admin only)
@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/{product_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Delete a product (admin only)"""
    try:
        success = crud.delete_product(db, product_id)
        if not success:
            raise HTTPException(status_code=404, detail="Product not found")
        return {"ok": True}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting product: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")


