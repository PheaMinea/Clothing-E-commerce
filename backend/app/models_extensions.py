"""Additive ecommerce models registered alongside the original four models.

These tables intentionally keep product/order history in the legacy tables and
add new capabilities without renaming or deleting existing columns or rows.
"""
from sqlalchemy import (
    Boolean, CHAR, CheckConstraint, Column, DateTime, ForeignKey, Index, Integer,
    JSON, Numeric, String, Text, UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from .database import Base
from .models import Order, OrderItem, Product, User


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    slug = Column(String(140), nullable=False, unique=True, index=True)
    description = Column(Text)
    parent_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"))
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())

    parent = relationship("Category", remote_side=[id], back_populates="children")
    children = relationship("Category", back_populates="parent")


class ProductImage(Base):
    __tablename__ = "product_images"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    image_url = Column(String(1000), nullable=False)
    alt_text = Column(String(255))
    sort_order = Column(Integer, nullable=False, default=0)
    is_primary = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    product = relationship("Product")


class ProductVariant(Base):
    __tablename__ = "product_variants"
    __table_args__ = (
        UniqueConstraint("product_id", "sku", name="uq_product_variants_product_sku"),
        CheckConstraint("stock_quantity >= 0", name="ck_product_variants_stock_nonnegative"),
        Index("ix_product_variants_product_active", "product_id", "is_active"),
    )

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    sku = Column(String(100), nullable=False, unique=True, index=True)
    color = Column(String(80))
    size = Column(String(80))
    price_override = Column(Numeric(12, 2))
    stock_quantity = Column(Integer, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())
    product = relationship("Product")


class Cart(Base):
    __tablename__ = "carts"
    __table_args__ = (
        CheckConstraint("status IN ('active', 'converted', 'abandoned')", name="ck_carts_status"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    guest_token = Column(String(128), unique=True, index=True)
    status = Column(String(20), nullable=False, default="active", index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User")
    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = "cart_items"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_cart_items_quantity_positive"),
        Index("ix_cart_items_cart_product", "cart_id", "product_id"),
    )

    id = Column(Integer, primary_key=True, index=True)
    cart_id = Column(Integer, ForeignKey("carts.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="RESTRICT"), nullable=False)
    variant_id = Column(Integer, ForeignKey("product_variants.id", ondelete="SET NULL"))
    quantity = Column(Integer, nullable=False, default=1)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    cart = relationship("Cart", back_populates="items")
    product = relationship("Product")
    variant = relationship("ProductVariant")


class Address(Base):
    __tablename__ = "addresses"
    __table_args__ = (
        CheckConstraint("address_type IN ('shipping', 'billing', 'both')", name="ck_addresses_type"),
        Index("ix_addresses_user_default", "user_id", "is_default"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    label = Column(String(80))
    address_type = Column(String(16), nullable=False, default="shipping")
    full_name = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=False)
    address_line1 = Column(String(255), nullable=False)
    address_line2 = Column(String(255))
    city = Column(String(120), nullable=False)
    region = Column(String(120))
    postal_code = Column(String(32))
    country_code = Column(CHAR(2), nullable=False, default="KH")
    is_default = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User")


class PaymentMethod(Base):
    __tablename__ = "payment_methods"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), nullable=False, unique=True)
    name = Column(String(120), nullable=False)
    provider = Column(String(120), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True, index=True)
    metadata_json = Column(JSON)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())


class Payment(Base):
    __tablename__ = "payments"
    __table_args__ = (
        CheckConstraint("amount >= 0", name="ck_payments_amount_nonnegative"),
        CheckConstraint("status IN ('pending', 'authorized', 'succeeded', 'failed', 'cancelled')", name="ck_payments_status"),
        Index("ix_payments_order_status", "order_id", "status"),
        UniqueConstraint("provider", "provider_transaction_id", name="uq_payments_provider_transaction"),
    )

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="RESTRICT"), nullable=False)
    payment_method_id = Column(Integer, ForeignKey("payment_methods.id", ondelete="SET NULL"))
    provider = Column(String(100), nullable=False)
    provider_transaction_id = Column(String(255))
    amount = Column(Numeric(12, 2), nullable=False)
    currency = Column(CHAR(3), nullable=False, default="USD")
    status = Column(String(20), nullable=False, default="pending")
    response_data = Column(JSON)
    paid_at = Column(DateTime)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    order = relationship("Order")
    payment_method = relationship("PaymentMethod")


