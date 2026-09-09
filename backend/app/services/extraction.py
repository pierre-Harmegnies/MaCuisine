import base64
import io
import json
from typing import Optional

import pdfplumber
import pytesseract
from pdf2image import convert_from_bytes
from PIL import Image, ImageEnhance, ImageFilter

from app.config import settings
from app.services.parser import parse_recipe_text

EXTRACTION_PROMPT = """Extrais la recette de ce document et retourne un JSON avec exactement ces champs :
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


import logging

logger = logging.getLogger(__name__)


def extract_from_file(contents: bytes, content_type: str, filename: Optional[str] = None) -> dict:
    if settings.anthropic_api_key:
        try:
            recipe = _extract_with_claude(contents, content_type)
        except Exception as e:
            logger.warning("Claude extraction failed, falling back to OCR: %s", e)
            recipe = _extract_with_ocr(contents, content_type)
    else:
        recipe = _extract_with_ocr(contents, content_type)

    recipe["source"] = {
        "type": "upload",
        "url": None,
        "original_filename": filename,
    }
    return recipe


def _extract_with_ocr(contents: bytes, content_type: str) -> dict:
    if content_type == "application/pdf":
        text = _extract_text_from_pdf(contents)
    else:
        text = _extract_text_from_image(contents)
    return parse_recipe_text(text)


def _extract_with_claude(contents: bytes, content_type: str) -> dict:
    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    data = base64.standard_b64encode(contents).decode("utf-8")

    if content_type == "application/pdf":
        content_block = {
            "type": "document",
            "source": {"type": "base64", "media_type": "application/pdf", "data": data},
        }
    else:
        content_block = {
            "type": "image",
            "source": {"type": "base64", "media_type": content_type, "data": data},
        }

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        messages=[{
            "role": "user",
            "content": [content_block, {"type": "text", "text": EXTRACTION_PROMPT}],
        }],
    )

    text = response.content[0].text
    text = text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1] if "\n" in text else text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()

    return json.loads(text)


def _extract_text_from_image(image_bytes: bytes) -> str:
    image = Image.open(io.BytesIO(image_bytes))

    if image.mode != "L":
        image = image.convert("L")
    image = ImageEnhance.Contrast(image).enhance(1.5)
    image = image.filter(ImageFilter.SHARPEN)

    if image.width > 3000:
        ratio = 3000 / image.width
        image = image.resize((3000, int(image.height * ratio)), Image.LANCZOS)

    text = pytesseract.image_to_string(image, lang="fra+eng")
    return text


def _extract_text_from_pdf(pdf_bytes: bytes) -> str:
    text_parts = []

    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text and page_text.strip():
                text_parts.append(page_text)

    if text_parts:
        return "\n\n".join(text_parts)

    images = convert_from_bytes(pdf_bytes, dpi=300)
    for img in images:
        text = pytesseract.image_to_string(img, lang="fra+eng")
        if text.strip():
            text_parts.append(text)

    return "\n\n".join(text_parts)
