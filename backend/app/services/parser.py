import re


def parse_recipe_text(text: str) -> dict:
    lines = [line.strip() for line in text.split("\n") if line.strip()]

    if not lines:
        return _empty_recipe()

    title = _extract_title(lines)
    portions = _extract_portions(text)
    prep_time = _extract_time(text, r"pr[ée]paration|prep")
    cook_time = _extract_time(text, r"cuisson|cook")

    sections = _split_into_sections(lines[1:])

    ingredients = []
    steps = []

    if sections["ingredients"] and sections["steps"]:
        for line in sections["ingredients"]:
            parsed = _parse_ingredient_line(line)
            if parsed:
                ingredients.append(parsed)
        for i, line in enumerate(sections["steps"], 1):
            step_text = _clean_step(line)
            if step_text:
                steps.append({"order": i, "description": step_text})
    else:
        ingredients, steps = _classify_lines(lines[1:])

    total = None
    if prep_time and cook_time:
        total = prep_time + cook_time

    return {
        "title": title,
        "category": None,
        "calories_per_serving": None,
        "portions": portions,
        "prep_time_minutes": prep_time,
        "cook_time_minutes": cook_time,
        "total_time_minutes": total,
        "ingredients": ingredients,
        "steps": steps,
        "tags": [],
        "notes": None,
        "image_url": None,
    }


def _extract_title(lines: list[str]) -> str:
    for line in lines[:5]:
        lower = line.lower()
        if _is_section_header(lower):
            continue
        if _is_metadata_line(lower):
            continue
        if len(line) > 3:
            return line
    return lines[0] if lines else "Sans titre"


def _is_metadata_line(lower: str) -> bool:
    return bool(re.match(
        r"^(pour\s+\d|pr[ée]paration|cuisson|temps|difficult[ée]|cat[ée]gorie|\d+\s*(min|h|pers|portion))",
        lower,
    ))


SECTION_HEADERS = re.compile(
    r"^(ingr[ée]dients?|ingredients?"
    r"|[ée]tapes?|steps?"
    r"|pr[ée]paration|preparation"
    r"|instructions?"
    r"|proc[ée]d[ée]|m[ée]thode|method"
    r"|r[ée]alisation"
    r"|recette"
    r"|directions?"
    r"|pour\s+la\s+sauce"
    r"|pour\s+la\s+garniture"
    r"|pour\s+le\s+montage"
    r"|mat[ée]riel)\s*:?\s*$",
    re.IGNORECASE,
)


def _is_section_header(lower: str) -> bool:
    return bool(SECTION_HEADERS.match(lower))


INGREDIENT_HEADERS = re.compile(
    r"^(ingr[ée]dients?|ingredients?|pour\s+la\s+\w+|pour\s+le\s+\w+|mat[ée]riel)\s*:?\s*$",
    re.IGNORECASE,
)

STEP_HEADERS = re.compile(
    r"^([ée]tapes?|steps?|pr[ée]paration|preparation|instructions?"
    r"|proc[ée]d[ée]|m[ée]thode|method|r[ée]alisation|directions?)\s*:?\s*$",
    re.IGNORECASE,
)


def _split_into_sections(lines: list[str]) -> dict:
    sections = {"ingredients": [], "steps": [], "unknown": []}
    current = "unknown"

    for line in lines:
        lower = line.lower().strip()

        if INGREDIENT_HEADERS.match(lower):
            current = "ingredients"
            continue
        if STEP_HEADERS.match(lower):
            current = "steps"
            continue

        if _is_metadata_line(lower):
            continue

        sections[current].append(line)

    return sections


def _classify_lines(lines: list[str]) -> tuple[list[dict], list[dict]]:
    scored_lines = []
    for line in lines:
        if _is_metadata_line(line.lower()):
            continue
        ing_score = _ingredient_score(line)
        step_score = _step_score(line)
        scored_lines.append((line, ing_score, step_score))

    if not scored_lines:
        return [], []

    split_point = _find_split_point(scored_lines)

    ingredients = []
    steps = []

    for i, (line, ing_score, step_score) in enumerate(scored_lines):
        if i < split_point:
            parsed = _parse_ingredient_line(line)
            if parsed:
                ingredients.append(parsed)
            elif ing_score > step_score:
                ingredients.append({"name": line.strip(), "quantity": None, "unit": None})
        else:
            step_text = _clean_step(line)
            if step_text and len(step_text) > 2:
                steps.append({"order": len(steps) + 1, "description": step_text})

    return ingredients, steps


