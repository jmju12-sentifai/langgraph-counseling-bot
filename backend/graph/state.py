# filepath: backend/graph/state.py
from typing import TypedDict


class MindflowState(TypedDict):
    session_id: str
    user_message: str
    intent: str           # "joke" | "counsel"
    agent_response: str   # Agent 2 or Agent 3 response
    final_response: str   # Agent 4 final response with empathy layer
    chat_history: list    # Previous conversation history
