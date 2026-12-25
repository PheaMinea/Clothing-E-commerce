from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship, foreign
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True)
    password = Column(String(255))
    full_name = Column(String(255))
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    orders = relationship("Order", back_populates="user")

class Product(Base):
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), index=True)
    description = Column(Text)
    regular_price = Column(Float)
    discount_percent = Column(Integer, default=0)
    final_price = Column(Float)
    category = Column(String(100))
    colors = Column(JSON)  # Store as JSON array
    sizes = Column(JSON)   # Store as JSON array
    image_url = Column(String(500))
    stock_quantity = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    order_items = relationship("OrderItem", back_populates="product", primaryjoin="Product.id == foreign(OrderItem.product_id)")

class Order(Base):
    __tablename__ = "orders"
    
    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(255), unique=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    customer_name = Column(String(255))
    customer_email = Column(String(255))
    customer_phone = Column(String(50))
    shipping_address = Column(Text)
    total_amount = Column(Float)
    status = Column(String(50), default="pending")  # pending, paid, shipped, delivered, cancelled
    payment_status = Column(String(50), default="pending")  # pending, success, failed
    payment_data = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    user = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order")

class OrderItem(Base):
    __tablename__ = "order_items"
    
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    product_id = Column(Integer, nullable=True)
    product_name = Column(String(255))
    quantity = Column(Integer)
    price = Column(Float)
    color = Column(String(50))
    size = Column(String(50))
    
    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items", primaryjoin="foreign(OrderItem.product_id) == Product.id")