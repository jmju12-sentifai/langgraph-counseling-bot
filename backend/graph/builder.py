# filepath: backend/graph/builder.py
from langgraph.graph import StateGraph, START, END
from .state import MindflowState
from .nodes import intent_classifier_node, joke_agent_node, counsel_agent_node, empathy_node
from .edges import route_by_intent


def build_graph():
    graph = StateGraph(MindflowState)

    graph.add_node("intent_classifier", intent_classifier_node)
    graph.add_node("joke_agent", joke_agent_node)
    graph.add_node("counsel_agent", counsel_agent_node)
    graph.add_node("empathy", empathy_node)

    graph.add_edge(START, "intent_classifier")

    graph.add_conditional_edges(
        "intent_classifier",
        route_by_intent,
        {
            "joke": "joke_agent",
            "counsel": "counsel_agent",
        },
    )

    graph.add_edge("joke_agent", "empathy")
    graph.add_edge("counsel_agent", "empathy")
    graph.add_edge("empathy", END)

    return graph.compile()


mindflow_graph = build_graph()
