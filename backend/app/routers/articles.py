from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query
from slugify import slugify

from app.database import get_db
from app.models.article import ArticleCreate, ArticleUpdate

router = APIRouter()


@router.get("")
async def list_all(
    category: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
):
    db = get_db()
    query = {}
    if category:
        query["category"] = category
    total = await db.articles.count_documents(query)
    cursor = db.articles.find(query).sort("updated_at", -1).skip(skip).limit(limit)
    results = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        results.append(doc)
    return {"articles": results, "total": total}


@router.get("/categories")
async def get_categories():
    db = get_db()
    return await db.articles.distinct("category")


@router.post("", status_code=201)
async def create(data: ArticleCreate):
    db = get_db()
    now = datetime.now(timezone.utc)
    slug = await _unique_slug(data.title)
    doc = {
        "title": data.title,
        "slug": slug,
        "category": data.category,
        "content": data.content,
        "tags": data.tags,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.articles.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return doc


@router.get("/{slug}")
async def get_one(slug: str):
    db = get_db()
    doc = await db.articles.find_one({"slug": slug})
    if not doc:
        raise HTTPException(status_code=404, detail="Article introuvable")
    doc["_id"] = str(doc["_id"])
    return doc


@router.put("/{slug}")
async def update(slug: str, data: ArticleUpdate):
    db = get_db()
    update_data = data.model_dump(exclude_unset=True)
    if not update_data:
        doc = await db.articles.find_one({"slug": slug})
        if not doc:
            raise HTTPException(status_code=404, detail="Article introuvable")
        doc["_id"] = str(doc["_id"])
        return doc

    update_data["updated_at"] = datetime.now(timezone.utc)
    if "title" in update_data:
        update_data["slug"] = await _unique_slug(update_data["title"], exclude_slug=slug)

    result = await db.articles.find_one_and_update(
        {"slug": slug},
        {"$set": update_data},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Article introuvable")
    result["_id"] = str(result["_id"])
    return result


@router.delete("/{slug}", status_code=204)
async def delete(slug: str):
    db = get_db()
    result = await db.articles.delete_one({"slug": slug})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Article introuvable")


async def _unique_slug(title: str, exclude_slug: str | None = None) -> str:
    db = get_db()
    base = slugify(title)
    slug = base
    counter = 1
    while True:
        existing = await db.articles.find_one({"slug": slug})
        if not existing or slug == exclude_slug:
            return slug
        counter += 1
        slug = f"{base}-{counter}"
