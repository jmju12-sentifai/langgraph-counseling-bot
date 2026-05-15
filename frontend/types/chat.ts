// filepath: frontend/types/chat.ts
export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  intent?: "joke" | "counsel";
  createdAt?: string;
  progress?: string;
  isStreaming?: boolean;
}

export interface Session {
  session_id: string;
}

export interface ChatRequest {
  session_id: string;
  message: string;
}

export interface ChatResponse {
  session_id: string;
  response: string;
  intent: string;
}

export interface HistoryMessage {
  id: string;
  session_id: string;
  role: string;
  content: string;
  intent?: string;
  created_at: string;
}

export interface HistoryResponse {
  messages: HistoryMessage[];
}

export interface SessionRecord {
  id: string;
  created_at: string;
  preview?: string;
}

export interface SessionsResponse {
  sessions: SessionRecord[];
}
