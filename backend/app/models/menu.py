from typing import Optional

from pydantic import BaseModel, Field

DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]
MEALS = ["Déjeuner", "Dîner", "Souper"]


class MenuItem(BaseModel):
    recipe_slug: Optional[str] = None
    recipe_title: Optional[str] = None
    custom_text: Optional[str] = None


class MenuSlot(BaseModel):
    items: list[MenuItem] = Field(default_factory=list)


class WeeklyMenuCreate(BaseModel):
    name: str = "Menu de la semaine"
    week_start: Optional[str] = None


class WeeklyMenuUpdate(BaseModel):
    name: Optional[str] = None
    slots: Optional[dict[str, dict[str, MenuSlot]]] = None
    collations: Optional[dict[str, str]] = None
    notes: Optional[dict[str, str]] = None
