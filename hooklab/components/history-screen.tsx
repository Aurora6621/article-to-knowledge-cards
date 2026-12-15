"use client";

import { useMemo, useState } from "react";
import { CONTENT_TYPES } from "@/lib/content-types";
import { PLATFORMS } from "@/lib/platforms";
import {
  clearHistory,
  deleteGeneration,
  toggleFavorite,
} from "@/lib/storage";
import type { Generation, HookCard } from "@/lib/types";
import { CopyButton } from "./copy-button";
import { EmptyState } from "./empty-state";
import { useStored } from "./storage-provider";
import { useToast } from "./toast-provider";

const dayFormat = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function averageScore(generation: Generation): string {
  if (generation.cards.length === 0) return "—";
  const total = generation.cards.reduce((sum, card) => sum + card.score, 0);
  return String(Math.round(total / generation.cards.length));
}

export function HistoryScreen() {
  const { state, update } = useStored();
  const toast = useToast();
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => {
    const sorted = [...state.generations].sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    const map = new Map<string, Generation[]>();

    for (const generation of sorted) {
      const key = dayFormat.format(new Date(generation.createdAt));
      const list = map.get(key) ?? [];
      list.push(generation);
      map.set(key, list);
    }

    return [...map.entries()];
  }, [state.generations]);

  function favorite(card: HookCard) {
    update((previous) => toggleFavorite(previous, card));
    toast("已收藏");
  }

  function remove(id: string) {
    update((previous) => deleteGeneration(previous, id));
    toast("已删除这条记录");
  }

  function clearAll() {
    update(clearHistory);
    toast("历史已清空");
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
            History
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">历史</h1>
          <p className="mt-2 text-sm text-muted">每次生成都留在这里。</p>
        </div>
        {state.generations.length > 0 ? (
          <button
            type="button"
            aria-label="清空历史"
            onClick={clearAll}
            className="shrink-0 rounded-full border border-line px-4 py-1.5 text-xs text-muted transition hover:border-accent hover:text-accent"
          >
            清空历史
          </button>
        ) : null}
      </header>

      {state.generations.length === 0 ? (
        <EmptyState
          title="还没有历史"
          hint="去生成台输入一个主题，第一次生成会出现在这里。"
        />
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map(([day, generations]) => (
            <section key={day} className="flex flex-col gap-3">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                {day}
              </h2>

              {generations.map((generation) => {
                const platform =
                  PLATFORMS.find((item) => item.id === generation.platform)
                    ?.name ?? generation.platform;
                const contentType =
                  CONTENT_TYPES.find(
                    (item) => item.id === generation.contentType,
                  )?.name ?? generation.contentType;
                const expanded = Boolean(open[generation.id]);

                return (
                  <article
                    key={generation.id}
                    data-testid="history-item"
                    className="rounded-2xl border border-line bg-white/45 p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-medium leading-snug">
                          {generation.topic}
                        </h3>
                        <p className="mt-1 text-xs text-muted">
                          {platform} · {contentType} · 平均{" "}
                          {averageScore(generation)}
                        </p>
                        {!generation.completedAt ? (
                          <span className="mt-2 inline-block rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-muted">
                            未完成
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() =>
                            setOpen((previous) => ({
                              ...previous,
                              [generation.id]: !expanded,
                            }))
                          }
                          className="rounded-full px-2.5 py-1 text-xs text-muted transition hover:bg-ink/5 hover:text-ink"
                        >
                          {expanded ? "收起" : "展开"}
                        </button>
                        <button
                          type="button"
                          aria-label="删除这条记录"
                          onClick={() => remove(generation.id)}
                          className="rounded-full px-2.5 py-1 text-xs text-muted transition hover:bg-ink/5 hover:text-accent"
                        >
                          删除
                        </button>
                      </div>
                    </div>

                    {expanded ? (
                      <ul className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
                        {generation.cards.length === 0 ? (
                          <li className="text-xs text-muted">
                            这一批没有成功的卡片。
                          </li>
                        ) : null}
                        {generation.cards.map((card) => (
                          <li
                            key={card.id}
                            className="flex items-start justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm leading-relaxed">
                                {card.text}
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-muted">
                                {card.styleName} · {card.score}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <CopyButton text={card.text} />
                              <button
                                type="button"
                                aria-label="收藏"
                                onClick={() => favorite(card)}
                                className="rounded-full px-2.5 py-1 text-xs text-muted transition hover:bg-ink/5 hover:text-ink"
                              >
                                收藏
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
