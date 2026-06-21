import os
import uuid

from fastapi import APIRouter, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import get_db

router = APIRouter()

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_SIZE = 10 * 1024 * 1024  # 10 Mo


@router.post("/{slug}/images")
async def upload_image(slug: str, file: UploadFile):
    db = get_db()
    recipe = await db.recipes.find_one({"slug": slug})
    if not recipe:
        raise HTTPException(status_code=404, detail="Recette introuvable")

    if not file.content_type or file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Format non supporté (JPEG, PNG, WebP)")

    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="Image trop volumineuse (max 10 Mo)")

    recipe_dir = os.path.join(settings.upload_dir, slug)
    os.makedirs(recipe_dir, exist_ok=True)

    ext = file.content_type.split("/")[1].replace("jpeg", "jpg")
    filename = f"{uuid.uuid4().hex[:12]}.{ext}"
    filepath = os.path.join(recipe_dir, filename)

    with open(filepath, "wb") as f:
        f.write(contents)

    image_url = f"/uploads/{slug}/{filename}"

    await db.recipes.update_one(
        {"slug": slug},
        {"$push": {"images": image_url}},
    )

    return {"url": image_url}


@router.delete("/{slug}/images")
async def delete_image(slug: str, url: str):
    db = get_db()
    recipe = await db.recipes.find_one({"slug": slug})
    if not recipe:
        raise HTTPException(status_code=404, detail="Recette introuvable")

    filepath = os.path.join(settings.upload_dir, url.replace("/uploads/", ""))
    if os.path.exists(filepath):
        os.remove(filepath)

    await db.recipes.update_one(
        {"slug": slug},
        {"$pull": {"images": url}},
    )

    return JSONResponse(status_code=200, content={"ok": True})
