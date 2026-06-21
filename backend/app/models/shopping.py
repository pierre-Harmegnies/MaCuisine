from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, Field


class ShoppingItem(BaseModel):
    name: str
    quantity: Optional[float] = None
    unit: Optional[str] = None
    checked: bool = False
    from_recipe: Optional[str] = None


class ShoppingListCreate(BaseModel):
    name: str = "Ma liste de courses"
    items: list[ShoppingItem] = []


class ShoppingListUpdate(BaseModel):
    name: Optional[str] = None
    items: Optional[list[ShoppingItem]] = None


class AddFromRecipesRequest(BaseModel):
    recipe_slugs: list[str]
