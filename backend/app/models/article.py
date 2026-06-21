from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, Field


class ArticleCreate(BaseModel):
    title: str
    category: str = "Général"
    content: str = ""
    tags: list[str] = []


class ArticleUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    tags: Optional[list[str]] = None
