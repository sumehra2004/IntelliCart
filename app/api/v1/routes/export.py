import logging

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import FileResponse

from app.db.mongo import get_db
from app.services.csv_export import CsvExportError, export_collection_to_csv


logger = logging.getLogger(__name__)
router = APIRouter()


async def _export_collection(collection_name: str) -> FileResponse:
  try:
    result = await export_collection_to_csv(get_db(), collection_name)
  except CsvExportError as exc:
    logger.exception("CSV export failed for %s", collection_name)
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail=str(exc),
    ) from exc

  return FileResponse(
    path=result["file_path"],
    media_type="text/csv",
    filename=result["filename"],
    headers={
      "X-Export-Collection": result["collection"],
      "X-Export-Row-Count": str(result["row_count"]),
      "X-Export-File-Path": result["file_path"],
    },
  )


@router.get("/products")
async def export_products() -> FileResponse:
  return await _export_collection("products")


@router.get("/orders")
async def export_orders() -> FileResponse:
  return await _export_collection("orders")


@router.get("/reviews")
async def export_reviews() -> FileResponse:
  return await _export_collection("reviews")
