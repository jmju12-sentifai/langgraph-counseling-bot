// filepath: frontend/app/chat/page.tsx
"use client";

import { ChatWindow } from "@/components/ChatWindow";
import { InputBar } from "@/components/InputBar";
import { Sidebar } from "@/components/Sidebar";
import { useChat } from "@/hooks/useChat";

export default function ChatPage() {
  const { messages, isLoading, sendMessage, startNewSession, sessions, sessionId, loadSession } =
    useChat();

  return (
    <div className="flex h-screen bg-white dark:bg-gray-900 overflow-hidden">
      <Sidebar
        sessions={sessions}
        activeSessionId={sessionId}
        onSelectSession={loadSession}
        onNewSession={startNewSession}
      />

      <div className="flex flex-col flex-1 min-w-0">
        <header className="flex-shrink-0 border-b border-gray-200 dark:border-gray-700 px-4 py-3 bg-white dark:bg-gray-800 flex items-center shadow-sm">
          <h1 className="text-base font-semibold text-gray-700 dark:text-gray-200">
            AI 심리 상담
          </h1>
        </header>

        <ChatWindow messages={messages} isLoading={isLoading} />
        <InputBar onSend={sendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
}
