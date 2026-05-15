// filepath: frontend/components/MessageBubble.tsx
import { Message } from "@/types/chat";
import { IntentBadge } from "./IntentBadge";

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      <div className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[75%]`}>
        {!isUser && message.progress && !message.content && (
          <div className="px-3 py-1.5 mb-1 rounded-full text-xs italic text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800">
            {message.progress}
          </div>
        )}
        {(message.content || isUser || !message.progress) && (
          <div
            className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
              isUser
                ? "bg-purple-600 text-white rounded-br-sm"
                : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-bl-sm"
            }`}
          >
            {message.content}
            {message.isStreaming && (
              <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-current opacity-60 animate-pulse" />
            )}
          </div>
        )}
        {!isUser && <IntentBadge intent={message.intent} />}
      </div>
    </div>
  );
}
