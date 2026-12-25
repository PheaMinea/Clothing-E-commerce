from pydantic import BaseModel, EmailStr, Field, model_validator
from decimal import Decimal
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime

# User schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str

class UserCreate(UserBase):
    password: str = Field(min_length=12, max_length=72)

    @model_validator(mode="after")
    def validate_password_bytes(self):
        if len(self.password.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes")
        return self

class AdminCustomerCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=12, max_length=72)

    @model_validator(mode="after")
    def validate_password_bytes(self):
        if len(self.password.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes")
        return self


class CustomerAddressPayload(BaseModel):
    label: str = Field(default="Home", min_length=1, max_length=80)
    recipient_name: str = Field(min_length=1, max_length=255)
    phone: str = Field(min_length=5, max_length=40)
    address_line1: str = Field(min_length=1, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: str = Field(min_length=1, max_length=120)
    province: Optional[str] = Field(default=None, max_length=120)
    postal_code: Optional[str] = Field(default=None, max_length=40)
    country: str = Field(default="Cambodia", min_length=1, max_length=120)
    is_default: bool = False


class CustomerProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)


class CustomerPasswordUpdate(BaseModel):
    current_password: str = Field(min_length=1, max_length=72)
    new_password: str = Field(min_length=12, max_length=72)

    @model_validator(mode="after")
    def validate_password_bytes(self):
        if len(self.new_password.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes")
        return self


class NewsletterSubscribe(BaseModel):
    email: EmailStr

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    id: int
    is_admin: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# Product schemas
class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str
    regular_price: float = Field(gt=0)
    discount_percent: int = Field(default=0, ge=0, le=100)
    category: str
    colors: List[str]
    sizes: List[str]
    image_url: str
    stock_quantity: int = Field(default=0, ge=0)

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    regular_price: Optional[float] = Field(default=None, gt=0)
    discount_percent: Optional[int] = Field(default=None, ge=0, le=100)
    category: Optional[str] = None
    colors: Optional[List[str]] = None
    sizes: Optional[List[str]] = None
    image_url: Optional[str] = None
    stock_quantity: Optional[int] = Field(default=None, ge=0)

class Product(ProductBase):
    id: int
    final_price: float
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Order schemas
class OrderItemBase(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=1000)
    color: Optional[str] = Field(default=None, max_length=50)
    size: Optional[str] = Field(default=None, max_length=50)

class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=255)
    customer_email: EmailStr
    customer_phone: str = Field(min_length=5, max_length=50)
    shipping_address: str = Field(min_length=1, max_length=2000)
    items: List[OrderItemBase] = Field(min_length=1, max_length=100)

class OrderItem(OrderItemBase):
    id: int
    order_id: int
    product_name: str
    price: float
    
    class Config:
        from_attributes = True

class Order(BaseModel):
    id: int
    transaction_id: str
    user_id: Optional[int]
    customer_name: str
    customer_email: str
    customer_phone: str
    shipping_address: str
    total_amount: float
    status: str
    payment_status: str
    payment_data: Optional[Dict[str, Any]]
    created_at: datetime
    updated_at: Optional[datetime]
    items: List[OrderItem]
    
    class Config:
        from_attributes = True


class PublicOrderItem(BaseModel):
    product_id: Optional[int] = None
    product_name: str
    quantity: int
    price: float
    color: Optional[str] = None
    size: Optional[str] = None


class PublicOrderConfirmation(BaseModel):
    """Minimal receipt data safe to return from a public payment callback."""
    transaction_id: str
    total_amount: float
    status: str
    payment_status: str
    items: List[PublicOrderItem]

# Payment schemas
class PaymentRequest(BaseModel):
    transaction_id: str = Field(min_length=8, max_length=255)
    amount: float = Field(gt=0)
    success_url: str = Field(min_length=8, max_length=2048)
    remark: Optional[str] = Field(default="", max_length=255)

class PaymentVerify(BaseModel):
    transaction_id: str

class PaymentResponse(BaseModel):
    responseCode: int
    responseMessage: str
    data: Optional[Dict[str, Any]] = None


# Admin management schemas
class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    slug: str = Field(min_length=1, max_length=140)
    description: Optional[str] = None
    parent_id: Optional[int] = None
    is_active: bool = True

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=140)
    description: Optional[str] = None
    parent_id: Optional[int] = None
    is_active: Optional[bool] = None

class ProductImageCreate(BaseModel):
    image_url: str = Field(min_length=1, max_length=1000)
    alt_text: Optional[str] = Field(default=None, max_length=255)
    sort_order: int = Field(default=0, ge=0)
    is_primary: bool = False

class ProductVariantCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=100)
    color: Optional[str] = Field(default=None, max_length=80)
    size: Optional[str] = Field(default=None, max_length=80)
    price_override: Optional[Decimal] = Field(default=None, gt=0)
    stock_quantity: int = Field(default=0, ge=0)
    is_active: bool = True

