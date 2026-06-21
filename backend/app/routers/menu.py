from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException

from app.database import get_db
from app.models.menu import DAYS, MEALS, WeeklyMenuCreate, WeeklyMenuUpdate

router = APIRouter()


def _empty_slots() -> dict:
    return {day: {meal: {"recipe_slug": None, "recipe_title": None, "custom_text": None} for meal in MEALS} for day in DAYS}


@router.get("")
async def list_all():
    db = get_db()
    menus = []
    async for doc in db.menus.find().sort("created_at", -1):
        doc["_id"] = str(doc["_id"])
        menus.append(doc)
    return menus


@router.post("", status_code=201)
async def create(data: WeeklyMenuCreate):
    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        "name": data.name,
        "week_start": data.week_start,
        "slots": _empty_slots(),
        "collations": {day: "" for day in DAYS},
        "created_at": now,
        "updated_at": now,
    }
    result = await db.menus.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return doc


@router.get("/{menu_id}")
async def get_one(menu_id: str):
    db = get_db()
    doc = await db.menus.find_one({"_id": ObjectId(menu_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Menu introuvable")
    doc["_id"] = str(doc["_id"])
    return doc


@router.put("/{menu_id}")
async def update(menu_id: str, data: WeeklyMenuUpdate):
    db = get_db()
    update_data = data.model_dump(exclude_unset=True)
    if "slots" in update_data and update_data["slots"]:
        slots = {}
        for day, meals in update_data["slots"].items():
            slots[day] = {}
            for meal, slot in meals.items():
                if isinstance(slot, dict):
                    slots[day][meal] = slot
                else:
                    slots[day][meal] = slot.model_dump()
        update_data["slots"] = slots
    update_data["updated_at"] = datetime.now(timezone.utc)
    result = await db.menus.find_one_and_update(
        {"_id": ObjectId(menu_id)},
        {"$set": update_data},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Menu introuvable")
    result["_id"] = str(result["_id"])
    return result


@router.delete("/{menu_id}", status_code=204)
async def delete(menu_id: str):
    db = get_db()
    result = await db.menus.delete_one({"_id": ObjectId(menu_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Menu introuvable")


@router.post("/{menu_id}/generate-shopping")
async def generate_shopping_list(menu_id: str):
    db = get_db()
    menu = await db.menus.find_one({"_id": ObjectId(menu_id)})
    if not menu:
        raise HTTPException(status_code=404, detail="Menu introuvable")

    all_items = []
    for day, meals in menu.get("slots", {}).items():
        for meal, slot in meals.items():
            slug = slot.get("recipe_slug")
            if not slug:
                continue
            recipe = await db.recipes.find_one({"slug": slug})
            if not recipe:
                continue
            for ing in recipe.get("ingredients", []):
                all_items.append({
                    "name": ing["name"],
                    "quantity": ing.get("quantity"),
                    "unit": ing.get("unit"),
                    "checked": False,
                    "from_recipe": recipe["title"],
                })

    merged = _merge_items(all_items)

    now = datetime.now(timezone.utc)
    doc = {
        "name": f"Courses - {menu['name']}",
        "items": merged,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.shopping_lists.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return doc


def _merge_items(items: list[dict]) -> list[dict]:
    merged: dict[str, dict] = {}
    for item in items:
        name = item["name"].strip().lower()
        unit = (item.get("unit") or "").strip().lower()
        key = f"{name}|{unit}"
        if key in merged:
            old_qty = merged[key].get("quantity")
            new_qty = item.get("quantity")
            if old_qty is not None and new_qty is not None:
                merged[key]["quantity"] = old_qty + new_qty
            elif new_qty is not None:
                merged[key]["quantity"] = new_qty
            old_recipe = merged[key].get("from_recipe") or ""
            new_recipe = item.get("from_recipe") or ""
            if new_recipe and new_recipe not in old_recipe:
                merged[key]["from_recipe"] = f"{old_recipe}, {new_recipe}".strip(", ")
        else:
            merged[key] = {
                "name": item["name"].strip(),
                "quantity": item.get("quantity"),
                "unit": item.get("unit"),
                "checked": False,
                "from_recipe": item.get("from_recipe"),
            }
    return list(merged.values())
