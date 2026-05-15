// filepath: frontend/hooks/useChat.ts
"use client";

import { useState, useCallback, useEffect } from "react";
import { Message, SessionRecord } from "@/types/chat";
import { createSession, sendChatMessageStream, getChatHistory, getSessions } from "@/lib/api";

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

      const assistantId = `assistant-${Date.now()}`;
      const assistantPlaceholder: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);
      setIsLoading(true);

      const patch = (updater: (m: Message) => Message) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? updater(m) : m))
        );
      };

      try {
        await sendChatMessageStream(
          { session_id: sessionId, message: text },
          {
            onIntent: (intent) =>
              patch((m) => ({ ...m, intent: intent as Message["intent"] })),
            onProgress: (progress) => patch((m) => ({ ...m, progress })),
            onToken: (token) =>
              patch((m) => ({ ...m, content: m.content + token })),
            onDone: ({ intent, response }) =>
              patch((m) => ({
                ...m,
                intent: intent as Message["intent"],
                content: response,
                progress: undefined,
                isStreaming: false,
              })),
            onError: (detail) => {
              console.error("stream error:", detail);
              patch((m) => ({
                ...m,
                content: m.content || "죄송합니다. 오류가 발생했습니다. 다시 시도해 주세요.",
                isStreaming: false,
                progress: undefined,
              }));
            },
          }
        );
        await fetchSessions();
      } catch (error) {
        console.error("Failed to send message:", error);
        patch((m) => ({
          ...m,
          content: "죄송합니다. 오류가 발생했습니다. 다시 시도해 주세요.",
          isStreaming: false,
          progress: undefined,
        }));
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
