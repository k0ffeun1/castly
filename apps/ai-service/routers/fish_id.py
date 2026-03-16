"""Fish identification router."""
from fastapi import APIRouter, Request, HTTPException
from models.schemas import FishIdentifyRequest, FishIdentifyResult

router = APIRouter()


@router.post("/identify-fish")
async def identify_fish(request: Request, body: FishIdentifyRequest):
    """Identify fish species from image URL or base64."""
    if not body.imageUrl and not body.imageBase64:
        raise HTTPException(status_code=400, detail="imageUrl or imageBase64 required")

    fish_service = request.state.fish_service
    if not fish_service:
        raise HTTPException(status_code=503, detail="Fish recognition service not available")

    result = await fish_service.identify(
        image_url=body.imageUrl,
        image_base64=body.imageBase64,
    )

    return {"result": result}
