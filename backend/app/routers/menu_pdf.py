import io
from datetime import datetime

from bson import ObjectId
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.database import get_db
from app.models.menu import DAYS, MEALS

router = APIRouter()

ORANGE = colors.HexColor("#ee7b12")
ORANGE_LIGHT = colors.HexColor("#fef7ee")
GREY_BG = colors.HexColor("#f5f5f4")
GREY_BORDER = colors.HexColor("#d6d3d1")


def _slot_items(slot) -> list[dict]:
    """Retourne les items d'un slot, en gérant l'ancien format (un seul item)."""
    if not slot:
        return []
    if "items" in slot:
        return slot.get("items") or []
    if slot.get("recipe_slug") or slot.get("custom_text"):
        return [slot]
    return []


@router.get("/{menu_id}/pdf")
async def export_pdf(menu_id: str):
    db = get_db()
    menu = await db.menus.find_one({"_id": ObjectId(menu_id)})
    if not menu:
        raise HTTPException(status_code=404, detail="Menu introuvable")

    recipe_cache: dict[str, dict] = {}
    for day in DAYS:
        for meal in MEALS:
            slot = menu.get("slots", {}).get(day, {}).get(meal, {})
            for item in _slot_items(slot):
                slug = item.get("recipe_slug")
                if slug and slug not in recipe_cache:
                    recipe = await db.recipes.find_one({"slug": slug})
                    if recipe:
                        recipe_cache[slug] = recipe

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=landscape(A4),
        leftMargin=1 * cm,
        rightMargin=1 * cm,
        topMargin=1 * cm,
        bottomMargin=1 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "MenuTitle",
        parent=styles["Heading1"],
        fontSize=16,
        textColor=ORANGE,
        spaceAfter=4,
    )
    cell_style = ParagraphStyle(
        "Cell",
        parent=styles["Normal"],
        fontSize=7,
        leading=9,
    )
    cell_bold = ParagraphStyle(
        "CellBold",
        parent=cell_style,
        fontName="Helvetica-Bold",
        fontSize=7.5,
        textColor=colors.HexColor("#1c1917"),
    )
    cell_italic = ParagraphStyle(
        "CellItalic",
        parent=cell_style,
        fontName="Helvetica-Oblique",
        textColor=colors.HexColor("#78716c"),
    )
    cell_small = ParagraphStyle(
        "CellSmall",
        parent=cell_style,
        fontSize=6,
        leading=7.5,
        textColor=colors.HexColor("#a8a29e"),
    )
    header_style = ParagraphStyle(
        "Header",
        parent=styles["Normal"],
        fontSize=8,
        fontName="Helvetica-Bold",
        textColor=colors.white,
        alignment=1,
    )
    meal_style = ParagraphStyle(
        "MealHeader",
        parent=styles["Normal"],
        fontSize=7.5,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor("#57534e"),
    )

    elements = []
    elements.append(Paragraph(menu.get("name", "Menu de la semaine"), title_style))
    elements.append(Spacer(1, 0.3 * cm))

    col_widths = [2.2 * cm] + [3.6 * cm] * 7
    header_row = [Paragraph("", header_style)] + [Paragraph(d, header_style) for d in DAYS]

    data = [header_row]

    for meal in MEALS:
        row = [Paragraph(meal, meal_style)]
        for day in DAYS:
            slot = menu.get("slots", {}).get(day, {}).get(meal, {})
            cell_content = _build_cell(slot, recipe_cache, cell_bold, cell_italic, cell_small)
            row.append(cell_content)
        data.append(row)

    collation_row = [Paragraph("Collations", meal_style)]
    for day in DAYS:
        text = menu.get("collations", {}).get(day, "")
        if text:
            collation_row.append(Paragraph(text.replace("\n", "<br/>"), cell_italic))
        else:
            collation_row.append(Paragraph("", cell_style))
    data.append(collation_row)

    notes_row = [Paragraph("Notes", meal_style)]
    for day in DAYS:
        text = menu.get("notes", {}).get(day, "")
        if text:
            notes_row.append(Paragraph(text.replace("\n", "<br/>"), cell_italic))
        else:
            notes_row.append(Paragraph("", cell_style))
    data.append(notes_row)

    cal_row = [Paragraph("<b>Total kcal</b>", meal_style)]
    for day in DAYS:
        total = 0
        has_data = False
        for meal in MEALS:
            slot = menu.get("slots", {}).get(day, {}).get(meal, {})
            for item in _slot_items(slot):
                slug = item.get("recipe_slug")
                if slug and slug in recipe_cache:
                    cal = recipe_cache[slug].get("calories_per_serving")
                    if cal:
                        total += cal
                        has_data = True
        if has_data:
            cal_row.append(Paragraph(f"<b>{total} kcal</b>", cell_bold))
        else:
            cal_row.append(Paragraph("", cell_style))
    data.append(cal_row)

    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), ORANGE),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BACKGROUND", (0, 1), (0, -1), GREY_BG),
        ("GRID", (0, 0), (-1, -1), 0.5, GREY_BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("ROWBACKGROUNDS", (1, 1), (-1, -2), [colors.white, ORANGE_LIGHT]),
        ("BACKGROUND", (0, -1), (-1, -1), GREY_BG),
    ]))
    elements.append(table)

    has_ingredients = False
    for day in DAYS:
        for meal in MEALS:
            slot = menu.get("slots", {}).get(day, {}).get(meal, {})
            for item in _slot_items(slot):
                slug = item.get("recipe_slug")
                if slug and slug in recipe_cache and recipe_cache[slug].get("ingredients"):
                    has_ingredients = True
                    break
            if has_ingredients:
                break
        if has_ingredients:
            break

    if has_ingredients:
        elements.append(Spacer(1, 0.5 * cm))
        elements.append(Paragraph("Détail des ingrédients par jour", ParagraphStyle(
            "IngrTitle", parent=styles["Heading2"], fontSize=11, textColor=ORANGE, spaceBefore=0,
        )))
        elements.append(Spacer(1, 0.2 * cm))

        ing_data = [[Paragraph(d, header_style) for d in DAYS]]
        ing_row = []
        for day in DAYS:
            lines = []
            for meal in MEALS:
                slot = menu.get("slots", {}).get(day, {}).get(meal, {})
                for item in _slot_items(slot):
                    slug = item.get("recipe_slug")
                    if slug and slug in recipe_cache:
                        recipe = recipe_cache[slug]
                        ingredients = recipe.get("ingredients", [])
                        if ingredients:
                            lines.append(f"<b>{recipe['title']}</b>")
                            for ing in ingredients:
                                parts = []
                                if ing.get("quantity"):
                                    parts.append(str(ing["quantity"]))
                                if ing.get("unit"):
                                    parts.append(ing["unit"])
                                parts.append(ing["name"])
                                lines.append("· " + " ".join(parts))
                            lines.append("")
            ing_row.append(Paragraph("<br/>".join(lines), cell_small))
        ing_data.append(ing_row)

        ing_table = Table(ing_data, colWidths=[3.8 * cm] * 7, repeatRows=1)
        ing_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), ORANGE),
            ("GRID", (0, 0), (-1, -1), 0.5, GREY_BORDER),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 3),
            ("RIGHTPADDING", (0, 0), (-1, -1), 3),
        ]))
        elements.append(ing_table)

    doc.build(elements)
    buf.seek(0)

    timestamp = datetime.now().strftime("%Y%m%d")
    filename = f"menu_{timestamp}.pdf"

    return Response(
        content=buf.read(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _build_cell(slot, recipe_cache, bold_style, italic_style, small_style):
    items = _slot_items(slot)
    if not items:
        return Paragraph("", italic_style)

    parts = []
    for idx, item in enumerate(items):
        if idx > 0:
            parts.append(Spacer(1, 0.12 * cm))
        slug = item.get("recipe_slug")
        custom = item.get("custom_text")
        if slug and slug in recipe_cache:
            recipe = recipe_cache[slug]
            parts.append(Paragraph(recipe["title"], bold_style))
            meta = []
            cal = recipe.get("calories_per_serving")
            if cal:
                meta.append(f"{cal} kcal")
            prep = recipe.get("prep_time_minutes")
            cook = recipe.get("cook_time_minutes")
            total = recipe.get("total_time_minutes") or ((prep or 0) + (cook or 0)) or None
            if total:
                meta.append(f"{total} min")
            portions = recipe.get("portions")
            if portions:
                meta.append(f"{portions} pers.")
            if meta:
                parts.append(Paragraph(" · ".join(meta), small_style))
        elif custom:
            parts.append(Paragraph(custom.replace("\n", "<br/>"), italic_style))
    return parts