class ProductVariantUpdate(BaseModel):
    sku: Optional[str] = Field(default=None, min_length=1, max_length=100)
    color: Optional[str] = Field(default=None, max_length=80)
    size: Optional[str] = Field(default=None, max_length=80)
    price_override: Optional[Decimal] = Field(default=None, gt=0)
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None

class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "paid", "shipped", "delivered", "cancelled"]

class UserAdminUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=255)

class InventoryAdjustment(BaseModel):
    product_id: Optional[int] = None
    variant_id: Optional[int] = None
    quantity_change: int
    reason: Literal["stock_in", "stock_out", "correction", "return", "damage"]
    note: Optional[str] = Field(default=None, max_length=500)
    reference_type: Optional[str] = Field(default=None, max_length=80)
    reference_id: Optional[str] = Field(default=None, max_length=100)

    @model_validator(mode="after")
    def validate_target_and_change(self):
        if (self.product_id is None) == (self.variant_id is None):
            raise ValueError("Provide exactly one of product_id or variant_id")
        if self.quantity_change == 0:
            raise ValueError("quantity_change cannot be zero")
        return self

class ShipmentCreate(BaseModel):
    order_id: int
    carrier: Optional[str] = Field(default=None, max_length=120)
    tracking_number: Optional[str] = Field(default=None, max_length=255)
    shipping_address_snapshot: Dict[str, Any]

class ShipmentUpdate(BaseModel):
    carrier: Optional[str] = Field(default=None, max_length=120)
    tracking_number: Optional[str] = Field(default=None, max_length=255)
    status: Optional[Literal["pending", "packed", "shipped", "in_transit", "delivered", "failed", "cancelled"]] = None

class CouponCreate(BaseModel):
    code: str = Field(min_length=1, max_length=80)
    description: Optional[str] = Field(default=None, max_length=255)
    discount_type: Literal["percent", "fixed"]
    discount_value: Decimal = Field(gt=0)
    minimum_order_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    max_uses: Optional[int] = Field(default=None, ge=0)
    per_user_limit: Optional[int] = Field(default=None, ge=1)
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    is_active: bool = True

class CouponUpdate(BaseModel):
    code: Optional[str] = Field(default=None, min_length=1, max_length=80)
    description: Optional[str] = Field(default=None, max_length=255)
    discount_type: Optional[Literal["percent", "fixed"]] = None
    discount_value: Optional[Decimal] = Field(default=None, gt=0)
    minimum_order_amount: Optional[Decimal] = Field(default=None, ge=0)
    max_uses: Optional[int] = Field(default=None, ge=0)
    per_user_limit: Optional[int] = Field(default=None, ge=1)
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    is_active: Optional[bool] = None

class ReviewModeration(BaseModel):
    status: Literal["approved", "rejected"]

class RoleCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    description: Optional[str] = Field(default=None, max_length=255)


class StoreSettingsPayload(BaseModel):
    store_name: str = Field(min_length=1, max_length=120)
    store_logo_url: Optional[str] = Field(default=None, max_length=1000)
    store_email: str = Field(min_length=3, max_length=254)
    store_phone: Optional[str] = Field(default=None, max_length=50)
    store_address: Optional[str] = Field(default=None, max_length=1000)
    currency: Literal["USD", "KHR"] = "USD"
    time_zone: Literal["Asia/Phnom_Penh", "Asia/Bangkok", "UTC", "America/New_York", "Europe/London"] = "Asia/Phnom_Penh"
    language: Literal["en", "km"] = "en"
    shipping_methods: List[Literal["standard", "express", "pickup"]] = Field(default_factory=lambda: ["standard"])
    standard_shipping_fee: float = Field(default=0, ge=0, le=100000)
    express_shipping_fee: float = Field(default=0, ge=0, le=100000)
    delivery_enabled: bool = True
    tax_enabled: bool = False
    tax_rate: float = Field(default=0, ge=0, le=100)
    email_notifications: bool = True
    system_notifications: bool = True
    theme: Literal["light", "dark"] = "light"

    @model_validator(mode="after")
    def validate_store_settings(self):
        import re
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", self.store_email):
            raise ValueError("store_email must be a valid email address")
        if self.store_logo_url and not self.store_logo_url.startswith(("https://", "http://", "/")):
            raise ValueError("store_logo_url must be an HTTP(S) URL or a local path")
        if len(self.shipping_methods) != len(set(self.shipping_methods)):
            raise ValueError("shipping_methods cannot contain duplicates")
        return self


class AdminPasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=12, max_length=72)

    @model_validator(mode="after")
    def validate_new_password(self):
        if self.current_password == self.new_password:
            raise ValueError("New password must be different from the current password")
        if len(self.new_password.encode("utf-8")) > 72:
            raise ValueError("New password must not exceed 72 UTF-8 bytes")
        return self
