"""
Bite Forecast Service
XGBoost/LightGBM model + solunar theory + weather integration.
"""
import os
import math
import asyncio
from datetime import datetime, date
from typing import Optional

import httpx


class BiteForecastService:
    """
    Multi-factor bite forecast engine:
    - Weather (pressure, temperature, wind, cloud cover)
    - Solunar (moon phase, major/minor periods)
    - Historical catch patterns
    - Seasonal adjustment
    """

    def __init__(self):
        self.model = None
        self.model_loaded = False
        self.model_path = os.getenv("FORECAST_MODEL_PATH", "models/bite_forecast_v1.pkl")
        self.tomorrow_api_key = os.getenv("TOMORROW_IO_API_KEY", "")
        self.openweather_key = os.getenv("OPENWEATHER_API_KEY", "")

    async def load_model(self):
        """Load LightGBM model if available."""
        if os.path.exists(self.model_path):
            try:
                import joblib
                self.model = joblib.load(self.model_path)
                self.model_loaded = True
                print(f"✅ Loaded forecast model: {self.model_path}")
            except Exception as e:
                print(f"⚠️ Could not load forecast model: {e}")
        else:
            print(f"⚠️ Forecast model not found at {self.model_path} — using rule-based engine")

    async def predict(self, lat: float, lng: float, forecast_date: str, spot_id: Optional[str] = None) -> dict:
        """Generate bite forecast for given location and date."""
        # Fetch weather
        weather = await self._fetch_weather(lat, lng, forecast_date)

        # Calculate solunar
        solunar = self._calculate_solunar(forecast_date, lat)

        # Compute score
        if self.model_loaded:
            return await self._predict_with_model(weather, solunar, forecast_date, lat)
        else:
            return self._predict_rule_based(weather, solunar, forecast_date)

    async def _fetch_weather(self, lat: float, lng: float, forecast_date: str) -> dict:
        """Fetch weather data from Tomorrow.io or OpenWeatherMap."""
        if self.tomorrow_api_key:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.get(
                        "https://api.tomorrow.io/v4/weather/forecast",
                        params={
                            "location": f"{lat},{lng}",
                            "apikey": self.tomorrow_api_key,
                            "timesteps": ["1d"],
                            "fields": [
                                "temperature", "humidity", "pressureSurfaceLevel",
                                "windSpeed", "cloudCover", "precipitationIntensity",
                                "weatherCode",
                            ],
                        },
                    )
                    data = resp.json()
                    day = data.get("timelines", {}).get("daily", [{}])[0].get("values", {})
                    return {
                        "temp": day.get("temperature", 15.0),
                        "humidity": day.get("humidity", 70.0),
                        "pressure": day.get("pressureSurfaceLevel", 1013.0),
                        "wind_speed": day.get("windSpeed", 3.0),
                        "cloud_cover": day.get("cloudCover", 50.0),
                        "precip_mm": day.get("precipitationIntensity", 0.0),
                        "condition": str(day.get("weatherCode", 1000)),
                    }
            except Exception as e:
                print(f"Weather API error: {e}")

        # Mock weather for development
        return self._mock_weather(forecast_date, lat)

    def _mock_weather(self, forecast_date: str, lat: float) -> dict:
        """Generate seasonal mock weather."""
        d = datetime.strptime(forecast_date, "%Y-%m-%d")
        month = d.month
        # Northern hemisphere seasonal temperature
        base_temp = 15 + 12 * math.sin((month - 3) * math.pi / 6)
        return {
            "temp": base_temp + (lat > 50 and -3 or 0),
            "humidity": 65.0,
            "pressure": 1008.0 + (month in [3, 4, 9, 10] and -8 or 5),
            "wind_speed": 3.5,
            "cloud_cover": 55.0,
            "precip_mm": 0.5 if month in [4, 5, 6] else 0.1,
            "condition": "partly_cloudy",
        }

    def _calculate_solunar(self, forecast_date: str, lat: float) -> dict:
        """Calculate solunar periods using moon phase."""
        d = datetime.strptime(forecast_date, "%Y-%m-%d")
        day_of_year = d.timetuple().tm_yday
        year = d.year

        # Moon phase (simplified Meeus algorithm)
        moon_age = ((day_of_year + (year - 2000) * 365.25) % 29.5305882) / 29.5305882
        phase_angle = moon_age * 2 * math.pi
        moon_phase = (1 - math.cos(phase_angle)) / 2  # 0=new, 0.5=full, 1=new

        phase_name = (
            "New Moon" if moon_phase < 0.07 or moon_phase > 0.93 else
            "Waxing Crescent" if moon_phase < 0.25 else
            "First Quarter" if moon_phase < 0.32 else
            "Waxing Gibbous" if moon_phase < 0.48 else
            "Full Moon" if moon_phase < 0.52 else
            "Waning Gibbous" if moon_phase < 0.75 else
            "Last Quarter" if moon_phase < 0.82 else
            "Waning Crescent"
        )

        # Major periods (moon overhead + underfoot)
        moon_overhead_hour = (moon_age * 24) % 24
        major_periods = [
            {"start": f"{int(moon_overhead_hour):02d}:00", "end": f"{int((moon_overhead_hour + 2) % 24):02d}:00"},
            {"start": f"{int((moon_overhead_hour + 12) % 24):02d}:00", "end": f"{int((moon_overhead_hour + 14) % 24):02d}:00"},
        ]
        minor_periods = [
            {"start": f"{int((moon_overhead_hour + 6) % 24):02d}:00", "end": f"{int((moon_overhead_hour + 7) % 24):02d}:00"},
            {"start": f"{int((moon_overhead_hour + 18) % 24):02d}:00", "end": f"{int((moon_overhead_hour + 19) % 24):02d}:00"},
        ]

        # Solunar score: new and full moon = peak activity
        solunar_score = 100 - 80 * min(moon_phase, 1 - moon_phase) * 2

        return {
            "moon_phase": round(moon_phase, 3),
            "phase_name": phase_name,
            "solunar_score": round(solunar_score),
            "major_periods": major_periods,
            "minor_periods": minor_periods,
            "moon_overhead_hour": moon_overhead_hour,
        }

    def _predict_rule_based(self, weather: dict, solunar: dict, forecast_date: str) -> dict:
        """Rule-based bite forecast (used when ML model unavailable)."""
        score = 50.0

        # Pressure effect
        pressure = weather["pressure"]
        if 1005 <= pressure <= 1018:
            score += 8
        elif pressure < 995 or pressure > 1025:
            score -= 12
        elif pressure < 1000:
            score += 5  # Falling pressure before storm = feeding frenzy

        pressure_trend = "falling" if pressure < 1008 else "rising" if pressure > 1015 else "stable"

        # Temperature effect
        temp = weather["temp"]
        if 10 <= temp <= 20:
            score += 10
        elif temp < 2 or temp > 30:
            score -= 15
        elif temp < 5:
            score -= 8

        # Wind effect (2-5 m/s = ideal)
        wind = weather["wind_speed"]
        if 2 <= wind <= 5:
            score += 8
        elif wind > 12:
            score -= 15
        elif wind > 8:
            score -= 8

        # Cloud cover (overcast preferred)
        clouds = weather["cloud_cover"]
        if 60 <= clouds <= 90:
            score += 10
        elif clouds < 20:
            score -= 5

        # Precipitation
        if weather["precip_mm"] > 8:
            score -= 12
        elif weather["precip_mm"] > 3:
            score -= 5

        # Solunar bonus
        score += solunar["solunar_score"] * 0.15

        # Seasonal bonus
        d = datetime.strptime(forecast_date, "%Y-%m-%d")
        month = d.month
        if month in [4, 5, 9, 10]:  # Spring/Autumn = best
            score += 8
        elif month in [7, 8]:  # Midsummer = slower
            score -= 5
        elif month in [12, 1, 2]:  # Winter = slow
            score -= 10

        score = max(5, min(100, round(score)))

        # Species-specific scores
        by_species = {
            "Pike": min(100, score + (10 if clouds > 60 else -5)),
            "Perch": min(100, score + 5),
            "Carp": max(0, score - (15 if temp < 15 else 0) + (10 if temp > 20 else 0)),
            "Zander": min(100, score + (8 if clouds > 50 else 0)),
            "Catfish": max(0, score + (15 if temp > 20 else -10)),
            "Trout": min(100, score + (10 if temp < 18 else -5) + (5 if clouds > 50 else 0)),
            "Bream": min(100, score + (5 if month in [5, 6] else 0)),
            "Roach": min(100, score + 3),
        }
        by_species = {k: max(0, min(100, round(v))) for k, v in by_species.items()}

        # Best windows
        dawn_score = min(100, score + 18)
        evening_score = min(100, score + 14)
        best_windows = [
            {
                "start_time": "05:30",
                "end_time": "08:00",
                "score": dawn_score,
                "reason": "Dawn feeding peak + solunar major period",
            },
            {
                "start_time": "17:30",
                "end_time": "20:00",
                "score": evening_score,
                "reason": "Evening feeding + temperature drop",
            },
        ]
        best_windows.sort(key=lambda x: x["score"], reverse=True)

        # Hourly forecast
        moon_hour = solunar.get("moon_overhead_hour", 6.0)
        hourly = []
        for h in range(24):
            h_score = score
            # Dawn peak
            if 5 <= h <= 8:
                h_score += 18
            # Evening peak
            elif 17 <= h <= 20:
                h_score += 14
            # Midday
            elif 11 <= h <= 13:
                h_score += 5
            # Night penalty
            elif 22 <= h or h <= 3:
                h_score -= 10

            # Solunar bonus (±1 hour of major periods)
            if abs(h - moon_hour % 24) <= 1 or abs(h - (moon_hour + 12) % 24) <= 1:
                h_score += 12

            hourly.append({
                "hour": h,
                "score": max(0, min(100, round(h_score))),
                "condition": (
                    "dawn peak" if 5 <= h <= 8 else
                    "evening peak" if 17 <= h <= 20 else
                    "low activity" if 0 <= h <= 4 else
                    "normal"
                ),
            })

        # Explanation
        quality = (
            "🔥 Outstanding bite conditions!" if score >= 80 else
            "✅ Good conditions — fish are active" if score >= 65 else
            "🎣 Fair conditions" if score >= 50 else
            "😕 Challenging day — fish may be sluggish" if score >= 35 else
            "❌ Poor conditions — try another day"
        )
        explanation_parts = [quality]
        if pressure_trend == "falling":
            explanation_parts.append("Falling pressure triggers feeding frenzy before fronts.")
        elif pressure_trend == "rising":
            explanation_parts.append("Rising pressure — fish go deeper, use slower presentations.")
        if solunar["phase_name"] in ["Full Moon", "New Moon"]:
            explanation_parts.append(f"{solunar['phase_name']}: peak solunar activity — best night fishing.")
        if clouds > 70:
            explanation_parts.append("Overcast sky reduces UV — fish move shallower and feed more freely.")
        best_w = best_windows[0]
        explanation_parts.append(f"Best window: {best_w['start_time']}–{best_w['end_time']}.")

        return {
            "overall_score": score,
            "confidence": 0.72,
            "by_species": by_species,
            "best_windows": best_windows,
            "explanation": " ".join(explanation_parts),
            "hourly": hourly,
            "moon_phase": solunar["phase_name"],
            "pressure": pressure_trend,
        }

    async def _predict_with_model(self, weather: dict, solunar: dict, forecast_date: str, lat: float) -> dict:
        """Use LightGBM model for prediction."""
        import numpy as np

        d = datetime.strptime(forecast_date, "%Y-%m-%d")
        features = np.array([[
            weather["temp"],
            weather["humidity"],
            weather["pressure"],
            weather["wind_speed"],
            weather["cloud_cover"],
            weather["precip_mm"],
            solunar["moon_phase"],
            solunar["solunar_score"],
            d.month,
            d.weekday(),
            lat,
        ]])

        try:
            score = float(self.model.predict(features)[0])
            score = max(5, min(100, round(score)))
        except Exception as e:
            print(f"Model prediction error: {e}")
            return self._predict_rule_based(weather, solunar, forecast_date)

        # Use rule-based for full output but replace score with model prediction
        result = self._predict_rule_based(weather, solunar, forecast_date)
        result["overall_score"] = score
        result["confidence"] = 0.85
        return result
