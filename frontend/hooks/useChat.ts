// filepath: frontend/hooks/useChat.ts
"use client";

import { useState, useCallback, useEffect } from "react";
import { Message, SessionRecord } from "@/types/chat";
import { createSession, sendChatMessage, getChatHistory, getSessions } from "@/lib/api";

export function useChat() {
  const [sessionId, setSessionId] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  const fetchSessions = useCallback(async () => {
    try {
      const data = await getSessions();
      setSessions(data.sessions);
    } catch (error) {
      console.error("Failed to fetch sessions:", error);
    }
  }, []);

  const initSession = useCallback(async () => {
    try {
      const session = await createSession();
      setSessionId(session.session_id);
      setMessages([]);
      await fetchSessions();
    } catch (error) {
      console.error("Failed to create session:", error);
    }
  }, [fetchSessions]);

  useEffect(() => {
    const init = async () => {
      try {
        const data = await getSessions();
        setSessions(data.sessions);
        if (data.sessions.length > 0) {
          await loadSession(data.sessions[0].id);
        } else {
          await initSession();
        }
      } catch {
        await initSession();
      }
    };
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSession = useCallback(async (id: string) => {
    try {
      setSessionId(id);
      const history = await getChatHistory(id);
      const msgs: Message[] = history.messages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
        intent: m.intent as "joke" | "counsel" | undefined,
        createdAt: m.created_at,
      }));
      setMessages(msgs);
    } catch (error) {
      console.error("Failed to load session:", error);
    }
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || !sessionId || isLoading) return;

      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: text,
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      try {
        const response = await sendChatMessage({
          session_id: sessionId,
          message: text,
        });

        const assistantMessage: Message = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: response.response,
          intent: response.intent as "joke" | "counsel",
        };

        setMessages((prev) => [...prev, assistantMessage]);
        await fetchSessions();
      } catch (error) {
        console.error("Failed to send message:", error);
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content: "죄송합니다. 오류가 발생했습니다. 다시 시도해 주세요.",
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId, isLoading, fetchSessions]
  );

  const startNewSession = useCallback(async () => {
    await initSession();
  }, [initSession]);

  return {
    sessionId,
    messages,
    isLoading,
    sessions,
    sendMessage,
    startNewSession,
    loadSession,
  };
}
