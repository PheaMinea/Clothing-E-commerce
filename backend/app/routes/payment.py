from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from decimal import Decimal, InvalidOperation
from urllib.parse import urlparse
from .. import schemas, crud, auth
from ..database import get_db
from ..config import Config
import requests
from urllib.parse import urlencode

router = APIRouter(tags=["payment"])


def verify_khqr_webhook_signature(raw_body: bytes, headers) -> bool:
    """Provider signature adapter; disabled until KHQR's official contract is known."""
    # Deliberately fail closed. Do not replace this with an assumed header or
    # signing algorithm; implement from the merchant's official KHQR docs.
    return False

@router.post("/create-checkout", response_model=dict)
@router.post("/create-checkout/", response_model=dict)
async def create_checkout_session(
    payment_data: schemas.PaymentRequest,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user),
):
    """Create a KHQR checkout session"""
    try:
        order = crud.get_order_by_transaction(db, payment_data.transaction_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        if not current_user.is_admin and order.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to pay for this order")
        if order.payment_status in {"success", "paid", "succeeded"}:
            raise HTTPException(status_code=409, detail="This order has already been paid")
        if not Config.KHQR_SECRET_KEY or not Config.KHQR_PROFILE_ID:
            raise HTTPException(status_code=503, detail="Payment provider is not configured")

        try:
            submitted_amount = Decimal(str(payment_data.amount)).quantize(Decimal("0.01"))
            authoritative_amount = Decimal(str(order.total_amount)).quantize(Decimal("0.01"))
        except (InvalidOperation, TypeError):
            raise HTTPException(status_code=422, detail="Invalid payment amount")
        if submitted_amount != authoritative_amount:
            raise HTTPException(status_code=409, detail="Payment amount does not match the order total")

        requested_url = urlparse(payment_data.success_url)
        requested_origin = f"{requested_url.scheme}://{requested_url.netloc}"
        allowed_origins = set(Config.CORS_ORIGINS)
        if Config.FRONTEND_URL:
            allowed_origins.add(Config.FRONTEND_URL.rstrip("/"))
        if requested_url.scheme not in {"http", "https"} or requested_url.username or requested_origin not in allowed_origins:
            raise HTTPException(status_code=422, detail="Success URL is not an approved frontend URL")

        # Use the database total, never a client-provided amount, when signing.
        hash_value = crud.generate_payment_hash(
            Config.KHQR_SECRET_KEY,
            payment_data.transaction_id,
            float(authoritative_amount),
            payment_data.success_url,
            payment_data.remark
        )
        
        # Build payment URL
        params = {
            'transaction_id': payment_data.transaction_id,
            'amount': float(authoritative_amount),
            'success_url': payment_data.success_url,
            'remark': payment_data.remark,
            'hash': hash_value
        }
        
        payment_url = f"{Config.KHQR_GATEWAY_URL}/{Config.KHQR_PROFILE_ID}?{urlencode(params)}"
        
        return {
            "payment_url": payment_url,
            "transaction_id": payment_data.transaction_id,
            "amount": payment_data.amount
        }
        
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=502, detail="Could not create a payment session")

@router.post("/verify", response_model=dict)
@router.post("/verify/", response_model=dict)
async def verify_payment(
    verify_data: schemas.PaymentVerify,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_active_user),
):
    """Verify payment status"""
    try:
        if not Config.KHQR_PROFILE_KEY or not Config.KHQR_VERIFY_URL:
            raise HTTPException(status_code=503, detail="Payment provider is not configured")
        print(f"Verifying payment for transaction: {verify_data.transaction_id}")
        
        # First check if order exists
        order = crud.get_order_by_transaction(db, verify_data.transaction_id)
        if not order:
            print(f"Order not found for transaction: {verify_data.transaction_id}")
            return {
                "success": False,
                "verified": False,
                "message": "Order not found",
                "transaction_id": verify_data.transaction_id
            }

        if not current_user.is_admin and order.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to verify this order")
        
        print(f"Found order: ID={order.id}, Current payment_status={order.payment_status}, status={order.status}")
        
        # Prepare verification request
        hash_value = crud.generate_verify_hash(Config.KHQR_PROFILE_KEY, verify_data.transaction_id)
        
        post_data = {
            'transaction_id': verify_data.transaction_id,
            'hash': hash_value
        }
        
        # Send verification request
        response = requests.post(Config.KHQR_VERIFY_URL, data=post_data, timeout=10)
        result = response.json()
        
        # Check if payment was successful
        if result.get('responseCode') == 0:
            payment_data = result.get('data', {})
            payment_status = payment_data.get('status', '').lower()
            
            print(f"Payment status from gateway: {payment_status}")
            
            if payment_status == 'success':
                if not crud.payment_amount_matches_order(order, payment_data):
                    raise HTTPException(status_code=409, detail="Provider payment amount does not match the order")
                # Update order in database
                updated_order = crud.update_order_payment(
                    db,
                    verify_data.transaction_id,
                    payment_data,
                    'success'
                )
                
                print(f"Order updated: payment_status={updated_order.payment_status}, status={updated_order.status}")
                
                return {
                    "success": True,
                    "verified": True,
                    "message": "Payment verified successfully",
                    "order_id": updated_order.id,
                    "order_status": updated_order.status,
                    "payment_status": updated_order.payment_status
                }
            else:
                return {
                    "success": True,
                    "verified": False,
                    "message": f"Payment status: {payment_status}",
                    "payment_status": payment_status
                }
        else:
            return {
                "success": True,
                "verified": False,
                "message": "Provider did not confirm this payment"
            }
        
    except HTTPException:
        raise
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=502, detail="Could not reach the payment provider")
    except Exception:
        raise HTTPException(status_code=502, detail="Could not verify payment with the provider")

