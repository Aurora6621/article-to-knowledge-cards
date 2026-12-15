"use client";

import type { HookCard as HookCardData } from "@/lib/types";
import { CopyButton } from "./copy-button";
import { ScoreMeter } from "./score-meter";

export interface HookCardProps {
  index: number;
  card: HookCardData;
  isFavorite: boolean;
  regenerating: boolean;
  onToggleFavorite: () => void;
  onRegenerate: () => void;
}

export function HookCard({
  index,
  card,
  isFavorite,
  regenerating,
  onToggleFavorite,
  onRegenerate,
}: HookCardProps) {
  return (
    <article className="group flex flex-col rounded-2xl border border-line bg-white/55 p-5 transition hover:border-ink/30">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-muted">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-muted">
          {card.styleName}
        </span>
      </div>

      <p className="mt-4 text-xl font-medium leading-snug tracking-tight">
        {card.text}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-muted">{card.reason}</p>

      <div className="mt-auto flex items-center justify-between pt-6">
        <ScoreMeter score={card.score} />
        <div className="flex items-center gap-0.5">
          <CopyButton text={card.text} />
          <button
            type="button"
            aria-pressed={isFavorite}
            aria-label="收藏"
            onClick={onToggleFavorite}
            className={
              isFavorite
                ? "rounded-full px-2.5 py-1 text-xs text-accent"
                : "rounded-full px-2.5 py-1 text-xs text-muted transition hover:bg-ink/5 hover:text-ink"
            }
          >
            {isFavorite ? "已收藏" : "收藏"}
          </button>
          <button
            type="button"
            aria-label="换个写法"
            onClick={onRegenerate}
            disabled={regenerating}
            className="rounded-full px-2.5 py-1 text-xs text-muted transition hover:bg-ink/5 hover:text-ink disabled:cursor-wait disabled:opacity-50"
          >
            {regenerating ? "重写中…" : "换个写法"}
          </button>
        </div>
      </div>
    </article>
  );
}