def _find_split_point(scored_lines: list[tuple]) -> int:
    n = len(scored_lines)
    if n <= 1:
        return n

    best_split = n // 2
    best_score = -999

    for split in range(1, n):
        score = 0
        for i in range(split):
            _, ing, step = scored_lines[i]
            score += ing - step
        for i in range(split, n):
            _, ing, step = scored_lines[i]
            score += step - ing

        if score > best_score:
            best_score = score
            best_split = split

    return best_split


def _ingredient_score(line: str) -> float:
    score = 0.0
    if re.match(r"^[-•*·—–]\s+", line):
        score += 2.0
    if re.search(r"\d+[\d/.,]*\s*" + UNIT_PATTERN, line, re.IGNORECASE):
        score += 3.0
    if re.match(r"^\d+[\d/.,]*\s", line):
        score += 1.5
    if len(line) < 50:
        score += 1.0
    if len(line) < 30:
        score += 0.5

    food_words = r"(sel|poivre|sucre|farine|beurre|huile|oeuf|oeufs|lait|cr[eè]me|oignon|ail|tomate|pomme|carotte|poulet|boeuf|porc|veau|poisson|riz|p[aâ]tes|eau|vin|vinaigre|moutarde|citron|persil|thym|laurier|basilic|muscade|cannelle|vanille|chocolat|fromage|jambon|lardons|champignon|courgette|aubergine|salade|c[ée]leri|navet|chou|potiron|crevette|saumon|cabillaud)"
    if re.search(food_words, line, re.IGNORECASE):
        score += 1.5

    if _has_step_verb(line):
        score -= 2.0
    if len(line) > 80:
        score -= 2.0
    if ". " in line and len(line) > 40:
        score -= 1.5

    return score


def _step_score(line: str) -> float:
    score = 0.0
    if re.match(r"^\d+[\.\)]\s+", line):
        score += 3.0
    if _has_step_verb(line):
        score += 2.5
    if len(line) > 60:
        score += 1.5
    if len(line) > 100:
        score += 1.0
    if ". " in line:
        score += 1.0
    if re.search(r"(puis|ensuite|enfin|pendant|jusqu|lorsque|quand|alors|apr[eè]s|avant|then|until|when)", line, re.IGNORECASE):
        score += 2.0

    if re.match(r"^[-•*·]\s+", line) and len(line) < 40:
        score -= 2.0
    if re.search(r"^\d+[\d/.,]*\s*" + UNIT_PATTERN, line, re.IGNORECASE):
        score -= 3.0

    return score


STEP_VERBS = re.compile(
    r"(m[ée]lang|coup|ajout|faire\s|mett|vers|pr[ée]chauf|laiss|incorpor|batt|fouett"
    r"|[ée]pluch|mixer|servi|dispos|enfourn|d[ée]coup|[ée]minc|hach|r[ée]serv"
    r"|sal|poivr|assaisonn|d[ée]glac|flamb|gratin|napp|remu|touill|p[ée]tri"
    r"|fa[iî]tes|plong|port|rinc|[ée]goutt|tamis|saupoudr|badigeonn|arros"
    r"|mix|add|stir|pour|heat|bake|cook|cut|place|combine|blend|whisk|season"
    r"|preheat|simmer|drain|serve|fold|spread|brush|sprinkle|toss|roast|grill|fry)",
    re.IGNORECASE,
)


def _has_step_verb(line: str) -> bool:
    return bool(STEP_VERBS.search(line))


UNIT_PATTERN = (
    r"(g|gr|kg|mg|ml|cl|l|dl|cc|cs"
    r"|c[\.\s]*[àa][\.\s]*s(?:oupe)?"
    r"|c[\.\s]*[àa][\.\s]*c(?:af[ée])?"
    r"|cuill[eè]res?\s*[àa]\s*(?:soupe|caf[ée])"
    r"|pi[eè]ces?|tranches?|gousses?|brins?|feuilles?|pinc[ée]es?"
    r"|sachets?|bo[iî]tes?|verres?|tasses?|bols?"
    r"|bottes?|branches?|noisettes?|noix"
    r"|oz|cup|cups|tbsp|tsp|lb|bunch|cloves?|slices?|pieces?)"
)

