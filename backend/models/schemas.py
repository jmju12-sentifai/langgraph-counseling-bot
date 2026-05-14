# filepath: backend/models/schemas.py
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    session_id: str
    response: str
    intent: str


class SessionResponse(BaseModel):
    session_id: str


class MessageRecord(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    intent: Optional[str] = None
    created_at: datetime


class HistoryResponse(BaseModel):
    messages: List[MessageRecord]


class SessionRecord(BaseModel):
    id: str
    created_at: datetime
    preview: Optional[str] = None


class SessionsResponse(BaseModel):
    sessions: List[SessionRecord]