class Shipment(Base):
    __tablename__ = "shipments"
    __table_args__ = (
        CheckConstraint("status IN ('pending', 'packed', 'shipped', 'in_transit', 'delivered', 'failed', 'cancelled')", name="ck_shipments_status"),
        Index("ix_shipments_order_status", "order_id", "status"),
    )

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="RESTRICT"), nullable=False)
    carrier = Column(String(120))
    tracking_number = Column(String(255), unique=True)
    status = Column(String(20), nullable=False, default="pending", index=True)
    shipping_address_snapshot = Column(JSON, nullable=False)
    shipped_at = Column(DateTime)
    delivered_at = Column(DateTime)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    order = relationship("Order")


class Coupon(Base):
    __tablename__ = "coupons"
    __table_args__ = (
        CheckConstraint("discount_type IN ('percent', 'fixed')", name="ck_coupons_discount_type"),
        CheckConstraint("discount_value > 0", name="ck_coupons_discount_positive"),
        CheckConstraint("max_uses IS NULL OR max_uses >= 0", name="ck_coupons_max_uses"),
        Index("ix_coupons_active_window", "is_active", "starts_at", "ends_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(80), nullable=False, unique=True)
    description = Column(String(255))
    discount_type = Column(String(10), nullable=False)
    discount_value = Column(Numeric(12, 2), nullable=False)
    minimum_order_amount = Column(Numeric(12, 2), nullable=False, default=0)
    max_uses = Column(Integer)
    per_user_limit = Column(Integer)
    starts_at = Column(DateTime)
    ends_at = Column(DateTime)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())


class CouponUsage(Base):
    __tablename__ = "coupon_usages"
    __table_args__ = (
        UniqueConstraint("coupon_id", "order_id", name="uq_coupon_usages_coupon_order"),
        Index("ix_coupon_usages_user_coupon", "user_id", "coupon_id"),
    )

    id = Column(Integer, primary_key=True, index=True)
    coupon_id = Column(Integer, ForeignKey("coupons.id", ondelete="RESTRICT"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="RESTRICT"), nullable=False)
    discount_amount = Column(Numeric(12, 2), nullable=False)
    used_at = Column(DateTime, nullable=False, server_default=func.now())
    coupon = relationship("Coupon")
    user = relationship("User")
    order = relationship("Order")


class Review(Base):
    __tablename__ = "reviews"
    __table_args__ = (
        CheckConstraint("rating BETWEEN 1 AND 5", name="ck_reviews_rating_range"),
        CheckConstraint("status IN ('pending', 'approved', 'rejected')", name="ck_reviews_status"),
        UniqueConstraint("user_id", "product_id", name="uq_reviews_user_product"),
        Index("ix_reviews_product_status_created", "product_id", "status", "created_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    rating = Column(Integer, nullable=False)
    title = Column(String(160))
    body = Column(Text)
    status = Column(String(16), nullable=False, default="pending", index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User")
    product = relationship("Product")


class Wishlist(Base):
    __tablename__ = "wishlists"
    __table_args__ = (Index("ix_wishlists_user_default", "user_id", "is_default"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(120), nullable=False, default="Saved items")
    is_default = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User")
    items = relationship("WishlistItem", back_populates="wishlist", cascade="all, delete-orphan")


class WishlistItem(Base):
    __tablename__ = "wishlist_items"
    __table_args__ = (
        UniqueConstraint("wishlist_id", "product_id", name="uq_wishlist_items_product"),
        Index("ix_wishlist_items_product", "product_id"),
    )

    id = Column(Integer, primary_key=True, index=True)
    wishlist_id = Column(Integer, ForeignKey("wishlists.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    variant_id = Column(Integer, ForeignKey("product_variants.id", ondelete="SET NULL"))
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    wishlist = relationship("Wishlist", back_populates="items")
    product = relationship("Product")
    variant = relationship("ProductVariant")


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (Index("ix_notifications_user_read_created", "user_id", "read_at", "created_at"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    notification_type = Column(String(80), nullable=False)
    title = Column(String(180), nullable=False)
    body = Column(Text)
    payload = Column(JSON)
    read_at = Column(DateTime)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    user = relationship("User")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_logs_resource_created", "resource_type", "resource_id", "created_at"),)

    id = Column(Integer, primary_key=True, index=True)
    actor_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    action = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(String(100))
    details = Column(JSON)
    ip_address = Column(String(45))
    user_agent = Column(String(500))
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    actor = relationship("User")


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), nullable=False, unique=True)
    description = Column(String(255))
    created_at = Column(DateTime, nullable=False, server_default=func.now())


class UserRole(Base):
    __tablename__ = "user_roles"
    __table_args__ = (Index("ix_user_roles_role_user", "role_id", "user_id"),)

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    role_id = Column(Integer, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True)
    assigned_at = Column(DateTime, nullable=False, server_default=func.now())
    assigned_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    user = relationship("User", foreign_keys=[user_id])
    role = relationship("Role")
    assigner = relationship("User", foreign_keys=[assigned_by])


class Refund(Base):
    __tablename__ = "refunds"
    __table_args__ = (
        CheckConstraint("amount > 0", name="ck_refunds_amount_positive"),
        CheckConstraint("status IN ('requested', 'pending', 'succeeded', 'failed', 'rejected')", name="ck_refunds_status"),
        Index("ix_refunds_order_status", "order_id", "status"),
    )

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="RESTRICT"), nullable=False)
    payment_id = Column(Integer, ForeignKey("payments.id", ondelete="SET NULL"))
    requested_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    amount = Column(Numeric(12, 2), nullable=False)
    currency = Column(CHAR(3), nullable=False, default="USD")
    reason = Column(Text)
    status = Column(String(16), nullable=False, default="requested", index=True)
    provider_refund_id = Column(String(255), unique=True)
    processed_at = Column(DateTime)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    order = relationship("Order")
    payment = relationship("Payment")
    requester = relationship("User")


class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"
    __table_args__ = (
        CheckConstraint("quantity_change <> 0", name="ck_inventory_transactions_nonzero"),
        CheckConstraint("product_id IS NOT NULL OR variant_id IS NOT NULL", name="ck_inventory_transactions_target"),
        Index("ix_inventory_transactions_product_created", "product_id", "created_at"),
        Index("ix_inventory_transactions_variant_created", "variant_id", "created_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="RESTRICT"))
    variant_id = Column(Integer, ForeignKey("product_variants.id", ondelete="RESTRICT"))
    quantity_change = Column(Integer, nullable=False)
    reason = Column(String(100), nullable=False)
    reference_type = Column(String(80))
    reference_id = Column(String(100))
    created_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    note = Column(String(500))
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    product = relationship("Product")
    variant = relationship("ProductVariant")
    actor = relationship("User")


class StoreSettingsRecord(Base):
    """Single-row store preferences; provider credentials stay in environment config."""
    __tablename__ = "store_settings"

    id = Column(Integer, primary_key=True, default=1)
    settings_json = Column(JSON, nullable=False)
    updated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    updated_by = relationship("User")


class CustomerAddress(Base):
    __tablename__ = "customer_addresses"
    __table_args__ = (Index("ix_customer_addresses_user_default", "user_id", "is_default"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    label = Column(String(80), nullable=False, default="Home")
    recipient_name = Column(String(255), nullable=False)
    phone = Column(String(40), nullable=False)
    address_line1 = Column(String(255), nullable=False)
    address_line2 = Column(String(255))
    city = Column(String(120), nullable=False)
    province = Column(String(120))
    postal_code = Column(String(40))
    country = Column(String(120), nullable=False, default="Cambodia")
    is_default = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User")


class NewsletterSubscriber(Base):
    __tablename__ = "newsletter_subscribers"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(254), nullable=False, unique=True, index=True)
    is_active = Column(Boolean, nullable=False, default=True)
    subscribed_at = Column(DateTime, nullable=False, server_default=func.now())
