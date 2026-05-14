# filepath: backend/api/chat.py
from fastapi import APIRouter, HTTPException
from models.schemas import ChatRequest, ChatResponse, SessionResponse, HistoryResponse, SessionsResponse
from graph.builder import mindflow_graph
from db.supabase import create_session, save_message, get_messages, get_all_sessions

router = APIRouter()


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
