"""Bite forecast router."""
from fastapi import APIRouter, Request, HTTPException
from models.schemas import ForecastRequest

router = APIRouter()


@router.post("/bite-forecast")
async def get_forecast(request: Request, body: ForecastRequest):
    """Get bite forecast for location and date."""
    forecast_service = request.state.forecast_service
    if not forecast_service:
        raise HTTPException(status_code=503, detail="Forecast service not available")

    result = await forecast_service.predict(
        lat=body.lat,
        lng=body.lng,
        forecast_date=body.date,
        spot_id=body.spot_id,
    )

    return {"result": result}


@router.get("/bite-forecast")
async def get_forecast_get(
    request: Request,
    lat: float,
    lng: float,
    date: str | None = None,
    spot_id: str | None = None,
):
    """GET version of bite forecast (for convenience)."""
    from datetime import datetime
    forecast_date = date or datetime.now().strftime("%Y-%m-%d")

    forecast_service = request.state.forecast_service
    if not forecast_service:
        raise HTTPException(status_code=503, detail="Forecast service not available")

    result = await forecast_service.predict(lat=lat, lng=lng, forecast_date=forecast_date, spot_id=spot_id)
    return {"result": result}
