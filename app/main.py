from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.db.mongo import close_mongo, connect_mongo
from app.services.seed import seed_products_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
  await connect_mongo()
  await seed_products_if_empty()
  yield
  await close_mongo()


app = FastAPI(title="IntelliCart API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
  CORSMiddleware,
  # Explicit localhost origins are required when allow_credentials=True
  allow_origins=[
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ],
  allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
  allow_credentials=True,
  allow_methods=["*"],
  allow_headers=["*"],
)


@app.middleware("http")
async def log_preflight(request, call_next):
  if request.method == "OPTIONS":
    print(
      "CORS preflight:",
      {
        "path": request.url.path,
        "origin": request.headers.get("origin"),
        "acr_method": request.headers.get("access-control-request-method"),
        "acr_headers": request.headers.get("access-control-request-headers"),
      },
    )
  return await call_next(request)

app.include_router(api_router, prefix="/api/v1")
