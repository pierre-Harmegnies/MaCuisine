import json

import httpx
from bs4 import BeautifulSoup

from app.config import settings
from app.services.parser import parse_recipe_text

USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

SCRAPE_PROMPT = """Extrais la recette de cette page web et retourne un JSON avec exactement ces champs :
{
  "title": "titre de la recette",
  "category": "Entrée froide" ou "Entrée chaude" ou "Plat" ou "Accompagnement" ou "Salade" ou "Dessert" (choisir la plus appropriée, ou null si incertain),
  "portions": nombre de portions (entier ou null),
  "prep_time_minutes": temps de préparation en minutes (entier ou null),
  "cook_time_minutes": temps de cuisson en minutes (entier ou null),
  "total_time_minutes": temps total en minutes (entier ou null),
  "calories_per_serving": estimation des calories par portion en kcal (entier ou null),
  "ingredients": [{"name": "nom", "quantity": nombre ou null, "unit": "unité ou null"}],
  "steps": [{"order": 1, "description": "texte de l'étape"}],
  "tags": ["tag1", "tag2"],
  "notes": "notes supplémentaires ou null",
  "image_url": null
}
Retourne UNIQUEMENT le JSON, sans markdown ni explication."""


async def _fetch_page(url: str) -> BeautifulSoup:
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.5",
    }
    async with httpx.AsyncClient(follow_redirects=True, timeout=20) as client:
        resp = await client.get(url, headers=headers)
        resp.raise_for_status()
    return BeautifulSoup(resp.text, "html.parser")


async def check_url(url: str) -> dict:
    soup = await _fetch_page(url)
    has_jsonld = _extract_jsonld_recipe(soup) is not None
    return {"has_structured_data": has_jsonld, "needs_ai": not has_jsonld}


async def extract_from_url(url: str, use_ai: bool = True) -> dict:
    soup = await _fetch_page(url)

    jsonld = _extract_jsonld_recipe(soup)
    if jsonld:
        recipe = _convert_jsonld(jsonld)
        recipe["source"] = {"type": "url", "url": url, "original_filename": None}
        return recipe

    for tag in soup(["script", "style", "nav", "footer", "header", "aside", "iframe"]):
        tag.decompose()

    text = soup.get_text(separator="\n", strip=True)
    text = text[:10000]

    if use_ai and settings.anthropic_api_key:
        recipe = _structure_with_claude(text)
    else:
        recipe = parse_recipe_text(text)

    recipe["source"] = {"type": "url", "url": url, "original_filename": None}
    return recipe


def _structure_with_claude(text: str) -> dict:
    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        messages=[{
            "role": "user",
            "content": f"{SCRAPE_PROMPT}\n\nContenu de la page :\n{text}",
        }],
    )

    result = response.content[0].text.strip()
    if result.startswith("```"):
        result = result.split("\n", 1)[1] if "\n" in result else result[3:]
        if result.endswith("```"):
            result = result[:-3]
        result = result.strip()

    return json.loads(result)


def _extract_jsonld_recipe(soup: BeautifulSoup) -> dict | None:
    for script in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(script.string)
        except (json.JSONDecodeError, TypeError):
            continue

        found = _find_recipe_in_jsonld(data)
        if found:
            return found
    return None


def _find_recipe_in_jsonld(data) -> dict | None:
    if isinstance(data, dict):
        schema_type = data.get("@type", "")
        if isinstance(schema_type, list):
            if "Recipe" in schema_type:
                return data
        elif schema_type == "Recipe":
            return data
        if "@graph" in data:
            return _find_recipe_in_jsonld(data["@graph"])
    elif isinstance(data, list):
        for item in data:
            found = _find_recipe_in_jsonld(item)
            if found:
                return found
    return None


