from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.core.auth import require_admin
from app.services.azure_blob_storage import AzureBlobStorageService


router = APIRouter()


@router.post("/product-image", status_code=status.HTTP_201_CREATED)
async def upload_product_image(
  file: UploadFile = File(...),
  replace_image_url: str | None = Form(default=None),
  _admin=Depends(require_admin),
):
  result = await AzureBlobStorageService().upload_product_image(file, replace_image_url)
  return {
    "id": result.id,
    "url": result.url,
    "blob_name": result.blob_name,
    "content_type": result.content_type,
    "size": result.size,
  }


@router.delete("/product-image/{id}")
async def delete_product_image(id: str, _admin=Depends(require_admin)):
  return AzureBlobStorageService().delete_product_image(id)
