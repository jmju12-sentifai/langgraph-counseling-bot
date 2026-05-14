// filepath: frontend/lib/api.ts
import { ChatRequest, ChatResponse, HistoryResponse, Session, SessionsResponse } from "@/types/chat";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function createSession(): Promise<Session> {
  const response = await fetch(`${API_URL}/api/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Failed to create session: ${response.statusText}`);
  }
  return response.json();
}

export async function sendChatMessage(request: ChatRequest): Promise<ChatResponse> {
  const response = await fetch(`${API_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    throw new Error(`Failed to send message: ${response.statusText}`);
  }
  return response.json();
}

export async function getChatHistory(sessionId: string): Promise<HistoryResponse> {
  const response = await fetch(`${API_URL}/api/history/${sessionId}`);
  if (!response.ok) {
    throw new Error(`Failed to get history: ${response.statusText}`);
  }
  return response.json();
}

export async function getSessions(): Promise<SessionsResponse> {
  const response = await fetch(`${API_URL}/api/sessions`);
  if (!response.ok) {
    throw new Error(`Failed to get sessions: ${response.statusText}`);
  }
  return response.json();
}
