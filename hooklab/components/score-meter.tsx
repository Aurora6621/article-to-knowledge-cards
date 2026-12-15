"use client";

export function ScoreMeter({ score }: { score: number }) {
  const value = Math.max(0, Math.min(100, score));

  return (
    <div
      role="meter"
      aria-label="点击欲预估"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="flex items-center gap-2"
    >
      <div className="h-1 w-16 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div
          className="h-full rounded-full bg-accent transition-[width]"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="font-mono text-xs text-ink">{value}</span>
    </div>
  );
}
