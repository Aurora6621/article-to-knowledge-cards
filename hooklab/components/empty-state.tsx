export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/25 px-6 py-14 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1.5 text-xs text-muted">{hint}</p>
    </div>
  );
}
