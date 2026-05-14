# filepath: backend/db/supabase.py
import os
from typing import Optional
from supabase import create_client, Client


def _get_client() -> Client:
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_ANON_KEY")
    if not url or not key:
        raise ValueError("SUPABASE_URL and SUPABASE_ANON_KEY environment variables must be set")
    return create_client(url, key)


async def create_session() -> str:
    client = _get_client()
    result = client.table("sessions").insert({}).execute()
    return result.data[0]["id"]


async def save_message(
    session_id: str,
    role: str,
    content: str,
    intent: Optional[str] = None,
) -> None:
    client = _get_client()
    data: dict = {
        "session_id": session_id,
        "role": role,
        "content": content,
    }
    if intent:
        data["intent"] = intent
    client.table("messages").insert(data).execute()


async def get_messages(session_id: str) -> list:
    client = _get_client()
    result = (
        client.table("messages")
        .select("*")
        .eq("session_id", session_id)
        .order("created_at")
        .execute()
    )
    return result.data


async def get_all_sessions() -> list:
    client = _get_client()
    sessions_result = (
        client.table("sessions")
        .select("*")
        .order("created_at", desc=True)
        .limit(50)
        .execute()
    )
    sessions = sessions_result.data
    if not sessions:
        return []

    session_ids = [s["id"] for s in sessions]
    messages_result = (
        client.table("messages")
        .select("session_id, content")
        .in_("session_id", session_ids)
        .eq("role", "user")
        .order("created_at")
        .execute()
    )

    preview_map: dict = {}
    for msg in messages_result.data:
        sid = msg["session_id"]
        if sid not in preview_map:
            preview_map[sid] = msg["content"]

    for session in sessions:
        session["preview"] = preview_map.get(session["id"], "새 대화")

    return sessions
