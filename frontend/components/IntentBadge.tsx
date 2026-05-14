// filepath: frontend/components/IntentBadge.tsx
interface IntentBadgeProps {
  intent?: "joke" | "counsel";
}

export function IntentBadge({ intent }: IntentBadgeProps) {
  if (!intent) return null;

  const isJoke = intent === "joke";

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full mt-1 font-medium ${
        isJoke
          ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300"
          : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
      }`}
    >
      {isJoke ? "💬 농담" : "🤝 상담"}
    </span>
  );
}
