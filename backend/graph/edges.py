# filepath: backend/graph/edges.py
from .state import MindflowState


def route_by_intent(state: MindflowState) -> str:
    intent = state.get("intent", "counsel")
    if intent == "joke":
        return "joke"
    return "counsel"
