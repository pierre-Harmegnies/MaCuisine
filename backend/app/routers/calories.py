import json

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.config import settings
from app.database import get_db

router = APIRouter()


class CaloriesRequest(BaseModel):
    recipe_slug: str
    use_ai: bool = False


@router.post("/estimate")
async def estimate_calories(data: CaloriesRequest):
    db = get_db()
    recipe = await db.recipes.find_one({"slug": data.recipe_slug})
    if not recipe:
        raise HTTPException(status_code=404, detail="Recette introuvable")

    ingredients = recipe.get("ingredients", [])
    if not ingredients:
        raise HTTPException(status_code=400, detail="Aucun ingrédient dans cette recette")

    portions = recipe.get("portions") or 1

    if data.use_ai:
        result = await _estimate_with_claude(ingredients, recipe.get("title", ""), portions)
    else:
        result = await _estimate_with_openfoodfacts(ingredients, portions)

    if result.get("calories_per_serving"):
        await db.recipes.update_one(
            {"slug": data.recipe_slug},
            {"$set": {
                "calories_per_serving": result["calories_per_serving"],
                "calories_details": {
                    "total_kcal": result.get("total_kcal"),
                    "portions": result.get("portions"),
                    "details": result.get("details", []),
                    "not_found": result.get("not_found", []),
                    "source": result.get("source"),
                },
            }},
        )

    return result


async def _estimate_with_openfoodfacts(ingredients: list[dict], portions: int) -> dict:
    total_kcal = 0.0
    details = []
    not_found = []

    async with httpx.AsyncClient(timeout=10) as client:
        for ing in ingredients:
            name = ing.get("name", "").strip()
            if not name:
                continue

            quantity_g = _estimate_grams(ing)

            try:
                resp = await client.get(
                    "https://world.openfoodfacts.org/cgi/search.pl",
                    params={
                        "search_terms": name,
                        "search_simple": 1,
                        "action": "process",
                        "json": 1,
                        "page_size": 5,
                        "fields": "product_name,nutriments",
                    },
                )
                data = resp.json()
                products = data.get("products", [])

                kcal_100g = None
                matched_name = None
                for product in products:
                    nutriments = product.get("nutriments", {})
                    val = nutriments.get("energy-kcal_100g")
                    if val and val > 0:
                        kcal_100g = val
                        matched_name = product.get("product_name", name)
                        break

                if kcal_100g and quantity_g:
                    item_kcal = (kcal_100g / 100) * quantity_g
                    total_kcal += item_kcal
                    details.append({
                        "ingredient": name,
                        "matched": matched_name,
                        "kcal_100g": round(kcal_100g),
                        "quantity_g": round(quantity_g),
                        "kcal": round(item_kcal),
                    })
                elif kcal_100g:
                    details.append({
                        "ingredient": name,
                        "matched": matched_name,
                        "kcal_100g": round(kcal_100g),
                        "quantity_g": None,
                        "kcal": None,
                    })
                    not_found.append(f"{name} (quantité inconnue)")
                else:
                    not_found.append(name)
            except Exception:
                not_found.append(name)

    cal_per_serving = round(total_kcal / portions) if total_kcal > 0 else None

    return {
        "calories_per_serving": cal_per_serving,
        "total_kcal": round(total_kcal) if total_kcal > 0 else None,
        "portions": portions,
        "details": details,
        "not_found": not_found,
        "source": "Open Food Facts",
    }


def _estimate_grams(ing: dict) -> float | None:
    qty = ing.get("quantity")
    unit = (ing.get("unit") or "").strip().lower()

    if not qty:
        return None

    conversions = {
        "g": 1, "gr": 1, "mg": 0.001,
        "kg": 1000,
        "ml": 1, "cl": 10, "dl": 100, "l": 1000,
        "c. à soupe": 15, "c. à s": 15, "c à s": 15, "cs": 15,
        "c. à café": 5, "c. à c": 5, "c à c": 5, "cc": 5,
        "tasse": 240, "verre": 200, "bol": 300,
    }

    if unit in conversions:
        return qty * conversions[unit]

    if not unit or unit in ("pièce", "pièces", "tranche", "tranches", "gousse", "gousses"):
        return qty * 100

    return qty * 100


async def _estimate_with_claude(ingredients: list[dict], title: str, portions: int) -> dict:
    if not settings.anthropic_api_key:
        raise HTTPException(status_code=400, detail="Clé API Claude non configurée")

    import anthropic

    ing_text = "\n".join(
        f"- {ing.get('quantity', '')} {ing.get('unit', '')} {ing.get('name', '')}".strip()
        for ing in ingredients
    )

    prompt = f"""Estime les calories de cette recette.

Recette : {title}
Portions : {portions}

Ingrédients :
{ing_text}

Retourne UNIQUEMENT un JSON (sans markdown) :
{{
  "calories_per_serving": nombre de kcal par portion (entier),
  "total_kcal": nombre total de kcal pour la recette (entier),
  "portions": {portions},
  "details": [
    {{"ingredient": "nom", "kcal": estimation kcal pour cet ingrédient}}
  ],
  "not_found": [],
  "source": "Claude AI"
}}"""

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2048,
        messages=[{"role": "user", "content": prompt}],
    )

    text = response.content[0].text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1] if "\n" in text else text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()

    return json.loads(text)
