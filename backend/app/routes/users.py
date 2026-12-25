from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from typing import List
from .. import schemas, auth, crud
from ..database import get_db
from ..models import User, Order

router = APIRouter(tags=["users"])


@router.post("", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
def create_customer(
    data: schemas.AdminCustomerCreate,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user),
):
    """Create a non-admin customer from the protected admin interface."""
    user = User(email=str(data.email), full_name=data.full_name.strip(), password=auth.get_password_hash(data.password), is_admin=False)
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account already exists for this email") from exc
    db.refresh(user)
    return user

@router.get("/", response_model=List[schemas.User])
@router.get("", response_model=List[schemas.User])
async def get_users(
    skip: int = 0,
    limit: int = 100,
    search: str = None,
    is_admin: bool = None,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get all users (admin only)"""
    try:
        query = db.query(User)
        if search:
            term = f"%{search.strip()}%"
            query = query.filter(or_(User.full_name.ilike(term), User.email.ilike(term)))
        if is_admin is not None:
            query = query.filter(User.is_admin == is_admin)
        users = query.order_by(User.created_at.desc()).offset(max(skip, 0)).limit(min(max(limit, 1), 200)).all()
        
        # Add order count to each user
        result = []
        for user in users:
            order_count = db.query(Order).filter(Order.user_id == user.id).count()
            user_dict = {
                "id": user.id,
                "email": user.email,
                "full_name": user.full_name,
                "is_admin": user.is_admin,
                "created_at": user.created_at,
                "orders": [{"id": o.id} for o in user.orders] if hasattr(user, 'orders') else []
            }
            result.append(user_dict)
        
        return result
    except Exception as e:
        print(f"Error getting users: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.get("/{user_id}", response_model=schemas.User)
@router.get("/{user_id}/", response_model=schemas.User)
async def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get a specific user by ID (admin only)"""
    try:
        user = crud.get_user_by_id(db, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting user: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.put("/{user_id}", response_model=schemas.User)
@router.put("/{user_id}/", response_model=schemas.User)
async def update_user(
    user_id: int,
    user_update: schemas.UserAdminUpdate,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Update a user (admin only)"""
    try:
        user = crud.get_user_by_id(db, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        update_data = user_update.model_dump(exclude_unset=True)
        if not update_data:
            raise HTTPException(status_code=422, detail="No supported user fields were provided")
        updated_user = crud.update_user_profile(db, user_id, update_data)
        return updated_user
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error updating user: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/{user_id}/", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Delete a user (admin only)"""
    try:
        user = crud.get_user_by_id(db, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Don't allow deleting yourself or other admins
        if user.id == current_user.id:
            raise HTTPException(status_code=400, detail="Cannot delete your own account")
        
        if user.is_admin:
            raise HTTPException(status_code=400, detail="Cannot delete admin users")
        
        db.delete(user)
        try:
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise HTTPException(status_code=409, detail="User has related records and cannot be deleted") from exc
        return {"ok": True}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting user: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.get("/{user_id}/orders", response_model=List[schemas.Order])
@router.get("/{user_id}/orders/", response_model=List[schemas.Order])
async def get_user_orders(
    user_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get all orders for a specific user (admin only)"""
    try:
        user = crud.get_user_by_id(db, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        orders = crud.get_orders_by_user(db, user_id, skip=skip, limit=limit)
        return orders
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting user orders: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

