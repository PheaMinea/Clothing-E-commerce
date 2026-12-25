import os
from dotenv import load_dotenv
from typing import Optional, List

# Load environment variables from .env file (for local development)
load_dotenv()

class Config:
    """
    Application configuration class.
    Loads settings from environment variables with fallback defaults.
    """
    
    # ============================================
    # ENVIRONMENT
    # ============================================
    # Detect if running on Render.com
    IS_RENDER: bool = os.getenv("RENDER", "false").lower() == "true"
    ENVIRONMENT: str = "production" if os.getenv("RENDER", "false").lower() == "true" else os.getenv("ENVIRONMENT", "development")
    
    # ============================================
    # DATABASE CONFIGURATION
    # ============================================
    DB_HOST: str = os.getenv("DB_HOST", "localhost")
    DB_PORT: str = os.getenv("DB_PORT", "3306")
    DB_USER: str = os.getenv("DB_USER", "root")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "")
    DB_NAME: str = os.getenv("DB_NAME", "ecommerce_db")
    
    # Priority: explicit DATABASE_URL > constructed MySQL URL > fallback
    _env_db_url = os.getenv("DATABASE_URL")
    if _env_db_url:
        # Ensure mysql uses pymysql driver if not specified
        if _env_db_url.startswith("mysql://"):
            DATABASE_URL: str = _env_db_url.replace("mysql://", "mysql+pymysql://", 1)
        else:
            DATABASE_URL: str = _env_db_url
    else:
        # Default to MySQL in every environment unless DATABASE_URL is set.
        pwd_part = f":{DB_PASSWORD}" if DB_PASSWORD else ""
        DATABASE_URL: str = f"mysql+pymysql://{DB_USER}{pwd_part}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    
    # SQLite specific settings (only used if DATABASE_URL is sqlite)
    SQLITE_ALCHEMY_CONNECT_ARGS: dict = {"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
    
    # ============================================
    # JWT AUTHENTICATION
    # ============================================
    # Secret key for JWT token encoding - MUST be changed in production
    SECRET_KEY: str = os.getenv("SECRET_KEY", "local-development-only-change-me")
    
    # JWT encryption algorithm
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    
    # JWT token expiration time in minutes
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    
    # ============================================
    # ADMIN USER CREDENTIALS
    # ============================================
    # Default admin user created on startup
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")
    
    # ============================================
    # KHQR PAYMENT GATEWAY
    # ============================================
    # KHQR Payment Gateway URL
    KHQR_GATEWAY_URL: str = os.getenv(
        "KHQR_GATEWAY_URL", 
        "https://khqr.cc/api/payment/request"
    )
    
    # KHQR Profile ID
    KHQR_PROFILE_ID: str = os.getenv("KHQR_PROFILE_ID", "")
    
    # KHQR Secret Key
    KHQR_SECRET_KEY: str = os.getenv("KHQR_SECRET_KEY", "")
    
    # KHQR Profile Key (may be same as secret key)
    KHQR_PROFILE_KEY: str = os.getenv("KHQR_PROFILE_KEY", "")
    
    # KHQR Payment Verification URL
    KHQR_VERIFY_URL: str = os.getenv(
        "KHQR_VERIFY_URL", 
        ""
    )
    
    # ============================================
    # CORS CONFIGURATION
    # ============================================
    # Allowed origins for CORS
    CORS_ORIGINS: List[str] = [
        origin.strip() for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:3000,http://localhost:3001"
        ).split(",") if origin.strip()
    ]
    
    # Add Render frontend URL if in production
    FRONTEND_URL: Optional[str] = os.getenv("FRONTEND_URL")
    if FRONTEND_URL and FRONTEND_URL not in CORS_ORIGINS:
        CORS_ORIGINS.append(FRONTEND_URL)
    
    # ============================================
    # API CONFIGURATION
    # ============================================
    # API Version
    API_VERSION: str = "1.0.0"
    
    # API Title
    API_TITLE: str = "E-commerce Clothes API"
    
    # API Description
    API_DESCRIPTION: str = "API for E-commerce Clothing Store with KHQR Payment Integration"


# ============================================
# ENVIRONMENT-SPECIFIC CONFIGURATIONS
# ============================================

class DevelopmentConfig(Config):
    """Development environment configuration"""
    DEBUG: bool = True
    ENVIRONMENT: str = "development"


class ProductionConfig(Config):
    """Production environment configuration"""
    DEBUG: bool = False
    ENVIRONMENT: str = "production"
    
    @classmethod
    def validate_production_settings(cls):
        """Validate that production has secure settings"""
        required = {
            "DATABASE_URL": os.getenv("DATABASE_URL"),
            "SECRET_KEY": cls.SECRET_KEY,
            "KHQR_PROFILE_ID": cls.KHQR_PROFILE_ID,
            "KHQR_SECRET_KEY": cls.KHQR_SECRET_KEY,
            "KHQR_PROFILE_KEY": cls.KHQR_PROFILE_KEY,
            "KHQR_GATEWAY_URL": cls.KHQR_GATEWAY_URL,
            "KHQR_VERIFY_URL": cls.KHQR_VERIFY_URL,
            "FRONTEND_URL": cls.FRONTEND_URL,
        }
        missing = [name for name, value in required.items() if not value]
        if missing:
            raise ValueError("Missing required production settings: " + ", ".join(missing))
        if len(cls.SECRET_KEY) < 32:
            raise ValueError("SECRET_KEY must contain at least 32 characters in production")
        if cls.SECRET_KEY == "local-development-only-change-me":
            raise ValueError("A production SECRET_KEY must be explicitly configured")
        if any("localhost" in origin or "127.0.0.1" in origin for origin in cls.CORS_ORIGINS):
            raise ValueError("Production CORS_ORIGINS must not contain local development origins")


# ============================================
# CONFIGURATION FACTORY
# ============================================

def get_config():
    """
    Returns the appropriate configuration based on environment.
    Use this in your app to get the right config.
    """
    env = os.getenv("ENVIRONMENT", "development").lower()
    
    if env == "production":
        config_class = ProductionConfig
        # Validate production settings
        config_class.validate_production_settings()
    else:
        config_class = DevelopmentConfig
    
    return config_class


# Create a config instance for easy importing
config = get_config()
