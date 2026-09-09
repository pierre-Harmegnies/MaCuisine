from typing import Optional

from pydantic import BaseModel


class ArticleCreate(BaseModel):
    title: str
    content: str = ""
    tags: list[str] = []


class ArticleUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    tags: Optional[list[str]] = None
