from fastapi import APIRouter, HTTPException, UploadFile

from app.services.extraction import extract_from_file

router = APIRouter()


@router.post("/upload")
async def upload_file(file: UploadFile):
    if not file.content_type:
        raise HTTPException(status_code=400, detail="Type de fichier non reconnu")

    allowed = {"image/jpeg", "image/png", "image/webp", "application/pdf"}
    if file.content_type not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Type non supporté : {file.content_type}. Formats acceptés : JPEG, PNG, WebP, PDF",
        )

    contents = await file.read()
    if len(contents) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Fichier trop volumineux (max 20 Mo)")

    result = extract_from_file(contents, file.content_type, file.filename)
    return result