def _parse_ingredient_string(text: str) -> dict:
    import re
    text = text.strip()
    unit_pattern = (
        r"(g|gr|kg|mg|ml|cl|dl|l"
        r"|c\.\s*à\s*soupe|c\.\s*à\s*café|c\s*à\s*s|c\s*à\s*c"
        r"|cuillères?\s*à\s*(?:soupe|café)"
        r"|pièces?|tranches?|gousses?|éclats?|brins?|feuilles?|pincées?"
        r"|sachets?|boîtes?|verres?|tasses?|bols?|bottes?|branches?"
        r"|plant|plants"
        r"|oz|cup|cups|tbsp|tsp|lb)"
    )
    match = re.match(
        rf"^(\d+[\d/.,]*)\s*{unit_pattern}\s+(.+)$",
        text,
        re.IGNORECASE,
    )
    if match:
        qty_str = match.group(1).replace(",", ".")
        try:
            quantity = float(qty_str)
        except ValueError:
            quantity = None
        return {"name": match.group(3).strip(), "quantity": quantity, "unit": match.group(2).strip()}

    match = re.match(r"^(\d+[\d/.,]*)\s+(.+)$", text)
    if match:
        qty_str = match.group(1).replace(",", ".")
        try:
            quantity = float(qty_str)
        except ValueError:
            quantity = None
        return {"name": match.group(2).strip(), "quantity": quantity, "unit": None}

    return {"name": text, "quantity": None, "unit": None}


def _convert_jsonld(data: dict) -> dict:
    ingredients = []
    raw_ingredients = data.get("recipeIngredient") or data.get("ingredients") or []
    for ing in raw_ingredients:
        ingredients.append(_parse_ingredient_string(str(ing)))

    steps = []
    instructions = data.get("recipeInstructions", [])
    for i, step in enumerate(instructions, 1):
        if isinstance(step, dict):
            text = step.get("text", step.get("name", ""))
        else:
            text = str(step)
        if text.strip():
            steps.append({"order": i, "description": text.strip()})

    prep = _parse_iso_duration(data.get("prepTime"))
    cook = _parse_iso_duration(data.get("cookTime"))
    total = _parse_iso_duration(data.get("totalTime"))

    portions = None
    yield_val = data.get("recipeYield")
    if yield_val:
        if isinstance(yield_val, list):
            yield_val = yield_val[0]
        import re
        match = re.search(r"(\d+)", str(yield_val))
        if match:
            portions = int(match.group(1))

    tags = []
    category = data.get("recipeCategory")
    if category:
        if isinstance(category, list):
            tags.extend(category)
        else:
            tags.append(category)
    cuisine = data.get("recipeCuisine")
    if cuisine:
        if isinstance(cuisine, list):
            tags.extend(cuisine)
        else:
            tags.append(cuisine)

    image_url = None
    image = data.get("image")
    if image:
        if isinstance(image, str):
            image_url = image
        elif isinstance(image, list) and image:
            image_url = image[0] if isinstance(image[0], str) else image[0].get("url")
        elif isinstance(image, dict):
            image_url = image.get("url")

    return {
        "title": data.get("name", "Sans titre"),
        "category": None,
        "calories_per_serving": _extract_calories(data),
        "portions": portions,
        "prep_time_minutes": prep,
        "cook_time_minutes": cook,
        "total_time_minutes": total,
        "ingredients": ingredients,
        "steps": steps,
        "tags": [t.strip() for t in tags if t],
        "notes": data.get("description", None),
        "image_url": image_url,
    }


def _parse_iso_duration(duration: str | None) -> int | None:
    if not duration:
        return None
    import re
    match = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", str(duration))
    if not match:
        return None
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    return hours * 60 + minutes if (hours or minutes) else None


def _extract_calories(data: dict) -> int | None:
    import re
    nutrition = data.get("nutrition")
    if not nutrition or not isinstance(nutrition, dict):
        return None
    cal = nutrition.get("calories")
    if cal:
        match = re.search(r"(\d+)", str(cal))
        if match:
            return int(match.group(1))
    return None
