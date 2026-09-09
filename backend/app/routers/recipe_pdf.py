import io

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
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

router = APIRouter()

ORANGE = colors.HexColor("#ee7b12")
ORANGE_LIGHT = colors.HexColor("#fef7ee")
GREY_BG = colors.HexColor("#f5f5f4")
GREY_BORDER = colors.HexColor("#d6d3d1")


@router.get("/{slug}/pdf")
async def export_recipe_pdf(slug: str):
    db = get_db()
    recipe = await db.recipes.find_one({"slug": slug})
    if not recipe:
        raise HTTPException(status_code=404, detail="Recette introuvable")

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=1.5 * cm,
        rightMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.5 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "RecipeTitle", parent=styles["Heading1"],
        fontSize=20, textColor=ORANGE, spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        "Subtitle", parent=styles["Normal"],
        fontSize=9, textColor=colors.HexColor("#78716c"), spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "Section", parent=styles["Heading2"],
        fontSize=13, textColor=ORANGE, spaceBefore=14, spaceAfter=6,
        borderWidth=0, borderPadding=0,
    )
    body_style = ParagraphStyle(
        "Body", parent=styles["Normal"],
        fontSize=10, leading=14, textColor=colors.HexColor("#1c1917"),
    )
    ingredient_style = ParagraphStyle(
        "Ingredient", parent=body_style,
        fontSize=10, leading=14, leftIndent=8,
    )
    step_style = ParagraphStyle(
        "Step", parent=body_style,
        fontSize=10, leading=15, spaceBefore=4,
    )
    note_style = ParagraphStyle(
        "Note", parent=body_style,
        fontSize=9, leading=13, textColor=colors.HexColor("#57534e"),
        fontName="Helvetica-Oblique",
    )

    elements = []

    elements.append(Paragraph(recipe.get("title", "Sans titre"), title_style))

    meta_parts = []
    if recipe.get("category"):
        meta_parts.append(recipe["category"])
    if recipe.get("portions"):
        meta_parts.append(f"{recipe['portions']} personnes")
    prep = recipe.get("prep_time_minutes")
    cook = recipe.get("cook_time_minutes")
    total = recipe.get("total_time_minutes") or ((prep or 0) + (cook or 0)) or None
    if prep:
        meta_parts.append(f"Prep. {prep} min")
    if cook:
        meta_parts.append(f"Cuisson {cook} min")
    if total:
        meta_parts.append(f"Total {total} min")
    if recipe.get("calories_per_serving"):
        meta_parts.append(f"{recipe['calories_per_serving']} kcal/pers.")
    if meta_parts:
        elements.append(Paragraph(" · ".join(meta_parts), subtitle_style))

    elements.append(Spacer(1, 0.3 * cm))

    ingredients = recipe.get("ingredients", [])
    steps = recipe.get("steps", [])

    if ingredients and steps:
        ing_paragraphs = []
        for ing in ingredients:
            parts = []
            if ing.get("quantity"):
                parts.append(f"<b>{ing['quantity']}</b>")
            if ing.get("unit"):
                parts.append(f"<b>{ing['unit']}</b>")
            parts.append(ing.get("name", ""))
            ing_paragraphs.append(Paragraph("· " + " ".join(parts), ingredient_style))

        step_paragraphs = []
        for step in sorted(steps, key=lambda s: s.get("order", 0)):
            step_paragraphs.append(
                Paragraph(
                    f"<b>{step.get('order', '')}.</b>  {step.get('description', '')}",
                    step_style,
                )
            )

        col_widths = [7 * cm, 0.5 * cm, 10.5 * cm]
        ing_cell = ing_paragraphs
        step_cell = step_paragraphs

        layout_data = [[ing_cell, "", step_cell]]
        layout_table = Table(layout_data, colWidths=col_widths)
        layout_table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ]))

        elements.append(Paragraph("Ingrédients", section_style))
        elements.append(Spacer(1, 0.1 * cm))

        ing_table_data = []
        for ing in ingredients:
            qty = ""
            if ing.get("quantity"):
                qty = str(ing["quantity"])
                if ing.get("unit"):
                    qty += f" {ing['unit']}"
            ing_table_data.append([
                Paragraph(qty, ParagraphStyle("IngQty", parent=body_style, fontName="Helvetica-Bold", fontSize=10)),
                Paragraph(ing.get("name", ""), body_style),
            ])

        if ing_table_data:
            ing_table = Table(ing_table_data, colWidths=[3.5 * cm, 14 * cm])
            ing_table.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ("LEFTPADDING", (0, 0), (0, -1), 0),
                ("LINEBELOW", (0, 0), (-1, -2), 0.3, GREY_BORDER),
            ]))
            elements.append(ing_table)

        elements.append(Paragraph("Préparation", section_style))
        for step in sorted(steps, key=lambda s: s.get("order", 0)):
            elements.append(
                Paragraph(
                    f"<b>{step.get('order', '')}.</b>  {step.get('description', '')}",
                    step_style,
                )
            )

    tags = recipe.get("tags", [])
    if tags:
        elements.append(Spacer(1, 0.4 * cm))
        elements.append(Paragraph(
            "Tags : " + ", ".join(tags),
            ParagraphStyle("Tags", parent=body_style, fontSize=8, textColor=colors.HexColor("#a8a29e")),
        ))

    notes = recipe.get("notes")
    if notes:
        elements.append(Spacer(1, 0.4 * cm))
        elements.append(Paragraph("Notes", section_style))
        elements.append(Paragraph(notes.replace("\n", "<br/>"), note_style))

    source = recipe.get("source", {})
    if source.get("url"):
        elements.append(Spacer(1, 0.3 * cm))
        elements.append(Paragraph(
            f"Source : {source['url']}",
            ParagraphStyle("Source", parent=body_style, fontSize=7, textColor=colors.HexColor("#a8a29e")),
        ))

    doc.build(elements)
    buf.seek(0)

    filename = f"recette_{slug}.pdf"
    return Response(
        content=buf.read(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
