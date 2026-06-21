import json
from datetime import datetime, timezone

from fastapi import APIRouter
from fastapi.responses import Response

from app.database import get_db

router = APIRouter()


@router.get("/export")
async def export_db():
    db = get_db()
    recipes = []
    async for doc in db.recipes.find():
        doc["_id"] = str(doc["_id"])
        for key in ("created_at", "updated_at"):
            if key in doc and isinstance(doc[key], datetime):
                doc[key] = doc[key].isoformat()
        recipes.append(doc)

    data = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "count": len(recipes),
        "recipes": recipes,
    }

    content = json.dumps(data, ensure_ascii=False, indent=2)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    return Response(
        content=content,
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="cuisine_export_{timestamp}.json"'
        },
    )
