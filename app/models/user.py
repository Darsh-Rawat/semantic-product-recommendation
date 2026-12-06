from datetime import datetime
from typing import TYPE_CHECKING, Optional
from sqlalchemy import TIMESTAMP, Column, func
from sqlmodel import Field, Relationship, SQLModel



class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    email: str = Field(nullable=False, unique=True)
    username: str = Field(nullable=False, unique=True)
    hashed_password: Optional[str] = Field(default=None)
    google_id: Optional[str] = Field(default=None)
    provider: str = Field(default="password")
    created_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(
            TIMESTAMP(timezone=True),
            nullable=False,
            server_default=func.now(),
        ),
    )
