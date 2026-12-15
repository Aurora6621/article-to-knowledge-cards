"use client";

import { useState } from "react";
import type { GenerationState, Slot } from "@/lib/reducer";
import type { HookCard } from "@/lib/types";
import { ErrorCard } from "./error-card";
import { HookCard as HookCardView } from "./hook-card";
import { SkeletonCard } from "./skeleton-card";

export interface HookGridProps {
  state: GenerationState;
  favorites: HookCard[];
  onToggleFavorite: (card: HookCard) => void;
  onRegenerate: (index: number) => void;
}

function scoreOf(slot: Slot): number {
  return slot.status === "card" ? slot.card.score : -1;
}

export function HookGrid({
  state,
  favorites,
  onToggleFavorite,
  onRegenerate,
}: HookGridProps) {
  const [sortByScore, setSortByScore] = useState(false);

  if (state.phase === "idle") return null;

  const indices = state.slots.map((_, index) => index);
  const ordered =
    sortByScore && state.phase === "done"
      ? [...indices].sort(
          (a, b) => scoreOf(state.slots[b]) - scoreOf(state.slots[a]) || a - b,
        )
      : indices;

  const generated = state.slots.filter((slot) => slot.status === "card").length;
  const favoriteIds = new Set(favorites.map((card) => card.id));

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          已生成 {generated}/10
        </p>
        {state.phase === "done" ? (
          <button
            type="button"
            aria-pressed={sortByScore}
            onClick={() => setSortByScore((value) => !value)}
            className={
              sortByScore
                ? "rounded-full border border-ink px-3 py-1 text-xs text-ink"
                : "rounded-full border border-line px-3 py-1 text-xs text-muted transition hover:border-ink hover:text-ink"
            }
          >
            按评分排序
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {ordered.map((slotIndex, displayIndex) => {
          const slot = state.slots[slotIndex];

          if (slot.status === "pending") {
            return <SkeletonCard key={slotIndex} index={displayIndex} />;
          }

          if (slot.status === "error") {
            return (
              <ErrorCard
                key={slotIndex}
                index={displayIndex}
                message={slot.message}
                regenerating={slot.regenerating}
                onRetry={() => onRegenerate(slotIndex)}
              />
            );
          }

          return (
            <HookCardView
              key={slotIndex}
              index={displayIndex}
              card={slot.card}
              isFavorite={favoriteIds.has(slot.card.id)}
              regenerating={slot.regenerating}
              onToggleFavorite={() => onToggleFavorite(slot.card)}
              onRegenerate={() => onRegenerate(slotIndex)}
            />
          );
        })}
      </div>
    </section>
  );
}
