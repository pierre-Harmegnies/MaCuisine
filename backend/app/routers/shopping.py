import re
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException

from app.database import get_db
from app.models.shopping import (
    AddFromRecipesRequest,
    ShoppingItem,
    ShoppingListCreate,
    ShoppingListUpdate,
)

router = APIRouter()


@router.get("")
async def list_all():
    db = get_db()
    lists = []
    async for doc in db.shopping_lists.find().sort("updated_at", -1):
        doc["_id"] = str(doc["_id"])
        lists.append(doc)
    return lists


@router.post("", status_code=201)
async def create(data: ShoppingListCreate):
    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        "name": data.name,
        "items": [item.model_dump() for item in data.items],
        "created_at": now,
        "updated_at": now,
    }
    result = await db.shopping_lists.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return doc


@router.get("/{list_id}")
async def get_one(list_id: str):
    db = get_db()
    doc = await db.shopping_lists.find_one({"_id": ObjectId(list_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Liste introuvable")
    doc["_id"] = str(doc["_id"])
    return doc


@router.put("/{list_id}")
async def update(list_id: str, data: ShoppingListUpdate):
    db = get_db()
    update_data = data.model_dump(exclude_unset=True)
    if "items" in update_data:
        update_data["items"] = [
            item if isinstance(item, dict) else item.model_dump()
            for item in update_data["items"]
        ]
    update_data["updated_at"] = datetime.now(timezone.utc)
    result = await db.shopping_lists.find_one_and_update(
        {"_id": ObjectId(list_id)},
        {"$set": update_data},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Liste introuvable")
    result["_id"] = str(result["_id"])
    return result


@router.delete("/{list_id}", status_code=204)
async def delete(list_id: str):
    db = get_db()
    result = await db.shopping_lists.delete_one({"_id": ObjectId(list_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Liste introuvable")


@router.post("/{list_id}/add-recipes")
async def add_from_recipes(list_id: str, data: AddFromRecipesRequest):
    db = get_db()
    shopping_list = await db.shopping_lists.find_one({"_id": ObjectId(list_id)})
    if not shopping_list:
        raise HTTPException(status_code=404, detail="Liste introuvable")

    existing_items = shopping_list.get("items", [])
    new_items = []

    for slug in data.recipe_slugs:
        recipe = await db.recipes.find_one({"slug": slug})
        if not recipe:
            continue
        for ing in recipe.get("ingredients", []):
            new_items.append({
                "name": ing["name"],
                "quantity": ing.get("quantity"),
                "unit": ing.get("unit"),
                "checked": False,
                "from_recipe": recipe["title"],
            })

    merged = _merge_items(existing_items, new_items)

    await db.shopping_lists.update_one(
        {"_id": ObjectId(list_id)},
        {"$set": {"items": merged, "updated_at": datetime.now(timezone.utc)}},
    )

    shopping_list = await db.shopping_lists.find_one({"_id": ObjectId(list_id)})
    shopping_list["_id"] = str(shopping_list["_id"])
    return shopping_list


def _merge_items(existing: list[dict], new_items: list[dict]) -> list[dict]:
    merged: dict[str, dict] = {}

    for item in existing + new_items:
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
                "checked": item.get("checked", False),
                "from_recipe": item.get("from_recipe"),
            }

    return list(merged.values())
