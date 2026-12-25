from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from .config import config

# Prepare engine arguments
engine_kwargs = {}

if "sqlite" in config.DATABASE_URL:
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # MySQL / MariaDB connection settings
    engine_kwargs["pool_pre_ping"] = True
    engine_kwargs["pool_recycle"] = 3600

# Create engine with appropriate connection args
engine = create_engine(
    config.DATABASE_URL,
    **engine_kwargs
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    """Dependency to get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()