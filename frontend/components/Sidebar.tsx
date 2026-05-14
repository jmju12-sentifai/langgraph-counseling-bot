// filepath: frontend/components/Sidebar.tsx
"use client";

import { SessionRecord } from "@/types/chat";

interface SidebarProps {
  sessions: SessionRecord[];
  activeSessionId: string;
  onSelectSession: (sessionId: string) => void;
  onNewSession: () => void;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const timeStr = date.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (diffDays === 0) return `오늘 ${timeStr}`;
  if (diffDays === 1) return `어제 ${timeStr}`;
  if (diffDays < 7) return `${diffDays}일 전`;
  return date.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

function truncate(text: string, max = 28): string {
  return text.length > max ? text.slice(0, max) + "…" : text;
}

export function Sidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
}: SidebarProps) {
  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-screen border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
      {/* 상단 로고 + 새 대화 버튼 */}
      <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">🧠</span>
          <span className="font-bold text-purple-600 dark:text-purple-400">mindflow</span>
        </div>
        <button
          onClick={onNewSession}
          className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-xl px-3 py-2 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          새 대화 시작
        </button>
      </div>

      {/* 세션 목록 */}
      <div className="flex-1 overflow-y-auto py-2">
        {sessions.length === 0 ? (
          <p className="text-xs text-gray-400 dark:text-gray-500 text-center mt-8 px-4">
            대화 기록이 없습니다
          </p>
        ) : (
          sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            return (
              <button
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`w-full text-left px-4 py-3 transition-colors ${
                  isActive
                    ? "bg-purple-100 dark:bg-purple-900/30 border-r-2 border-purple-600"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <p
                  className={`text-sm font-medium truncate ${
                    isActive
                      ? "text-purple-700 dark:text-purple-300"
                      : "text-gray-700 dark:text-gray-200"
                  }`}
                >
                  {truncate(session.preview ?? "새 대화")}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  {formatDate(session.created_at)}
                </p>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
