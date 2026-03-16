"""AI Assistant router."""
from fastapi import APIRouter, Request
from models.schemas import AssistantRequest
from services.ai_assistant import AIAssistantService

router = APIRouter()
_service: AIAssistantService | None = None


def get_service() -> AIAssistantService:
    global _service
    if _service is None:
        _service = AIAssistantService()
    return _service


@router.post("/assistant")
async def chat_with_assistant(request: Request, body: AssistantRequest):
    """Chat with AI fishing assistant Cast."""
    service = get_service()

    context = body.user_context.model_dump() if body.user_context else None

    response = await service.chat(
        messages=[m.model_dump() for m in body.messages],
        user_context=context,
    )

    return {"response": response}