INGREDIENT_RE = re.compile(
    rf"^[-•*·—–]?\s*(\d+[\d/.,]*)\s*{UNIT_PATTERN}?\s+(.+)$",
    re.IGNORECASE,
)

INGREDIENT_FRACTION_RE = re.compile(
    rf"^[-•*·—–]?\s*(\d+/\d+|\d+[\.,]\d+)\s*{UNIT_PATTERN}?\s+(.+)$",
    re.IGNORECASE,
)

INGREDIENT_NO_QTY_RE = re.compile(r"^[-•*·—–]\s+(.+)$")

INGREDIENT_WORD_QTY_RE = re.compile(
    r"^[-•*·—–]?\s*(un|une|deux|trois|quatre|cinq|six|quelques)\s+(.+)$",
    re.IGNORECASE,
)

WORD_TO_NUM = {
    "un": 1, "une": 1, "deux": 2, "trois": 3,
    "quatre": 4, "cinq": 5, "six": 6, "quelques": 3,
}


def _parse_ingredient_line(line: str) -> dict | None:
    match = INGREDIENT_RE.match(line)
    if match:
        qty_str = match.group(1).replace(",", ".")
        quantity = _parse_quantity(qty_str)
        unit = match.group(2)
        name = match.group(3).strip().rstrip(".")
        if len(name) > 2:
            return {"name": name, "quantity": quantity, "unit": unit}

    match = INGREDIENT_WORD_QTY_RE.match(line)
    if match:
        word = match.group(1).lower()
        quantity = WORD_TO_NUM.get(word)
        name = match.group(2).strip().rstrip(".")
        if len(name) > 2 and not _has_step_verb(name):
            return {"name": name, "quantity": float(quantity) if quantity else None, "unit": None}

    match = INGREDIENT_NO_QTY_RE.match(line)
    if match:
        text = match.group(1).strip()
        if len(text) < 80 and len(text) > 2 and not _has_step_verb(text):
            return {"name": text, "quantity": None, "unit": None}

    return None


def _parse_quantity(qty_str: str) -> float | None:
    try:
        if "/" in qty_str:
            parts = qty_str.split("/")
            return float(parts[0]) / float(parts[1])
        return float(qty_str)
    except (ValueError, ZeroDivisionError):
        return None


def _clean_step(line: str) -> str:
    cleaned = re.sub(r"^\d+[\.\)\-:]\s*", "", line)
    cleaned = re.sub(r"^[-•*·—–]\s*", "", cleaned)
    return cleaned.strip()


def _extract_portions(text: str) -> int | None:
    patterns = [
        r"(?:pour\s+)?(\d+)\s*(?:personnes?|portions?|parts?|servings?|convives?|pers\.?)",
        r"(\d+)\s*(?:à|a)\s*\d+\s*(?:personnes?|portions?|pers\.?)",
        r"(?:nombre\s+de\s+)?(?:portions?|personnes?)\s*:?\s*(\d+)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return int(match.group(1))
    return None


def _extract_time(text: str, label_pattern: str) -> int | None:
    patterns = [
        rf"(?:{label_pattern})\s*:?\s*(?:environ\s+)?(\d+)\s*(?:min(?:utes?)?|mn)",
        rf"(?:{label_pattern})\s*:?\s*(?:environ\s+)?(\d+)\s*h(?:eures?)?\s*(?:(\d+)\s*(?:min|mn))?",
        rf"(?:{label_pattern})\s*:?\s*(?:environ\s+)?(\d+)'",
    ]

    match = re.search(patterns[0], text, re.IGNORECASE)
    if match:
        return int(match.group(1))

    match = re.search(patterns[1], text, re.IGNORECASE)
    if match:
        hours = int(match.group(1))
        minutes = int(match.group(2)) if match.group(2) else 0
        return hours * 60 + minutes

    match = re.search(patterns[2], text, re.IGNORECASE)
    if match:
        return int(match.group(1))

    return None


def _empty_recipe() -> dict:
    return {
        "title": "Sans titre",
        "category": None,
        "portions": None,
        "prep_time_minutes": None,
        "cook_time_minutes": None,
        "total_time_minutes": None,
        "ingredients": [],
        "steps": [],
        "tags": [],
        "notes": None,
        "image_url": None,
    }
