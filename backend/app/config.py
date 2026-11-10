import os
from pydantic import BaseModel

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_DB_FILE = os.path.join(BACKEND_DIR, "healthyway.db")

class Settings(BaseModel):
    APP_NAME: str = "Healthy Way Global E-Commerce API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    
    # Database URL: defaults to SQLite file inside backend directory, supports PostgreSQL in prod
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_FILE}")
    
    # JWT Auth
    SECRET_KEY: str = os.getenv("SECRET_KEY", "healthyway-production-super-secret-jwt-key-2026-nigeria-wellness")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Paystack / Flutterwave Keys
    PAYSTACK_SECRET_KEY: str = os.getenv("PAYSTACK_SECRET_KEY", "sk_test_healthyway_demo_paystack_secret_key_10293")
    PAYSTACK_PUBLIC_KEY: str = os.getenv("PAYSTACK_PUBLIC_KEY", "pk_test_healthyway_demo_paystack_public_key_84920")
    
    # Business Rules
    FREE_SHIPPING_THRESHOLD_LAGOS: float = 250000.0  # NGN 250,000
    STOCK_RESERVATION_MINUTES: int = 15
    RETURN_WINDOW_DAYS: int = 7

settings = Settings()
