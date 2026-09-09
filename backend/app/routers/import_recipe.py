import json

from fastapi import APIRouter, HTTPException, UploadFile

from app.services.scraper import _convert_jsonld, _find_recipe_in_jsonld, _parse_ingredient_string

router = APIRouter()


@router.post("/import-json")
async def import_json_recipe(file: UploadFile):
    if not file.content_type or "json" not in file.content_type:
        raise HTTPException(status_code=400, detail="Fichier JSON attendu")

    contents = await file.read()
    try:
        data = json.loads(contents)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="JSON invalide")

    recipe_data = None

    if isinstance(data, dict) and data.get("@type") == "Recipe":
        recipe_data = data
    elif isinstance(data, dict) and "@graph" in data:
        recipe_data = _find_recipe_in_jsonld(data["@graph"])
    elif isinstance(data, list):
        recipe_data = _find_recipe_in_jsonld(data)

    if not recipe_data:
        if isinstance(data, dict) and "title" in data and "ingredients" in data:
            recipe = {
                "title": data.get("title", "Sans titre"),
                "category": data.get("category"),
                "calories_per_serving": data.get("calories_per_serving"),
                "portions": data.get("portions"),
                "prep_time_minutes": data.get("prep_time_minutes"),
                "cook_time_minutes": data.get("cook_time_minutes"),
                "total_time_minutes": data.get("total_time_minutes"),
                "ingredients": data.get("ingredients", []),
                "steps": data.get("steps", []),
                "tags": data.get("tags", []),
                "notes": data.get("notes"),
                "image_url": data.get("image_url"),
                "source": {"type": "manual", "url": None, "original_filename": file.filename},
            }
            return recipe

        raise HTTPException(
            status_code=400,
            detail="Format non reconnu. Attendu : Schema.org Recipe (JSON-LD) ou format Ma Cuisine",
        )

    recipe = _convert_jsonld(recipe_data)
    recipe["source"] = {
        "type": "upload",
        "url": None,
        "original_filename": file.filename,
    }
    return recipe
