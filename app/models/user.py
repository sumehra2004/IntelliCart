from pydantic import AliasChoices, EmailStr, Field

from app.models.common import MongoIdMixin, MongoModel


class UserCreate(MongoModel):
  name: str = Field(min_length=2, max_length=80)
  email: EmailStr
  # Bcrypt truncates its input to 72 bytes, but the client may send longer
  # passwords; backend truncates safely before hashing.
  password: str = Field(min_length=8, max_length=256)


class UserLogin(MongoModel):
  # Accept either `email` or `username` (email string) from clients.
  email: EmailStr = Field(validation_alias=AliasChoices("email", "username"))
  password: str = Field(min_length=1, max_length=256)


class UserPublic(MongoIdMixin):
  name: str
  email: EmailStr
  is_admin: bool = False


class UserInDB(UserPublic):
  password_hash: str = Field(default="", validation_alias=AliasChoices("password_hash", "password"))
