from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from typing import List, Optional
from .. import schemas, crud, auth, models
from ..database import get_db
import requests
from ..config import Config

router = APIRouter(tags=["orders"])

@router.post("/", response_model=schemas.Order, status_code=status.HTTP_201_CREATED)
@router.post("", response_model=schemas.Order, status_code=status.HTTP_201_CREATED)
async def create_order(
    order: schemas.OrderCreate,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user)
):
    """Create a new order for the authenticated customer."""
    try:
        created_order = crud.create_order(db=db, order=order, user_id=current_user.id)
        return created_order
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not create the order")

@router.get("/", response_model=List[schemas.Order])
@router.get("", response_model=List[schemas.Order])
async def read_orders(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    order_status: Optional[str] = None,
    payment_status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get all orders (admin only)"""
    try:
        query = db.query(models.Order)
        if search:
            term = f"%{search.strip()}%"
            query = query.filter(
                models.Order.transaction_id.ilike(term) |
                models.Order.customer_name.ilike(term) |
                models.Order.customer_email.ilike(term)
            )
        if order_status:
            query = query.filter(models.Order.status == order_status)
        if payment_status:
            query = query.filter(models.Order.payment_status == payment_status)
        orders = query.order_by(models.Order.created_at.desc()).offset(max(skip, 0)).limit(min(max(limit, 1), 200)).all()
        
        # Log payment statuses for debugging
        for order in orders:
            print(f"Order {order.transaction_id}: payment_status={order.payment_status}, status={order.status}")
            
        return orders
    except Exception as e:
        print(f"Error reading orders: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.get("/my-orders", response_model=List[schemas.Order])
@router.get("/my-orders/", response_model=List[schemas.Order])
async def get_my_orders(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user)
):
    """Get current user's orders"""
    try:
        orders = crud.get_orders_by_user(db, current_user.id, skip=skip, limit=limit)
        return orders
    except Exception as e:
        print(f"Error reading user orders: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.get("/{order_id}/tracking")
def get_order_tracking(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user),
):
    from .. import models_extensions as ext
    order = crud.get_order(db, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if not current_user.is_admin and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this order")
    shipments = db.query(ext.Shipment).filter(ext.Shipment.order_id == order_id).order_by(ext.Shipment.created_at.desc()).all()
    return {
        "id": order.id,
        "transaction_id": order.transaction_id,
        "status": order.status,
        "payment_status": order.payment_status,
        "shipping_address": order.shipping_address,
        "created_at": order.created_at,
        "total_amount": order.total_amount,
        "items": [{"id": item.id, "product_name": item.product_name, "quantity": item.quantity,
                   "price": item.price, "color": item.color, "size": item.size} for item in order.items],
        "shipments": [{"carrier": shipment.carrier, "tracking_number": shipment.tracking_number,
                       "status": shipment.status, "shipped_at": shipment.shipped_at,
                       "delivered_at": shipment.delivered_at} for shipment in shipments],
    }


@router.get("/{order_id}", response_model=schemas.Order)
@router.get("/{order_id}/", response_model=schemas.Order)
async def read_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user)
):
    """Get a specific order by ID"""
    try:
        order = crud.get_order(db, order_id)
        if order is None:
            raise HTTPException(status_code=404, detail="Order not found")
        
        # Check if user is admin or order belongs to user
        if not current_user.is_admin and order.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to view this order")
        
        # If order has pending payment, check with gateway
        if order.payment_status == 'pending':
            try:
                # Verify with payment gateway
                hash_value = crud.generate_verify_hash(Config.KHQR_PROFILE_KEY, order.transaction_id)
                
                post_data = {
                    'transaction_id': order.transaction_id,
                    'hash': hash_value
                }
                
                response = requests.post(Config.KHQR_VERIFY_URL, data=post_data, timeout=5)
                result = response.json()
                
                if result.get('responseCode') == 0:
                    payment_data = result.get('data', {})
                    if payment_data.get('status', '').lower() == 'success' and crud.payment_amount_matches_order(order, payment_data):
                        # Update order if payment is successful
                        order = crud.update_order_payment(
                            db,
                            order.transaction_id,
                            payment_data,
                            'success'
                        )
                        print(f"Auto-updated order {order.transaction_id} to paid")
            except Exception as e:
                print(f"Error auto-verifying payment: {e}")
                # Don't fail the request if verification fails
        
        return order
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error reading order: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.get("/transaction/{transaction_id}", response_model=schemas.PublicOrderConfirmation)
@router.get("/transaction/{transaction_id}/", response_model=schemas.PublicOrderConfirmation)
def get_order_by_transaction(
    transaction_id: str,
    db: Session = Depends(get_db)
):
    """Return minimal receipt data for the public payment return page."""
    try:
        order = crud.get_order_by_transaction(db, transaction_id)
        if order is None:
            raise HTTPException(status_code=404, detail="Order not found")
        
        return {
            "transaction_id": order.transaction_id,
            "total_amount": order.total_amount,
            "status": order.status,
            "payment_status": order.payment_status,
            "items": [{"product_id": item.product_id, "product_name": item.product_name, "quantity": item.quantity,
                       "price": item.price, "color": item.color, "size": item.size}
                      for item in order.items],
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error reading order by transaction: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

@router.post("/verify-payment", response_model=dict)
@router.post("/verify-payment/", response_model=dict)
async def verify_payment(
    verify_data: schemas.PaymentVerify,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user),
):
    """Verify payment for an order"""
    try:
        print(f"Verifying payment for transaction: {verify_data.transaction_id}")
        
        # Check if order exists
        order = crud.get_order_by_transaction(db, verify_data.transaction_id)
        if not order:
            return {
                "success": False,
                "verified": False,
                "message": "Order not found"
            }

        if not current_user.is_admin and order.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to verify this order")
        
        print(f"Current order state: payment_status={order.payment_status}, status={order.status}")
        
        # Prepare verification request
        hash_value = crud.generate_verify_hash(Config.KHQR_PROFILE_KEY, verify_data.transaction_id)
        
        post_data = {
            'transaction_id': verify_data.transaction_id,
            'hash': hash_value
        }
        
        # Send verification request
        response = requests.post(Config.KHQR_VERIFY_URL, data=post_data, timeout=10)
        result = response.json()
        
        # Check payment status
        is_paid = (
            result.get('responseCode') == 0 and
            result.get('data', {}).get('status', '').lower() == 'success'
        )
        
        if is_paid:
            if not crud.payment_amount_matches_order(order, result.get("data", {})):
                raise HTTPException(status_code=409, detail="Provider payment amount does not match the order")
            # Update order in database
            updated_order = crud.update_order_payment(
                db, 
                verify_data.transaction_id,
                result.get('data'),
                'success'
            )
            
            if updated_order:
                return {
                    "success": True,
                    "verified": True,
                    "message": "Payment verified successfully",
                    "amount": result.get('data', {}).get('amount'),
                    "order": {
                        "id": updated_order.id,
                        "transaction_id": updated_order.transaction_id,
                        "status": updated_order.status,
                        "payment_status": updated_order.payment_status
                    }
                }
        
        return {
            "success": True,
            "verified": False,
            "message": "Payment not completed",
            "current_status": order.payment_status
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error verifying payment: {e}")
        raise HTTPException(status_code=502, detail="Could not verify payment with the provider")

@router.patch("/{order_id}/status", response_model=schemas.Order)
@router.patch("/{order_id}/status/", response_model=schemas.Order)
async def update_order_status(
    order_id: int,
    status_update: schemas.OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Update order status (admin only)"""
    try:
        order = db.query(models.Order).filter(
            models.Order.id == order_id
        ).with_for_update().first()
        if order is None:
            raise HTTPException(status_code=404, detail="Order not found")

        if order.status == "cancelled" and status_update.status != "cancelled":
            raise HTTPException(status_code=409, detail="Cancelled orders cannot be reopened")

        if status_update.status == "cancelled" and order.status != "cancelled":
            if order.payment_status in {"success", "paid", "succeeded"}:
                raise HTTPException(status_code=409, detail="Paid orders require a verified refund before cancellation")
            for item in order.items:
                if item.product_id is None:
                    continue
                product = db.query(models.Product).filter(
                    models.Product.id == item.product_id
                ).with_for_update().first()
                if product:
                    product.stock_quantity = (product.stock_quantity or 0) + item.quantity

        if status_update.status == "paid" and order.payment_status != "success":
            raise HTTPException(status_code=409, detail="Payment must be verified by the provider before marking an order paid")
        order.status = status_update.status
        db.commit()
        db.refresh(order)
        return order
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error updating order status: {e}")
        raise HTTPException(status_code=500, detail="An unexpected server error occurred.")

