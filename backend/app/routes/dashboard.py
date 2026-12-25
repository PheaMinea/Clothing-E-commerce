from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict, Any
import logging
from .. import crud, auth, schemas
from ..database import get_db
from ..models import Order, OrderItem, Product, User

router = APIRouter(tags=["dashboard"])
logger = logging.getLogger(__name__)

@router.get("/stats")
@router.get("/stats/")
async def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get dashboard statistics (admin only)"""
    try:
        # Get total sales (sum of all successful orders)
        total_sales = db.query(func.sum(Order.total_amount)).filter(Order.payment_status == "success").scalar() or 0
        
        # Get total orders count
        total_orders = db.query(Order).count()
        
        # Get total products count
        total_products = db.query(Product).count()
        
        # Get total users count (excluding admins maybe)
        total_users = db.query(User).count()
        total_customers = db.query(User).filter(User.is_admin.is_(False)).count()
        pending_orders = db.query(Order).filter(Order.status == "pending").count()
        low_stock_products = db.query(Product).filter(Product.stock_quantity <= 5).count()
        
        # Get sales by day for the last 7 days
        from datetime import datetime, timedelta
        seven_days_ago = datetime.utcnow() - timedelta(days=7)
        
        daily_sales = db.query(
            func.date(Order.created_at).label('date'),
            func.count(Order.id).label('orders'),
            func.sum(Order.total_amount).label('sales')
        ).filter(
            Order.created_at >= seven_days_ago,
            Order.payment_status == "success"
        ).group_by(
            func.date(Order.created_at)
        ).all()
        
        # Get orders by status
        orders_by_status = db.query(
            Order.status,
            func.count(Order.id).label('count')
        ).group_by(Order.status).all()
        
        return {
            "totalSales": float(total_sales),
            "totalOrders": total_orders,
            "totalProducts": total_products,
            "totalUsers": total_users,
            "totalCustomers": total_customers,
            "pendingOrders": pending_orders,
            "lowStockProducts": low_stock_products,
            "dailySales": [
                {
                    "date": str(day.date),
                    "orders": day.orders,
                    "sales": float(day.sales or 0)
                } for day in daily_sales
            ],
            "ordersByStatus": [
                {
                    "status": status.status,
                    "count": status.count
                } for status in orders_by_status
            ]
        }
    except Exception as e:
        logger.exception("Dashboard stats query failed")
        raise HTTPException(status_code=500, detail="Dashboard data is temporarily unavailable") from e

@router.get("/recent-orders")
@router.get("/recent-orders/")
async def get_recent_orders(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get recent orders (admin only)"""
    try:
        recent_orders = db.query(Order).order_by(Order.created_at.desc()).limit(limit).all()
        
        return [
            {
                "id": order.id,
                "transaction_id": order.transaction_id,
                "customer_name": order.customer_name,
                "total_amount": float(order.total_amount),
                "status": order.status,
                "payment_status": order.payment_status,
                "created_at": order.created_at.isoformat() if order.created_at else None
            }
            for order in recent_orders
        ]
    except Exception as e:
        logger.exception("Recent orders query failed")
        raise HTTPException(status_code=500, detail="Recent orders are temporarily unavailable") from e

@router.get("/top-products")
@router.get("/top-products/")
async def get_top_products(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get top selling products (admin only)"""
    try:
        top_products = db.query(
            Product,
            func.sum(OrderItem.quantity).label('total_sold'),
            func.sum(OrderItem.price * OrderItem.quantity).label('total_revenue')
        ).select_from(OrderItem).join(
            Order, Order.id == OrderItem.order_id
        ).join(
            Product, Product.id == OrderItem.product_id
        ).filter(
            Order.payment_status == "success"
        ).group_by(Product.id).order_by(
            func.sum(OrderItem.quantity).desc()
        ).limit(limit).all()
        
        return [
            {
                "id": product.id,
                "name": product.name,
                "sold": int(sold),
                "revenue": float(revenue or 0),
                "image_url": product.image_url
            }
            for product, sold, revenue in top_products
        ]
    except Exception as e:
        logger.exception("Top products aggregation query failed")
        raise HTTPException(status_code=500, detail="Top products are temporarily unavailable") from e

@router.get("/sales-overview")
@router.get("/sales-overview/")
async def get_sales_overview(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Get sales overview for the last N days (admin only)"""
    try:
        from datetime import datetime, timedelta
        start_date = datetime.utcnow() - timedelta(days=days)
        
        sales_data = db.query(
            func.date(Order.created_at).label('date'),
            func.count(Order.id).label('orders'),
            func.sum(Order.total_amount).label('sales')
        ).filter(
            Order.created_at >= start_date,
            Order.payment_status == "success"
        ).group_by(
            func.date(Order.created_at)
        ).order_by(
            func.date(Order.created_at)
        ).all()
        
        return [
            {
                "date": str(data.date),
                "orders": data.orders,
                "sales": float(data.sales or 0)
            }
            for data in sales_data
        ]
    except Exception as e:
        logger.exception("Sales overview query failed")
        raise HTTPException(status_code=500, detail="Sales overview is temporarily unavailable") from e


@router.get("/monthly-overview")
async def get_monthly_overview(
    months: int = 12,
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user)
):
    """Monthly revenue and order counts from successful orders only."""
    try:
        from datetime import datetime, timedelta
        months = min(max(months, 1), 24)
        start_date = datetime.utcnow() - timedelta(days=months * 31)
        month_key = func.date_format(Order.created_at, "%Y-%m")
        rows = db.query(
            month_key.label("month"),
            func.count(Order.id).label("orders"),
            func.sum(Order.total_amount).label("revenue"),
        ).filter(
            Order.created_at >= start_date,
            Order.payment_status == "success",
        ).group_by(month_key).order_by(month_key).all()
        return [
            {"month": row.month, "orders": int(row.orders or 0), "revenue": float(row.revenue or 0)}
            for row in rows
        ]
    except Exception as e:
        logger.exception("Monthly overview query failed")
        raise HTTPException(status_code=500, detail="Monthly dashboard data is temporarily unavailable") from e


@router.get("/orders-overview")
async def get_orders_overview(
    period: str = "30d",
    db: Session = Depends(get_db),
    current_user: schemas.User = Depends(auth.get_current_admin_user),
):
    """Order counts by day or month, including every order status."""
    try:
        from datetime import datetime, timedelta
        period = "12m" if period == "12m" else "30d"
        start_date = datetime.utcnow() - timedelta(days=365 if period == "12m" else 30)
        key = func.date_format(Order.created_at, "%Y-%m") if period == "12m" else func.date(Order.created_at)
        rows = db.query(
            key.label("period_key"),
            func.count(Order.id).label("orders"),
        ).filter(
            Order.created_at >= start_date,
        ).group_by(key).order_by(key).all()
        return [
            {"date": str(row.period_key), "orders": int(row.orders or 0)}
            for row in rows
        ]
    except Exception as e:
        logger.exception("Orders overview aggregation query failed")
        raise HTTPException(status_code=500, detail="Orders overview is temporarily unavailable") from e
