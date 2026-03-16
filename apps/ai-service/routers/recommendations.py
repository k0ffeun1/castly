"""Recommendations router."""
from fastapi import APIRouter, Request
from models.schemas import SpotRecommendationRequest

router = APIRouter()


@router.post("/recommend-spots")
async def recommend_spots(request: Request, body: SpotRecommendationRequest):
    """Get personalized spot recommendations."""
    forecast_service = request.state.forecast_service

    # For now — delegate to forecast service per spot (in V2: full recommendation model)
    recommendations = []

    return {"recommendations": recommendations}
