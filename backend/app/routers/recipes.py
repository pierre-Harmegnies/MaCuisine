from fastapi import APIRouter, HTTPException, Query

from app.models.recipe import RecipeCreate, RecipeUpdate
from app.services.recipe_service import (
    create_recipe,
    delete_recipe,
    get_all_tags,
    get_recipe_by_slug,
    list_recipes,
    update_recipe,
)

router = APIRouter()


@router.post("", status_code=201)
async def create(data: RecipeCreate):
    recipe = await create_recipe(data)
    return recipe


@router.get("")
async def list_all(
    q: str | None = None,
    category: str | None = None,
    letter: str | None = None,
    tags: list[str] | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
):
    recipes, total = await list_recipes(q=q, category=category, letter=letter, tags=tags, skip=skip, limit=limit)
    return {"recipes": recipes, "total": total}


@router.get("/tags")
async def tags():
    return await get_all_tags()


@router.get("/{slug}")
async def get_one(slug: str):
    recipe = await get_recipe_by_slug(slug)
    if not recipe:
        raise HTTPException(status_code=404, detail="Recette introuvable")
    return recipe


@router.put("/{slug}")
async def update(slug: str, data: RecipeUpdate):
    recipe = await update_recipe(slug, data)
    if not recipe:
        raise HTTPException(status_code=404, detail="Recette introuvable")
    return recipe


@router.delete("/{slug}", status_code=204)
async def delete(slug: str):
    deleted = await delete_recipe(slug)
    if not deleted:
        raise HTTPException(status_code=404, detail="Recette introuvable")
