import json
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, UploadFile
from fastapi.responses import Response

from app.database import get_db

router = APIRouter()

COLLECTIONS = ["recipes", "shopping_lists", "menus", "stock_locations", "articles"]


def _serialize_doc(doc: dict) -> dict:
    doc["_id"] = str(doc["_id"])
    for key in ("created_at", "updated_at"):
        if key in doc and isinstance(doc[key], datetime):
            doc[key] = doc[key].isoformat()
    return doc


@router.get("/export")
async def export_db():
    db = get_db()
    data: dict = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "version": 2,
    }

    for col_name in COLLECTIONS:
        col = db[col_name]
        docs = []
        async for doc in col.find():
            docs.append(_serialize_doc(doc))
        data[col_name] = docs
        data[f"{col_name}_count"] = len(docs)

    content = json.dumps(data, ensure_ascii=False, indent=2)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    return Response(
        content=content,
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="cuisine_export_{timestamp}.json"'
        },
    )


@router.post("/import")
async def import_db(file: UploadFile, mode: str = "merge"):
    if not file.content_type or "json" not in file.content_type:
        raise HTTPException(status_code=400, detail="Fichier JSON attendu")

    contents = await file.read()
    try:
        data = json.loads(contents)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="JSON invalide")

    db = get_db()
    stats: dict[str, dict] = {}

    if "recipes" in data and isinstance(data["recipes"], list):
        result = await _import_collection(db, "recipes", data["recipes"], "slug", mode)
        stats["recipes"] = result

    for col_name in ["shopping_lists", "menus", "stock_locations", "articles"]:
        if col_name in data and isinstance(data[col_name], list):
            key = "slug" if col_name == "articles" else "name"
            result = await _import_collection(db, col_name, data[col_name], key, mode)
            stats[col_name] = result

    if not stats and "count" in data and "recipes" in data:
        result = await _import_collection(db, "recipes", data["recipes"], "slug", mode)
        stats["recipes"] = result

    return {"status": "ok", "stats": stats}


async def _import_collection(
    db, col_name: str, docs: list[dict], unique_key: str, mode: str
) -> dict:
    col = db[col_name]
    inserted = 0
    updated = 0
    skipped = 0

    for doc in docs:
        doc.pop("_id", None)

        if unique_key in doc and doc[unique_key]:
            existing = await col.find_one({unique_key: doc[unique_key]})
            if existing:
                if mode == "overwrite":
                    await col.replace_one({"_id": existing["_id"]}, doc)
                    updated += 1
                else:
                    skipped += 1
                continue

        await col.insert_one(doc)
        inserted += 1

    return {"inserted": inserted, "updated": updated, "skipped": skipped}
