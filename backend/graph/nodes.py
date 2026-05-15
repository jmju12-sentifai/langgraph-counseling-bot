# filepath: backend/graph/nodes.py
import json
import os
from typing import AsyncIterator
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from .state import MindflowState


_GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY")

# 가볍고 빠른 모델: 의도 분류(Agent1) / 농담(Agent2)
_fast_llm = ChatGoogleGenerativeAI(
    model="gemini-3.1-flash-lite",
    google_api_key=_GOOGLE_API_KEY,
    temperature=0.7,
)

# 일반 모델: 상담(Agent3) / 공감(Agent4)
_main_llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=_GOOGLE_API_KEY,
    temperature=0.7,
)


def _build_history_messages(chat_history: list) -> list:
    messages = []
    for msg in chat_history:
        if msg.get("role") == "user":
            messages.append(HumanMessage(content=msg["content"]))
        elif msg.get("role") == "assistant":
            messages.append(AIMessage(content=msg["content"]))
    return messages


_INTENT_SYSTEM_PROMPT = (
    "당신은 사용자 메시지의 의도를 분류하는 분류기입니다.\n"
    "사용자 메시지를 분석하여 다음 중 하나로 분류하세요:\n"
    '- "joke": 가벼운 잡담, 농담, 유머 요청, 일상적인 대화\n'
    '- "counsel": 감정 토로, 고민 상담, 스트레스, 심리적 어려움, 도움 요청\n\n'
    '반드시 JSON 형식으로만 응답하세요: {"intent": "joke"} 또는 {"intent": "counsel"}'
)


def _parse_intent(content: str) -> str:
    content = content.strip()
    if "```json" in content:
        content = content.split("```json")[1].split("```")[0].strip()
    elif "```" in content:
        content = content.split("```")[1].split("```")[0].strip()
    result = json.loads(content)
    intent = result.get("intent", "counsel")
    if intent not in ("joke", "counsel"):
        intent = "counsel"
    return intent


def intent_classifier_node(state: MindflowState) -> dict:
    messages = [
        SystemMessage(content=_INTENT_SYSTEM_PROMPT),
        HumanMessage(content=state["user_message"]),
    ]
    try:
        response = _fast_llm.invoke(messages)
        intent = _parse_intent(response.content)
    except Exception:
        intent = "counsel"
    return {"intent": intent}


async def aclassify_intent(user_message: str) -> str:
    messages = [
        SystemMessage(content=_INTENT_SYSTEM_PROMPT),
        HumanMessage(content=user_message),
    ]
    try:
        response = await _fast_llm.ainvoke(messages)
        return _parse_intent(response.content)
    except Exception:
        return "counsel"


_JOKE_SYSTEM_PROMPT = (
    "당신은 친근하고 위트 있는 친구입니다. "
    "상대방을 가볍게 웃게 해주세요. 짧고 유머러스한 응답을 제공하세요."
)


def joke_agent_node(state: MindflowState) -> dict:
    messages = [SystemMessage(content=_JOKE_SYSTEM_PROMPT)]
    messages.extend(_build_history_messages(state.get("chat_history", [])))
    messages.append(HumanMessage(content=state["user_message"]))

    try:
        response = _fast_llm.invoke(messages)
        agent_response = response.content
    except Exception:
        agent_response = "앗, 잠시 웃음이 멈췄어요! 다시 한번 말씀해 주시겠어요? 😄"
    return {"agent_response": agent_response}


async def ajoke_agent(user_message: str, chat_history: list) -> str:
    messages = [SystemMessage(content=_JOKE_SYSTEM_PROMPT)]
    messages.extend(_build_history_messages(chat_history))
    messages.append(HumanMessage(content=user_message))
    try:
        response = await _fast_llm.ainvoke(messages)
        return response.content
    except Exception:
        return "앗, 잠시 웃음이 멈췄어요! 다시 한번 말씀해 주시겠어요? 😄"


_COUNSEL_SYSTEM_PROMPT = (
    "당신은 공감 능력이 뛰어난 심리 상담사입니다.\n"
    "다음 원칙에 따라 응답하세요:\n"
    "1. 감정을 반영하고 인정하세요\n"
    "2. 개방형 질문을 활용하세요\n"
    "3. 판단하지 않고 경청하는 자세를 유지하세요\n"
    "4. 감정 반영 → 공감 표현 → 개방형 질문 순서로 응답을 구성하세요\n"
    "5. 따뜻하고 지지적인 언어를 사용하세요"
)


def counsel_agent_node(state: MindflowState) -> dict:
    messages = [SystemMessage(content=_COUNSEL_SYSTEM_PROMPT)]
    messages.extend(_build_history_messages(state.get("chat_history", [])))
    messages.append(HumanMessage(content=state["user_message"]))

    try:
        response = _main_llm.invoke(messages)
        agent_response = response.content
    except Exception:
        agent_response = (
            "지금 많이 힘드시겠어요. 제가 여기 있을게요. "
            "좀 더 자세히 이야기해 주실 수 있을까요?"
        )
    return {"agent_response": agent_response}


async def acounsel_agent(user_message: str, chat_history: list) -> str:
    messages = [SystemMessage(content=_COUNSEL_SYSTEM_PROMPT)]
    messages.extend(_build_history_messages(chat_history))
    messages.append(HumanMessage(content=user_message))
    try:
        response = await _main_llm.ainvoke(messages)
        return response.content
    except Exception:
        return (
            "지금 많이 힘드시겠어요. 제가 여기 있을게요. "
            "좀 더 자세히 이야기해 주실 수 있을까요?"
        )


_EMPATHY_SYSTEM_PROMPT = (
    "앞의 응답에 따뜻한 공감 문장을 자연스럽게 덧붙이세요.\n"
    "응답 전체를 다시 쓰되, 원래 내용을 유지하면서 마무리를 따뜻하게 해주세요.\n"
    "너무 길어지지 않게 간결하게 작성하세요."
)


def empathy_node(state: MindflowState) -> dict:
    messages = [
        SystemMessage(content=_EMPATHY_SYSTEM_PROMPT),
        HumanMessage(
            content=f"원래 응답: {state['agent_response']}\n\n위 응답을 따뜻하게 마무리해주세요."
        ),
    ]
    try:
        response = _main_llm.invoke(messages)
        final_response = response.content
    except Exception:
        final_response = state.get("agent_response", "")
    return {"final_response": final_response}


async def aempathy_stream(agent_response: str) -> AsyncIterator[str]:
    messages = [
        SystemMessage(content=_EMPATHY_SYSTEM_PROMPT),
        HumanMessage(
            content=f"원래 응답: {agent_response}\n\n위 응답을 따뜻하게 마무리해주세요."
        ),
    ]
    async for chunk in _main_llm.astream(messages):
        if chunk.content:
            yield chunk.content
