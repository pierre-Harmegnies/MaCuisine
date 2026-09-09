from datetime import datetime, timezone

from bson import ObjectId
from slugify import slugify

from app.database import get_db
from app.models.recipe import RecipeCreate, RecipeUpdate


async def create_recipe(data: RecipeCreate) -> dict:
    db = get_db()
    doc = data.model_dump()
    doc["slug"] = await _unique_slug(doc["title"])
    now = datetime.now(timezone.utc)
    doc["created_at"] = now
    doc["updated_at"] = now
    result = await db.recipes.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return doc


async def get_recipe_by_slug(slug: str) -> dict | None:
    db = get_db()
    doc = await db.recipes.find_one({"slug": slug})
    if doc:
        doc["_id"] = str(doc["_id"])
    return doc


async def list_recipes(
    q: str | None = None,
    category: str | None = None,
    letter: str | None = None,
    tags: list[str] | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[dict], int]:
    db = get_db()
    query = {}
    if q:
        query["$text"] = {"$search": q}
    if category:
        query["category"] = category
    if letter and len(letter) == 1 and letter.isalpha():
        query["title"] = {"$regex": f"^{letter}", "$options": "i"}
    if tags:
        query["tags"] = {"$all": tags}

    total = await db.recipes.count_documents(query)
    cursor = db.recipes.find(query).sort("created_at", -1).skip(skip).limit(limit)
    results = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        results.append(doc)
    return results, total


async def update_recipe(slug: str, data: RecipeUpdate) -> dict | None:
    db = get_db()
    update_data = data.model_dump(exclude_unset=True)
    if not update_data:
        return await get_recipe_by_slug(slug)

    update_data["updated_at"] = datetime.now(timezone.utc)
    if "title" in update_data:
        update_data["slug"] = await _unique_slug(update_data["title"], exclude_slug=slug)

    result = await db.recipes.find_one_and_update(
        {"slug": slug},
        {"$set": update_data},
        return_document=True,
    )
    if result:
        result["_id"] = str(result["_id"])
    return result


async def delete_recipe(slug: str) -> bool:
    db = get_db()
    result = await db.recipes.delete_one({"slug": slug})
    return result.deleted_count > 0


async def get_all_tags() -> list[dict]:
    db = get_db()
    pipeline = [
        {"$unwind": "$tags"},
        {"$group": {"_id": "$tags", "count": {"$sum": 1}}},
        {"$sort": {"count": -1, "_id": 1}},
        {"$project": {"_id": 0, "tag": "$_id", "count": 1}},
    ]
    cursor = db.recipes.aggregate(pipeline)
    return await cursor.to_list(length=None)


async def _unique_slug(title: str, exclude_slug: str | None = None) -> str:
    db = get_db()
    base = slugify(title)
    slug = base
    counter = 1
    while True:
        query = {"slug": slug}
        if exclude_slug:
            query["slug"] = {"$eq": slug, "$ne": exclude_slug}
            existing = await db.recipes.find_one({"slug": slug})
            if not existing or slug == exclude_slug:
                return slug
        else:
            existing = await db.recipes.find_one(query)
            if not existing:
                return slug
        counter += 1
        slug = f"{base}-{counter}"
