from fastapi import APIRouter, Depends

from app.core.auth import get_current_user
from app.db.mongo import get_db
from app.models.cart import CartOut, CartUpdate
from app.models.user import UserInDB


router = APIRouter()


@router.get("")
async def get_cart(current_user: UserInDB = Depends(get_current_user)):
  db = get_db()
  doc = await db.carts.find_one({"user_id": current_user.id})
  if not doc:
    return CartOut(user_id=current_user.id, items=[]).model_dump()
  return CartOut.model_validate(doc).model_dump()


@router.post("")
async def update_cart(payload: CartUpdate, current_user: UserInDB = Depends(get_current_user)):
  db = get_db()
  doc = {"user_id": current_user.id, "items": [i.model_dump() for i in payload.items]}
  await db.carts.update_one({"user_id": current_user.id}, {"$set": doc}, upsert=True)
  return CartOut.model_validate(doc).model_dump()


@router.delete("")
async def clear_cart(current_user: UserInDB = Depends(get_current_user)):
  db = get_db()
  await db.carts.delete_one({"user_id": current_user.id})
  return {"ok": True}

