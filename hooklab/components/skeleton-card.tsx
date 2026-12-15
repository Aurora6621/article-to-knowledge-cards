export function SkeletonCard({ index }: { index: number }) {
  return (
    <div
      aria-label={`第 ${index + 1} 条生成中`}
      aria-busy="true"
      className="flex flex-col rounded-2xl border border-line bg-white/40 p-5"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-muted">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="h-4 w-12 animate-pulse rounded-full bg-line/70" />
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="h-4 w-11/12 animate-pulse rounded bg-line/70" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-line/60" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-line/50" />
      </div>
      <div className="mt-8 flex items-center justify-between">
        <span className="h-1 w-20 animate-pulse rounded-full bg-line/70" />
        <span className="h-5 w-24 animate-pulse rounded-full bg-line/50" />
      </div>
    </div>
  );
}
