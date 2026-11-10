import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import engine, Base, get_db
from app.seed_data import seed_database
from app.routers.auth_router import router as auth_router
from app.routers.catalog_router import router as catalog_router
from app.routers.cart_router import router as cart_router
from app.routers.checkout_router import router as checkout_router
from app.routers.payment_router import router as payment_router
from app.routers.order_router import router as order_router
from app.routers.return_router import router as return_router
from app.routers.admin_router import router as admin_router

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)
FRONTEND_DIR = os.path.join(PROJECT_ROOT, "frontend")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schema is created and seeded
    Base.metadata.create_all(bind=engine)
    try:
        seed_database()
    except Exception as e:
        print(f"Database seed note: {e}")
    yield

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Healthy Way Global - Enterprise E-Commerce Platform for Physical Recovery & Wellness Gear in Nigeria",
    lifespan=lifespan
)

# CORS Middleware for web frontend and mobile clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Domain Routers
app.include_router(auth_router)
app.include_router(catalog_router)
app.include_router(cart_router)
app.include_router(checkout_router)
app.include_router(payment_router)
app.include_router(order_router)
app.include_router(return_router)
app.include_router(admin_router)

# Mount Static Frontend
if os.path.exists(FRONTEND_DIR):
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

@app.get("/", tags=["Storefront & Status"])
def root_or_storefront(request: Request):
    accept_header = request.headers.get("accept", "")
    index_path = os.path.join(FRONTEND_DIR, "index.html")
    # If requested by a web browser, serve the interactive storefront
    if "text/html" in accept_header and os.path.exists(index_path):
        return FileResponse(index_path)

    return {
        "platform": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "ONLINE",
        "market": "Nigeria (NGN / ₦)",
        "docs_url": "/docs",
        "redoc_url": "/redoc",
        "storefront_url": "/store",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

@app.get("/store", include_in_schema=False)
def storefront_page():
    index_path = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {"message": "Storefront index.html not found"}

@app.get("/health", tags=["Health & Status"])
def health_check(db: Session = Depends(get_db)):
    try:
        # Check database connectivity
        db.execute(Base.metadata.tables["users"].select().limit(1))
        db_status = "HEALTHY"
    except Exception as e:
        db_status = f"UNHEALTHY: {str(e)}"

    return {
        "status": "UP",
        "database": db_status,
        "environment": settings.ENVIRONMENT,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
