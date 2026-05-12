from fastapi import APIRouter

from app.agents.analyst_agent.routes import analytics
from app.agents.customer_agent.routes import chat
from app.api.v1.routes import admin, cart, debug, export, orders, products, reviews, upload, users


api_router = APIRouter()
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(products.router, prefix="/products", tags=["products"])
api_router.include_router(cart.router, prefix="/cart", tags=["cart"])
api_router.include_router(orders.router, prefix="/orders", tags=["orders"])
api_router.include_router(reviews.router, prefix="/reviews", tags=["reviews"])
api_router.include_router(upload.router, prefix="/upload", tags=["upload"])
api_router.include_router(export.router, prefix="/export", tags=["export"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
api_router.include_router(debug.router, tags=["debug"])
api_router.include_router(chat.router, tags=["customer-agent"])
api_router.include_router(analytics.router, tags=["analyst-agent"])
