from pydantic import BaseModel, HttpUrl
from fastapi import APIRouter, HTTPException

from app.services.scraper import check_url, extract_from_url

router = APIRouter()


class UrlRequest(BaseModel):
    url: HttpUrl


class UrlExtractRequest(BaseModel):
    url: HttpUrl
    use_ai: bool = True


def _validate_url(url: str):
    from urllib.parse import urlparse
    parsed = urlparse(url)
    hostname = parsed.hostname or ""
    if hostname in ("localhost", "127.0.0.1", "0.0.0.0") or hostname.startswith("192.168.") or hostname.startswith("10."):
        raise HTTPException(status_code=400, detail="URL locale non autorisée")


def _handle_scrape_error(e: Exception):
    msg = str(e)
    if "403" in msg or "Forbidden" in msg:
        raise HTTPException(status_code=400, detail="Ce site bloque l'accès automatique")
    if "405" in msg or "Method Not Allowed" in msg:
        raise HTTPException(status_code=400, detail="Ce site ne permet pas l'extraction automatique")
    if "404" in msg or "Not Found" in msg:
        raise HTTPException(status_code=400, detail="Page introuvable")
    if "Timeout" in msg or "timed out" in msg:
        raise HTTPException(status_code=400, detail="Le site met trop de temps à répondre")
    raise HTTPException(status_code=400, detail=f"Impossible d'accéder à cette URL : {msg}")


@router.post("/url/check")
async def check_url_endpoint(data: UrlRequest):
    url = str(data.url)
    _validate_url(url)
    try:
        result = await check_url(url)
    except Exception as e:
        _handle_scrape_error(e)
    return result


@router.post("/url")
async def scrape_url(data: UrlExtractRequest):
    url = str(data.url)
    _validate_url(url)
    try:
        result = await extract_from_url(url, use_ai=data.use_ai)
    except Exception as e:
        _handle_scrape_error(e)
    return result
