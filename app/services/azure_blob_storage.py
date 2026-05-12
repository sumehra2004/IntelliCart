import base64
import hashlib
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import unquote, urlparse

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings


ALLOWED_IMAGE_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
}
MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024


@dataclass(frozen=True)
class BlobUploadResult:
  id: str
  url: str
  blob_name: str
  content_type: str
  size: int


class AzureBlobStorageService:
  def __init__(self, connection_string: str | None = None, container_name: str | None = None):
    self.connection_string = connection_string or settings.AZURE_STORAGE_CONNECTION_STRING
    self.container_name = container_name or settings.AZURE_STORAGE_CONTAINER

  def _container_client(self):
    if not self.connection_string or not self.container_name:
      raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Azure Blob Storage credentials are not configured.",
      )
    try:
      from azure.storage.blob import BlobServiceClient, ContentSettings
    except ImportError as exc:
      raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Azure Blob Storage SDK is not installed. Install azure-storage-blob.",
      ) from exc

    service_client = BlobServiceClient.from_connection_string(self.connection_string)
    return service_client.get_container_client(self.container_name), ContentSettings

  @staticmethod
  def encode_blob_id(blob_name: str) -> str:
    return base64.urlsafe_b64encode(blob_name.encode("utf-8")).decode("utf-8").rstrip("=")

  @staticmethod
  def decode_blob_id(blob_id: str) -> str:
    padding = "=" * (-len(blob_id) % 4)
    try:
      return base64.urlsafe_b64decode(f"{blob_id}{padding}").decode("utf-8")
    except Exception as exc:
      raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid blob id.") from exc

  async def upload_product_image(self, file: UploadFile, replace_image_url: str | None = None) -> BlobUploadResult:
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_IMAGE_TYPES:
      raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only JPG, PNG, WEBP, and GIF images are allowed.")

    data = await file.read()
    if not data:
      raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(data) > MAX_IMAGE_SIZE_BYTES:
      raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image size must be 5 MB or less.")

    suffix = ALLOWED_IMAGE_TYPES[content_type]
    original_suffix = Path(file.filename or "").suffix.lower()
    if original_suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
      suffix = ".jpg" if original_suffix == ".jpeg" else original_suffix

    file_hash = hashlib.sha256(data).hexdigest()
    blob_name = f"products/{file_hash}{suffix}"
    container_client, content_settings_cls = self._container_client()

    try:
      if not container_client.exists():
        container_client.create_container(public_access="blob")
      else:
        try:
          container_client.set_container_access_policy(public_access="blob")
        except Exception:
          # Some Azure accounts disallow public access at the account level.
          # The direct blob URL is still returned; account policy controls visibility.
          pass

      blob_client = container_client.get_blob_client(blob_name)
      if not blob_client.exists():
        blob_client.upload_blob(
          data,
          overwrite=False,
          content_settings=content_settings_cls(content_type=content_type),
        )

      if replace_image_url:
        old_blob_name = self.blob_name_from_url(replace_image_url)
        if old_blob_name and old_blob_name != blob_name:
          self.delete_blob(old_blob_name)

      return BlobUploadResult(
        id=self.encode_blob_id(blob_name),
        url=blob_client.url,
        blob_name=blob_name,
        content_type=content_type,
        size=len(data),
      )
    except HTTPException:
      raise
    except Exception as exc:
      raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Azure Blob upload failed.") from exc

  def delete_product_image(self, blob_id: str) -> dict:
    blob_name = self.decode_blob_id(blob_id)
    self.delete_blob(blob_name)
    return {"ok": True, "id": blob_id}

  def delete_blob(self, blob_name: str) -> None:
    container_client, _ = self._container_client()
    try:
      container_client.get_blob_client(blob_name).delete_blob(delete_snapshots="include")
    except Exception:
      # Deletion is idempotent for callers: a missing blob should not break product edits.
      return

  def blob_name_from_url(self, url: str) -> str | None:
    if not self.container_name:
      return None
    path = unquote(urlparse(url).path).lstrip("/")
    prefix = f"{self.container_name}/"
    if not path.startswith(prefix):
      return None
    blob_name = path[len(prefix):]
    return blob_name or None