@router.get("/success", response_model=dict)
async def payment_success(
    transaction_id: str,
    success_time: str = None,
    success_amount: str = None,
    bakong_hash: str = None,
    success_hash: str = None,
    db: Session = Depends(get_db)
):
    """Handle successful payment redirect from KHQR"""
    try:
        if not Config.KHQR_PROFILE_KEY or not Config.KHQR_VERIFY_URL:
            raise HTTPException(status_code=503, detail="Payment provider is not configured")
        # First check if order exists
        order = crud.get_order_by_transaction(db, transaction_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        
        # Verify payment with gateway
        hash_value = crud.generate_verify_hash(Config.KHQR_PROFILE_KEY, transaction_id)
        
        post_data = {
            'transaction_id': transaction_id,
            'hash': hash_value
        }
        
        response = requests.post(Config.KHQR_VERIFY_URL, data=post_data, timeout=10)
        result = response.json()
        
        if result.get('responseCode') == 0:
            payment_data = result.get('data', {})
            payment_status = payment_data.get('status', '').lower()
            
            if payment_status == 'success':
                if not crud.payment_amount_matches_order(order, payment_data):
                    raise HTTPException(status_code=409, detail="Provider payment amount does not match the order")
                # Update order
                updated_order = crud.update_order_payment(
                    db,
                    transaction_id,
                    payment_data,
                    'success'
                )
                
                print(f"Order updated successfully!")
                print(f"New payment_status: {updated_order.payment_status}")
                print(f"New status: {updated_order.status}")
                
                return {
                    "success": True,
                    "message": "Payment successful",
                    "transaction_id": transaction_id,
                    "amount": float(order.total_amount),
                    "order": {
                        "id": updated_order.id,
                        "transaction_id": updated_order.transaction_id,
                        "status": updated_order.status,
                        "payment_status": updated_order.payment_status
                    }
                }
            else:
                print(f"Payment status from gateway: {payment_status}")
                return {
                    "success": False,
                    "message": f"Payment verification failed - status: {payment_status}",
                    "transaction_id": transaction_id,
                    "payment_status": payment_status
                }
        else:
            return {
                "success": False,
                "message": "Payment verification failed",
                "transaction_id": transaction_id,
            }
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=502, detail="Could not verify payment with the provider")

@router.get("/check-status/{transaction_id}", response_model=dict)
async def check_payment_status(
    transaction_id: str,
    db: Session = Depends(get_db)
):
    """Check payment status for a transaction"""
    try:
        if not Config.KHQR_PROFILE_KEY or not Config.KHQR_VERIFY_URL:
            raise HTTPException(status_code=503, detail="Payment provider is not configured")
        print(f"Checking payment status for: {transaction_id}")
        
        # Check in database first
        order = crud.get_order_by_transaction(db, transaction_id)
        
        if order:
            print(f"Found in database: payment_status={order.payment_status}, status={order.status}")
            return {
                "transaction_id": transaction_id,
                "payment_status": order.payment_status,
                "order_status": order.status,
                "amount": float(order.total_amount),
                "found_in_db": True
            }
        
        raise HTTPException(status_code=404, detail="Order not found")

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load payment status")

@router.post("/webhook", response_model=dict)
async def payment_webhook(request: Request):
    """Fail closed until KHQR's official signature contract is configured."""
    raw_body = await request.body()
    if not verify_khqr_webhook_signature(raw_body, request.headers):
        raise HTTPException(status_code=503, detail="Verified payment webhooks are not configured")
    raise HTTPException(status_code=501, detail="Signed webhook processing is not implemented")
