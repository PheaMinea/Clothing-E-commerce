import json
import sqlite3
from datetime import datetime
from app.database import engine, Base, SessionLocal
from app import models

def migrate():
    print("Recreating tables in MySQL database...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully in MySQL.")

    sqlite_db_path = "database.db"
    try:
        s_conn = sqlite3.connect(sqlite_db_path)
        s_conn.row_factory = sqlite3.Row
        s_cur = s_conn.cursor()
    except Exception as e:
        print(f"Could not connect to SQLite database ({sqlite_db_path}): {e}")
        return

    mysql_db = SessionLocal()

    try:
        # Migrate Users
        s_cur.execute("SELECT * FROM users")
        users = s_cur.fetchall()
        for u in users:
            existing = mysql_db.query(models.User).filter(models.User.email == u["email"]).first()
            if not existing:
                user_obj = models.User(
                    id=u["id"],
                    email=u["email"],
                    password=u["password"],
                    full_name=u["full_name"],
                    is_admin=bool(u["is_admin"]),
                    created_at=datetime.fromisoformat(u["created_at"]) if u["created_at"] else None
                )
                mysql_db.merge(user_obj)
        mysql_db.commit()
        print(f"Migrated {len(users)} users.")

        # Migrate Products
        s_cur.execute("SELECT * FROM products")
        products = s_cur.fetchall()
        for p in products:
            colors = json.loads(p["colors"]) if p["colors"] and isinstance(p["colors"], str) else p["colors"]
            sizes = json.loads(p["sizes"]) if p["sizes"] and isinstance(p["sizes"], str) else p["sizes"]
            prod_obj = models.Product(
                id=p["id"],
                name=p["name"],
                description=p["description"],
                regular_price=p["regular_price"],
                discount_percent=p["discount_percent"],
                final_price=p["final_price"],
                category=p["category"],
                colors=colors,
                sizes=sizes,
                image_url=p["image_url"],
                stock_quantity=p["stock_quantity"],
                created_at=datetime.fromisoformat(p["created_at"]) if p["created_at"] else None,
                updated_at=datetime.fromisoformat(p["updated_at"]) if p["updated_at"] else None
            )
            mysql_db.merge(prod_obj)
        mysql_db.commit()
        print(f"Migrated {len(products)} products.")

        # Migrate Orders
        s_cur.execute("SELECT * FROM orders")
        orders = s_cur.fetchall()
        for o in orders:
            p_data = json.loads(o["payment_data"]) if o["payment_data"] and isinstance(o["payment_data"], str) else o["payment_data"]
            order_obj = models.Order(
                id=o["id"],
                transaction_id=o["transaction_id"],
                user_id=o["user_id"],
                customer_name=o["customer_name"],
                customer_email=o["customer_email"],
                customer_phone=o["customer_phone"],
                shipping_address=o["shipping_address"],
                total_amount=o["total_amount"],
                status=o["status"],
                payment_status=o["payment_status"],
                payment_data=p_data,
                created_at=datetime.fromisoformat(o["created_at"]) if o["created_at"] else None,
                updated_at=datetime.fromisoformat(o["updated_at"]) if o["updated_at"] else None
            )
            mysql_db.merge(order_obj)
        mysql_db.commit()
        print(f"Migrated {len(orders)} orders.")

        # Migrate Order Items
        s_cur.execute("SELECT * FROM order_items")
        order_items = s_cur.fetchall()
        for item in order_items:
            item_obj = models.OrderItem(
                id=item["id"],
                order_id=item["order_id"],
                product_id=item["product_id"],
                product_name=item["product_name"],
                quantity=item["quantity"],
                price=item["price"],
                color=item["color"],
                size=item["size"]
            )
            mysql_db.merge(item_obj)
        mysql_db.commit()
        print(f"Migrated {len(order_items)} order items.")

        print("\nAll data successfully migrated from SQLite to MySQL database!")
    except Exception as e:
        mysql_db.rollback()
        print(f"Migration error: {e}")
    finally:
        mysql_db.close()
        s_conn.close()

if __name__ == "__main__":
    migrate()
