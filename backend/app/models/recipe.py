from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class SourceType(str, Enum):
    manual = "manual"
    url = "url"
    upload = "upload"


class Ingredient(BaseModel):
    name: str
    quantity: Optional[float] = None
    unit: Optional[str] = None


class Step(BaseModel):
    order: int
    description: str


class RecipeSource(BaseModel):
    type: SourceType = SourceType.manual
    url: Optional[str] = None
    original_filename: Optional[str] = None


VALID_CATEGORIES = ["Entrée froide", "Entrée chaude", "Plat", "Dessert"]


class RecipeBase(BaseModel):
    title: str
    slug: Optional[str] = None
    category: Optional[str] = None
    portions: Optional[int] = None
    prep_time_minutes: Optional[int] = None
    cook_time_minutes: Optional[int] = None
    total_time_minutes: Optional[int] = None
    calories_per_serving: Optional[int] = None
    ingredients: list[Ingredient] = []
    steps: list[Step] = []
    tags: list[str] = []
    notes: Optional[str] = None
    source: RecipeSource = Field(default_factory=RecipeSource)
    image_url: Optional[str] = None
    images: list[str] = []


class RecipeCreate(RecipeBase):
    pass


class RecipeUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    portions: Optional[int] = None
    prep_time_minutes: Optional[int] = None
    cook_time_minutes: Optional[int] = None
    total_time_minutes: Optional[int] = None
    calories_per_serving: Optional[int] = None
    ingredients: Optional[list[Ingredient]] = None
    steps: Optional[list[Step]] = None
    tags: Optional[list[str]] = None
    notes: Optional[str] = None
    image_url: Optional[str] = None


class RecipeInDB(RecipeBase):
    id: str = Field(alias="_id")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = {"populate_by_name": True}
