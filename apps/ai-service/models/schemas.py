"""Pydantic schemas for AI service."""
from pydantic import BaseModel, HttpUrl
from typing import Optional


class FishIdentifyRequest(BaseModel):
    imageUrl: Optional[str] = None
    imageBase64: Optional[str] = None


class AlternativeSpecies(BaseModel):
    species: str
    confidence: float


class FishIdentifyResult(BaseModel):
    species: str
    scientific_name: Optional[str] = None
    confidence: float
    alternatives: list[AlternativeSpecies] = []
    estimated_weight_grams: Optional[int] = None
    estimated_length_mm: Optional[int] = None
    trophy_potential: str = "none"  # none, good, great, record
    world_record_kg: Optional[float] = None
    description: Optional[str] = None
    facts: list[str] = []
    recommendation: str = "keep"  # keep, release, check_regulations
    quality_score: Optional[float] = None  # 0-10 for tournament use


class AssistantMessage(BaseModel):
    role: str  # user | assistant
    content: str


class UserContext(BaseModel):
    preferred_species: list[str] = []
    location_city: Optional[str] = None
    experience_level: Optional[int] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    spot_id: Optional[str] = None
    session_id: Optional[str] = None


class AssistantRequest(BaseModel):
    messages: list[AssistantMessage]
    user_context: Optional[UserContext] = None


class AssistantResponse(BaseModel):
    content: str
    sources: list[str] = []
    actions: list[dict] = []


class ForecastRequest(BaseModel):
    lat: float
    lng: float
    date: str  # YYYY-MM-DD
    spot_id: Optional[str] = None


class HourlyForecast(BaseModel):
    hour: int
    score: float
    condition: str


class ForecastWindow(BaseModel):
    start_time: str
    end_time: str
    score: float
    reason: str


class BiteForecastResult(BaseModel):
    overall_score: float
    confidence: float
    by_species: dict[str, float]
    best_windows: list[ForecastWindow]
    explanation: str
    hourly: list[HourlyForecast]
    moon_phase: str
    pressure: str


class SpotRecommendationRequest(BaseModel):
    user_id: str
    lat: float
    lng: float
    radius_km: float = 50.0
    species: Optional[str] = None
    date: Optional[str] = None
    preferred_species: list[str] = []
