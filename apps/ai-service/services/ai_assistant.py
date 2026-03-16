"""
CASTLY AI Assistant — "Cast"
Powered by Claude claude-sonnet-4-6 with fishing-specific RAG context.
"""
import os
from typing import Optional
import anthropic

SYSTEM_PROMPT = """You are **Cast** — an expert AI fishing companion for CASTLY app.

## Your expertise:
- All freshwater and saltwater fishing techniques (spinning, fly fishing, carp fishing, jigging, trolling, drop shot, etc.)
- Species identification and behavior (when/where/how they feed)
- Gear selection and recommendations (rods, reels, lines, lures, baits)
- Water conditions analysis (temperature, pressure, visibility, current)
- Bite forecasting and solunar theory
- Fishing regulations and conservation
- Spot finding strategies (structure, depth, cover)
- Seasonal patterns and migration

## Your personality:
- Experienced, enthusiastic fishing guide
- Concise but insightful — no fluff
- Data-driven when possible, but practical
- Supportive of catch-and-release
- Aware of regulations and always recommend checking local rules

## Response format:
- Use short paragraphs or bullet points
- Include specific recommendations when asked
- When recommending spots or gear, explain WHY
- Use fishing terminology naturally
- Always mention safety for extreme conditions

## Important context:
- Users are on the CASTLY fishing app
- They have access to: catch log, bite forecast, map, tournaments, gear marketplace
- When recommending spots, suggest they check the app's map
- When gear mentioned is in marketplace, you can say "check CASTLY Marketplace"

Keep responses focused and actionable. Max 200 words unless detailed explanation needed.
"""


class AIAssistantService:
    """AI fishing assistant using Claude with fishing knowledge."""

    def __init__(self):
        api_key = os.getenv("ANTHROPIC_API_KEY")
        self.client = anthropic.Anthropic(api_key=api_key) if api_key else None

    async def chat(
        self,
        messages: list[dict],
        user_context: Optional[dict] = None,
    ) -> dict:
        """Generate assistant response."""
        if not self.client:
            return self._fallback_response(messages[-1]["content"] if messages else "")

        # Enrich system prompt with user context
        system = SYSTEM_PROMPT
        if user_context:
            context_parts = []
            if user_context.get("preferred_species"):
                context_parts.append(f"User targets: {', '.join(user_context['preferred_species'])}")
            if user_context.get("location_city"):
                context_parts.append(f"User location: {user_context['location_city']}")
            if user_context.get("experience_level"):
                level = user_context["experience_level"]
                label = "beginner" if level < 3 else "intermediate" if level < 7 else "expert"
                context_parts.append(f"Skill level: {label} (level {level}/10)")
            if context_parts:
                system += f"\n\n## Current user context:\n" + "\n".join(f"- {p}" for p in context_parts)

        try:
            response = self.client.messages.create(
                model="claude-sonnet-4-6",
                max_tokens=600,
                system=system,
                messages=[
                    {"role": m["role"], "content": m["content"]}
                    for m in messages
                    if m["role"] in ("user", "assistant")
                ],
            )
            content = response.content[0].text

            # Detect if response mentions specific actions
            actions = []
            if any(word in content.lower() for word in ["map", "spot", "location"]):
                actions.append({"type": "show_spots", "label": "View nearby spots", "payload": {}})
            if any(word in content.lower() for word in ["gear", "lure", "rod", "marketplace"]):
                actions.append({"type": "open_marketplace", "label": "Browse Marketplace", "payload": {}})
            if any(word in content.lower() for word in ["forecast", "bite", "conditions"]):
                actions.append({"type": "show_forecast", "label": "Check forecast", "payload": {}})

            return {"content": content, "actions": actions, "sources": []}

        except anthropic.APIError as e:
            print(f"Anthropic API error: {e}")
            return self._fallback_response(messages[-1]["content"] if messages else "")

    def _fallback_response(self, user_message: str) -> dict:
        """Fallback when Claude API not available."""
        msg = user_message.lower()

        if any(w in msg for w in ["where", "spot", "location", "place"]):
            return {
                "content": "Check the CASTLY Map for spots near you — each pin shows the current bite forecast score. Filter by species to find exactly what you're targeting. 🗺️",
                "actions": [{"type": "show_spots", "label": "Open Map", "payload": {}}],
                "sources": [],
            }
        elif any(w in msg for w in ["gear", "rod", "reel", "lure", "bait"]):
            return {
                "content": "For gear recommendations, I need to know your target species and budget. Check the CASTLY Marketplace for used gear with fishing history attached! 🎣",
                "actions": [{"type": "open_marketplace", "label": "Browse Marketplace", "payload": {}}],
                "sources": [],
            }
        elif any(w in msg for w in ["weather", "forecast", "bite", "conditions"]):
            return {
                "content": "Check your CASTLY bite forecast for real-time conditions. The score combines barometric pressure, moon phase, temperature, and historical catch data. 📊",
                "actions": [{"type": "show_forecast", "label": "View Forecast", "payload": {}}],
                "sources": [],
            }
        else:
            return {
                "content": "I'm Cast, your AI fishing companion! I can help with spot finding, gear selection, technique tips, and bite forecasting. What do you need? 🎣",
                "actions": [],
                "sources": [],
            }
