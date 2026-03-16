"""
CASTLY AI Service
FastAPI application for fish recognition, bite forecasting, and AI assistant.
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from routers import fish_id, forecast, assistant, recommendations
from services.fish_recognition import FishRecognitionService
from services.bite_forecast import BiteForecastService

load_dotenv()

AI_SERVICE_SECRET = os.getenv("AI_SERVICE_SECRET", "internal-secret")

# Global service instances (loaded once at startup)
fish_service: FishRecognitionService | None = None
forecast_service: BiteForecastService | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load ML models at startup."""
    global fish_service, forecast_service

    print("🚀 Loading CASTLY AI models...")

    fish_service = FishRecognitionService()
    await fish_service.load_model()
    print("✅ Fish recognition model loaded")

    forecast_service = BiteForecastService()
    await forecast_service.load_model()
    print("✅ Bite forecast model loaded")

    print("🎣 CASTLY AI Service ready!")

    yield  # App runs here

    # Cleanup
    print("Shutting down AI service...")


app = FastAPI(
    title="CASTLY AI Service",
    description="Fish recognition, bite forecasting, and AI assistant",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS (internal service — restricted)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Tighten in production
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


# ── Auth dependency ──────────────────────────────────────────

def verify_service_secret(x_service_secret: str = Header(..., alias="X-Service-Secret")) -> None:
    """Verify internal service-to-service auth."""
    if x_service_secret != AI_SERVICE_SECRET:
        raise HTTPException(status_code=403, detail="Invalid service secret")


# ── Inject services into request state ───────────────────────

@app.middleware("http")
async def inject_services(request, call_next):
    request.state.fish_service = fish_service
    request.state.forecast_service = forecast_service
    response = await call_next(request)
    return response


# ── Routers ──────────────────────────────────────────────────

app.include_router(
    fish_id.router,
    prefix="",
    dependencies=[Depends(verify_service_secret)],
)
app.include_router(
    forecast.router,
    prefix="",
    dependencies=[Depends(verify_service_secret)],
)
app.include_router(
    assistant.router,
    prefix="",
    dependencies=[Depends(verify_service_secret)],
)
app.include_router(
    recommendations.router,
    prefix="",
    dependencies=[Depends(verify_service_secret)],
)


# ── Health ────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "models": {
            "fish_recognition": fish_service is not None and fish_service.model_loaded,
            "bite_forecast": forecast_service is not None and forecast_service.model_loaded,
        },
        "version": "1.0.0",
    }
