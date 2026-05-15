# filepath: backend/api/chat.py
import asyncio
import json
import random
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from models.schemas import (
    ChatRequest,
    ChatResponse,
    SessionResponse,
    HistoryResponse,
    SessionsResponse,
)
from graph.builder import mindflow_graph
from graph.nodes import (
    aclassify_intent,
    ajoke_agent,
    acounsel_agent,
    aempathy_stream,
)
from db.supabase import create_session, save_message, get_messages, get_all_sessions

router = APIRouter()


# 진행 표시(Optimistic Response 변형): 분류 결과를 가볍게 알리는 중립적인 안내 문구.
# 톤 불일치 위험을 줄이기 위해 '준비 중'이라는 상태만 표현하고 본 답변과 분리되어 표시된다.
PROGRESS_INDICATORS = {
    "counsel": [
        "💭 상담 모드로 답변을 준비하고 있어요...",
        "💭 이야기를 차분히 정리하고 있어요...",
    ],
    "joke": [
        "🤔 재미있는 답변을 떠올리는 중이에요...",
        "🤔 위트 있게 답해볼게요...",
    ],
}


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    try:
        history = await get_messages(request.session_id)
        chat_history = [
            {"role": msg["role"], "content": msg["content"]} for msg in history
        ]

        initial_state = {
            "session_id": request.session_id,
            "user_message": request.message,
            "intent": "",
            "agent_response": "",
            "final_response": "",
            "chat_history": chat_history,
        }

        result = mindflow_graph.invoke(initial_state)

        await save_message(request.session_id, "user", request.message)
        await save_message(
            request.session_id,
            "assistant",
            result["final_response"],
            result["intent"],
        )

        return ChatResponse(
            session_id=request.session_id,
            response=result["final_response"],
            intent=result["intent"],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest):
    history = await get_messages(request.session_id)
    chat_history = [
        {"role": msg["role"], "content": msg["content"]} for msg in history
    ]

    async def generate():
        try:
            # 1) Agent1: 의도 분류 (가벼운 모델, 0.5~1초)
            intent = await aclassify_intent(request.message)
            yield _sse("intent", {"intent": intent})

            # 2) 진행 표시 (crisis는 생략하여 톤 불일치 회피)
            indicators = PROGRESS_INDICATORS.get(intent, [])
            if indicators:
                progress = random.choice(indicators)
                yield _sse("progress", {"text": progress})

            # 3) Agent2/3: 본 응답 생성
            if intent == "joke":
                agent_response = await ajoke_agent(request.message, chat_history)
            else:
                agent_response = await acounsel_agent(request.message, chat_history)

            # 4) Agent4: 공감 마무리 스트리밍
            collected: list[str] = []
            async for token in aempathy_stream(agent_response):
                collected.append(token)
                yield _sse("token", {"text": token})

            final_response = "".join(collected) or agent_response

            # 5) 저장 + 종료 이벤트
            await save_message(request.session_id, "user", request.message)
            await save_message(
                request.session_id,
                "assistant",
                final_response,
                intent,
            )
            yield _sse("done", {"intent": intent, "response": final_response})
        except Exception as e:
            yield _sse("error", {"detail": str(e)})

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/history/{session_id}", response_model=HistoryResponse)
async def get_history(session_id: str) -> HistoryResponse:
    try:
        messages = await get_messages(session_id)
        return HistoryResponse(messages=messages)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/session", response_model=SessionResponse)
async def create_new_session() -> SessionResponse:
    try:
        session_id = await create_session()
        return SessionResponse(session_id=session_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sessions", response_model=SessionsResponse)
async def list_sessions() -> SessionsResponse:
    try:
        sessions = await get_all_sessions()
        return SessionsResponse(sessions=sessions)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
