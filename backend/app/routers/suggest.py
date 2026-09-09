import json

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.config import settings
from app.database import get_db

router = APIRouter()


class SuggestRequest(BaseModel):
    ingredients: list[str]
    use_ai: bool = False
    count: int = 5


SUGGEST_PROMPT = """Tu es un chef cuisinier créatif. L'utilisateur dispose des ingrédients suivants :
{ingredients}

Propose {count} recettes réalisables avec ces ingrédients (tu peux ajouter des ingrédients basiques comme sel, poivre, huile, beurre, etc.).

Retourne UNIQUEMENT un JSON (sans markdown) avec ce format :
[
  {{
    "title": "Nom de la recette",
    "category": "Entrée froide" ou "Entrée chaude" ou "Plat" ou "Accompagnement" ou "Salade" ou "Dessert",
    "calories_per_serving": estimation kcal par portion (entier),
    "portions": nombre de portions (entier),
    "prep_time_minutes": temps de préparation (entier),
    "cook_time_minutes": temps de cuisson (entier ou null),
    "total_time_minutes": temps total (entier),
    "ingredients": [{{"name": "nom", "quantity": nombre ou null, "unit": "unité ou null"}}],
    "steps": [{{"order": 1, "description": "texte"}}],
    "tags": ["tag1"],
    "notes": null
  }}
]"""


@router.post("/local")
async def suggest_local(data: SuggestRequest):
    db = get_db()
    if not data.ingredients:
        return []

    query = {"$text": {"$search": " ".join(data.ingredients)}}
    results = []
    async for doc in db.recipes.find(query).limit(data.count):
        doc["_id"] = str(doc["_id"])
        results.append(doc)

    if not results:
        for ing in data.ingredients:
            async for doc in db.recipes.find(
                {"ingredients.name": {"$regex": ing, "$options": "i"}}
            ).limit(data.count):
                doc["_id"] = str(doc["_id"])
                if not any(r["_id"] == doc["_id"] for r in results):
                    results.append(doc)
                if len(results) >= data.count:
                    break
            if len(results) >= data.count:
                break

    return results


@router.post("/ai")
async def suggest_ai(data: SuggestRequest):
    if not settings.anthropic_api_key:
        raise HTTPException(status_code=400, detail="Clé API Claude non configurée")
    if not data.ingredients:
        raise HTTPException(status_code=400, detail="Ajoute au moins un ingrédient")

    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

    prompt = SUGGEST_PROMPT.format(
        ingredients=", ".join(data.ingredients),
        count=data.count,
    )

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=8192,
        messages=[{"role": "user", "content": prompt}],
    )

    text = response.content[0].text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1] if "\n" in text else text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()

    recipes = json.loads(text)

    for r in recipes:
        r["source"] = {"type": "manual", "url": None, "original_filename": None}
        r["image_url"] = None
        r["images"] = []
        r["slug"] = None

    return recipes
