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

export interface StreamEventHandlers {
  onIntent?: (intent: string) => void;
  onProgress?: (text: string) => void;
  onToken?: (text: string) => void;
  onDone?: (payload: { intent: string; response: string }) => void;
  onError?: (detail: string) => void;
}

export async function sendChatMessageStream(
  request: ChatRequest,
  handlers: StreamEventHandlers,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(`${API_URL}/api/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok || !response.body) {
    throw new Error(`Failed to start stream: ${response.statusText}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      if (!raw.trim()) continue;

      let event = "message";
      let data = "";
      for (const line of raw.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data) continue;

      let parsed: any;
      try {
        parsed = JSON.parse(data);
      } catch {
        continue;
      }

      switch (event) {
        case "intent":
          handlers.onIntent?.(parsed.intent);
          break;
        case "progress":
          handlers.onProgress?.(parsed.text);
          break;
        case "token":
          handlers.onToken?.(parsed.text);
          break;
        case "done":
          handlers.onDone?.(parsed);
          break;
        case "error":
          handlers.onError?.(parsed.detail);
          break;
      }
    }
  }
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
