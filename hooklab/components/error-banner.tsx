"use client";

export function ErrorBanner({
  code,
  onDismiss,
}: {
  code: string;
  onDismiss: () => void;
}) {
  const missing = code === "MISSING_API_KEY";

  return (
    <div
      role="alert"
      className="rounded-2xl border border-accent/30 bg-accent/[0.04] p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium">
            {missing
              ? "还没有配置 ANTHROPIC_API_KEY"
              : "API key 无效或没有权限，请检查 ANTHROPIC_API_KEY。"}
          </p>
          {missing ? (
            <ol className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted">
              <li>
                1. 在 hooklab/ 下把 .env.example 复制为 .env.local，填入
                ANTHROPIC_API_KEY。
              </li>
              <li>2. 重启开发服务器。</li>
              <li>
                3. 部署到 Vercel 时，在 Settings → Environment Variables
                添加后重新部署。
              </li>
            </ol>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-muted transition hover:border-ink hover:text-ink"
        >
          知道了
        </button>
      </div>
    </div>
  );
}
