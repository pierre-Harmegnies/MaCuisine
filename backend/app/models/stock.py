from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel


class StockItem(BaseModel):
    name: str
    quantity: Optional[float] = None
    unit: Optional[str] = None
    date_added: Optional[str] = None
    expiry_date: Optional[str] = None
    priority: bool = False
    location: Optional[str] = None
    notes: Optional[str] = None


class StockLocationCreate(BaseModel):
    name: str


class StockLocationUpdate(BaseModel):
    name: Optional[str] = None
    items: Optional[list[StockItem]] = None
