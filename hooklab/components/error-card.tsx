"use client";

export interface ErrorCardProps {
  index: number;
  message: string;
  regenerating: boolean;
  onRetry: () => void;
}

export function ErrorCard({
  index,
  message,
  regenerating,
  onRetry,
}: ErrorCardProps) {
  return (
    <div className="flex flex-col rounded-2xl border border-dashed border-line bg-white/30 p-5">
      <span className="font-mono text-xs text-muted">
        {String(index + 1).padStart(2, "0")}
      </span>
      <p className="mt-4 text-base font-medium">这条没生成出来</p>
      <p className="mt-1 text-xs text-muted">{message}</p>
      <button
        type="button"
        aria-label="重试"
        onClick={onRetry}
        disabled={regenerating}
        className="mt-6 self-start rounded-full border border-line px-4 py-1.5 text-xs text-ink transition hover:border-ink disabled:cursor-wait disabled:opacity-50"
      >
        {regenerating ? "重试中…" : "重试"}
      </button>
    </div>
  );
}
