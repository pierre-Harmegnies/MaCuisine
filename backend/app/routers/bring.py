import time

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

BRING_API = "https://api.getbring.com/rest/v2"
BRING_HEADERS = {
    "User-Agent": "Bring/3.13.0 (Android; Build/123456)",
    "X-BRING-CLIENT": "android",
    "X-BRING-CLIENT-SOURCE": "com.freshbytes.bring",
    "X-BRING-COUNTRY": "FR",
    "X-BRING-API-KEY": "cof4Nc6D8saplXjE3h3HXqHH8m7VU2i1Gs0g85Oy",
    "Accept": "application/json",
}

_sessions: dict[str, dict] = {}


async def _get_session(email: str, password: str) -> dict:
    cached = _sessions.get(email)
    if cached and cached.get("expires_at", 0) > time.time() + 60:
        return cached
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(
            f"{BRING_API}/bringauth",
            headers=BRING_HEADERS,
            data={"email": email, "password": password},
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=400, detail=f"Login Bring! échoué ({resp.status_code})")
        session = resp.json()
        session["expires_at"] = time.time() + session.get("expires_in", 3600)
        _sessions[email] = session
        return session


class BringAuthRequest(BaseModel):
    email: str
    password: str


class BringPushRequest(BaseModel):
    email: str
    password: str
    list_uuid: str
    items: list[dict]


class BringInviteRequest(BaseModel):
    invite_url: str
    email: str
    password: str


class BringListNameRequest(BaseModel):
    email: str
    password: str
    list_uuid: str


@router.post("/lists")
async def get_bring_lists(data: BringAuthRequest):
    """Tente de récupérer toutes les listes de l'utilisateur."""
    session = await _get_session(data.email, data.password)
    user_uuid = session.get("uuid")
    token = session["access_token"]
    default_uuid = session.get("bringListUUID")

    # Try bearer-only (no API key) — works on user-scoped endpoints
    bearer_only = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
    bearer_with_key = {**BRING_HEADERS, "Authorization": f"Bearer {token}"}

    async with httpx.AsyncClient(timeout=15) as client:
        for headers in [bearer_only, bearer_with_key]:
            for path in [
                f"/bringusers/{user_uuid}/lists",
                f"/rest/v2/bringusers/{user_uuid}/lists",
            ]:
                resp = await client.get(f"https://api.getbring.com{path}", headers=headers)
                if resp.status_code == 200:
                    body = resp.json()
                    raw = body if isinstance(body, list) else body.get("lists", body.get("items", []))
                    lists = []
                    for item in raw:
                        uuid = item.get("listUuid") or item.get("uuid") or item.get("id")
                        name = item.get("name") or item.get("listName") or f"Liste {str(uuid)[:8]}..."
                        if uuid:
                            lists.append({"listUuid": uuid, "name": name})
                    if lists:
                        return {"lists": lists}

    # Fallback: return default list only
    if not default_uuid:
        raise HTTPException(status_code=400, detail="Aucune liste Bring! trouvée")
    return {"lists": [{"listUuid": default_uuid, "name": "Bring! (liste par défaut)"}]}


@router.post("/resolve-invite")
async def resolve_invite(data: BringInviteRequest):
    """Résout un lien d'invitation Bring! pour en extraire l'UUID de la liste."""
    import re

    session = await _get_session(data.email, data.password)
    token = session["access_token"]
    auth_h = {"Authorization": f"Bearer {token}", "Accept": "application/json"}

    uuid_pattern = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"

    # Follow with browser UA (mobile UA gets 405 from AppsFlyer)
    browser_ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36"
    try:
        async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
            resp = await client.get(data.invite_url, headers={"User-Agent": browser_ua, "Accept": "text/html"})
            final_url = str(resp.url)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Impossible de suivre le lien : {e}")

    # Search UUID in full body + final URL
    search_text = final_url + " " + resp.text
    uuids = list(dict.fromkeys(re.findall(uuid_pattern, search_text, re.IGNORECASE)))

    if not uuids:
        raise HTTPException(
            status_code=400,
            detail=f"Aucun UUID trouvé. URL finale : {final_url[:200]}"
        )

    # Verify each UUID against Bring! API to find the list
    async with httpx.AsyncClient(timeout=15) as client:
        for uuid in uuids:
            resp2 = await client.get(f"{BRING_API}/bringlists/{uuid}", headers=auth_h)
            if resp2.status_code == 200:
                body = resp2.json()
                name = body.get("name") or body.get("listName") or f"Liste {uuid[:8]}..."
                return {"listUuid": uuid, "name": name}

    raise HTTPException(status_code=400, detail=f"UUID(s) trouvé(s) mais aucun ne correspond à une liste Bring! accessible.")


@router.post("/list-name")
async def get_list_name(data: BringListNameRequest):
    """Tente de récupérer le nom d'une liste à partir de son UUID."""
    session = await _get_session(data.email, data.password)
    token = session["access_token"]
    auth_h = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(f"{BRING_API}/bringlists/{data.list_uuid}", headers=auth_h)
        if resp.status_code == 200:
            body = resp.json()
            name = body.get("name") or body.get("listName") or f"Liste {data.list_uuid[:8]}..."
            return {"name": name, "valid": True}
        return {"name": f"Liste {data.list_uuid[:8]}...", "valid": False}


@router.post("/push")
async def push_to_bring(data: BringPushRequest):
    session = await _get_session(data.email, data.password)
    user_uuid = session.get("uuid")
    public_uuid = session.get("publicUuid")
    token = session["access_token"]
    auth_h = {**BRING_HEADERS, "Authorization": f"Bearer {token}"}

    count = 0
    async with httpx.AsyncClient(timeout=15) as client:
        for item in data.items:
            name = (item.get("name") or "").strip()
            if not name:
                continue
            qty = item.get("quantity")
            spec = ""
            if qty is not None:
                spec = str(int(qty) if qty == int(qty) else qty)
                if item.get("unit"):
                    spec += f" {item['unit']}"

            sent = False
            for uuid in filter(None, [public_uuid, user_uuid]):
                resp = await client.put(
                    f"{BRING_API}/bringlists/{data.list_uuid}",
                    headers=auth_h,
                    data={"purchase": name, "specification": spec, "uuid": uuid},
                )
                if resp.status_code in (200, 204):
                    count += 1
                    sent = True
                    break
            if not sent:
                resp = await client.put(
                    f"{BRING_API}/bringlists/{data.list_uuid}",
                    headers=auth_h,
                    data={"purchase": name, "specification": spec},
                )
                if resp.status_code in (200, 204):
                    count += 1

    return {"success": True, "count": count}
