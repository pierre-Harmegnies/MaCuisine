import re
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query

from app.database import get_db
from app.models.stock import StockLocationCreate, StockLocationUpdate

router = APIRouter()


@router.get("")
async def list_locations():
    db = get_db()
    locations = []
    async for doc in db.stock_locations.find().sort("name", 1):
        doc["_id"] = str(doc["_id"])
        locations.append(doc)
    return locations


@router.get("/search")
async def check_stock(names: list[str] = Query()):
    db = get_db()
    found: list[dict] = []
    all_items: list[dict] = []

    async for loc in db.stock_locations.find():
        for item in loc.get("items", []):
            all_items.append({
                "name": item["name"],
                "quantity": item.get("quantity"),
                "unit": item.get("unit"),
                "location_name": loc["name"],
                "sub_location": item.get("location"),
            })

    for search_name in names:
        search_lower = search_name.strip().lower()
        if not search_lower:
            continue
        search_words = search_lower.split()
        for stock_item in all_items:
            item_lower = stock_item["name"].lower()
            match = (
                search_lower in item_lower
                or item_lower in search_lower
                or any(w in item_lower for w in search_words if len(w) >= 3)
            )
            if match:
                found.append({
                    "search_name": search_name,
                    "stock_name": stock_item["name"],
                    "quantity": stock_item["quantity"],
                    "unit": stock_item["unit"],
                    "location_name": stock_item["location_name"],
                    "sub_location": stock_item["sub_location"],
                })

    return found


@router.post("", status_code=201)
async def create_location(data: StockLocationCreate):
    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        "name": data.name,
        "items": [],
        "created_at": now,
        "updated_at": now,
    }
    result = await db.stock_locations.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return doc


@router.get("/{location_id}")
async def get_location(location_id: str):
    db = get_db()
    doc = await db.stock_locations.find_one({"_id": ObjectId(location_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Emplacement introuvable")
    doc["_id"] = str(doc["_id"])
    return doc


@router.put("/{location_id}")
async def update_location(location_id: str, data: StockLocationUpdate):
    db = get_db()
    update_data = data.model_dump(exclude_unset=True)
    if "items" in update_data:
        update_data["items"] = [
            item if isinstance(item, dict) else item.model_dump()
            for item in update_data["items"]
        ]
    update_data["updated_at"] = datetime.now(timezone.utc)
    result = await db.stock_locations.find_one_and_update(
        {"_id": ObjectId(location_id)},
        {"$set": update_data},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Emplacement introuvable")
    result["_id"] = str(result["_id"])
    return result


@router.delete("/{location_id}", status_code=204)
async def delete_location(location_id: str):
    db = get_db()
    result = await db.stock_locations.delete_one({"_id": ObjectId(location_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Emplacement introuvable")
