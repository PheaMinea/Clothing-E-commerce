from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine
from .routes import auth, products, orders, payment, dashboard, users, admin, wishlist, addresses, newsletter
from datetime import datetime
from fastapi.responses import JSONResponse
from .config import config
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
import os
from pathlib import Path
from fastapi.staticfiles import StaticFiles

# Register additive ecommerce models before application routes use them.
from . import models_extensions  # noqa: F401

# Determine if docs should be shown (ONLY in development)
# Force production mode if on Render
is_render = os.getenv("RENDER", "false").lower() == "true"
is_development = config.ENVIRONMENT == "development" and not is_render

# Initialize FastAPI app - docs are COMPLETELY disabled in production
app = FastAPI(
    title=config.API_TITLE,
    version=config.API_VERSION,
    description=config.API_DESCRIPTION,
    docs_url="/docs" if is_development else None,
    redoc_url="/redoc" if is_development else None,
    openapi_url="/openapi.json" if is_development else None,
    redirect_slashes=True
)

UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Configure CORS using config
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Include routers with correct prefixes
app.include_router(auth.router, prefix="/api/auth")
app.include_router(products.router, prefix="/api/products")
app.include_router(orders.router, prefix="/api/orders")
app.include_router(payment.router, prefix="/api/payment")
app.include_router(dashboard.router, prefix="/api/dashboard")
app.include_router(users.router, prefix="/api/users")
app.include_router(admin.router, prefix="/api/admin")
app.include_router(wishlist.router)
app.include_router(addresses.router)
app.include_router(newsletter.router)

@app.get("/")
def root():
    """Root endpoint with API information"""
    return {
        "message": config.API_TITLE,
        "version": config.API_VERSION,
        "environment": config.ENVIRONMENT,
        "documentation": "Not available" if not is_development else "/docs",
        "endpoints": {
            "auth": {
                "register": "POST /api/auth/register",
                "login": "POST /api/auth/login",
                "me": "GET /api/auth/me"
            },
            "products": {
                "list": "GET /api/products",
                "detail": "GET /api/products/{id}",
                "test": "GET /api/products/test",
                "test_detail": "GET /api/products/test/{id}",
                "create": "POST /api/products (admin)",
                "update": "PUT /api/products/{id} (admin)",
                "delete": "DELETE /api/products/{id} (admin)"
            },
            "orders": {
                "create": "POST /api/orders",
                "list": "GET /api/orders (admin)",
                "my_orders": "GET /api/orders/my-orders",
                "detail": "GET /api/orders/{id}",
                "by_transaction": "GET /api/orders/transaction/{transaction_id}",
                "verify_payment": "POST /api/orders/verify-payment"
            },
            "payment": {
                "create_checkout": "POST /api/payment/create-checkout",
                "verify": "POST /api/payment/verify",
                "success": "GET /api/payment/success"
            },
            "dashboard": {
                "stats": "GET /api/dashboard/stats (admin)",
                "recent_orders": "GET /api/dashboard/recent-orders (admin)",
                "top_products": "GET /api/dashboard/top-products (admin)",
                "sales_overview": "GET /api/dashboard/sales-overview (admin)"
            },
            "users": {
                "list": "GET /api/users (admin)",
                "detail": "GET /api/users/{id} (admin)",
                "update": "PUT /api/users/{id} (admin)",
                "delete": "DELETE /api/users/{id} (admin)",
                "orders": "GET /api/users/{id}/orders (admin)"
            }
        }
    }

@app.get("/health")
def health_check():
    """Health check endpoint"""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        return JSONResponse(status_code=503, content={"status": "unhealthy", "database": "unavailable"})
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "database": "connected",
        "environment": config.ENVIRONMENT
    }

@app.get("/api/routes")
def list_routes():
    """List all registered routes (for debugging)"""
    # Only show routes in development
    if not is_development:
        return {
            "message": "Routes listing disabled in production",
            "routes": []
        }
    
    routes = []
    for route in app.routes:
        routes.append({
            "path": route.path,
            "name": route.name,
            "methods": list(route.methods) if hasattr(route, 'methods') else []
        })
    return {
        "total_routes": len(routes),
        "routes": routes
    }

@app.get("/api/test")
def test_endpoint():
    """Test endpoint to verify API is working"""
    return {
        "message": "API is working correctly",
        "status": "success",
        "timestamp": datetime.utcnow().isoformat()
    }

# Startup event
@app.on_event("startup")
async def startup_event():
    """Run on application startup"""
    print("=" * 50)
    print("STARTING UP E-COMMERCE API")
    print("=" * 50)
    print(f"Environment: {config.ENVIRONMENT}")
    print(f"Running on Render: {is_render}")
    print(f"CORS Origins: {config.CORS_ORIGINS}")
    print(f"Docs enabled: {is_development}")
    print(f"Docs URL: {'/docs' if is_development else 'DISABLED'}")
    print("=" * 50)

# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    """Run on application shutdown"""
    print("Shutting down E-commerce API...")

# Exception handlers
@app.exception_handler(404)
async def custom_404_handler(request, exc):
    return JSONResponse(
        status_code=404,
        content={
            "message": "Endpoint not found",
            "detail": "The requested endpoint was not found.",
            "path": request.url.path,
            "method": request.method
        }
    )

@app.exception_handler(500)
async def custom_500_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={
            "message": "Internal server error",
            "detail": "An unexpected server error occurred.",
            "path": request.url.path
        }
    )
