"use client";

import { useState } from "react";
import { PLATFORMS } from "@/lib/platforms";
import { removeFavorite } from "@/lib/storage";
import type { Platform } from "@/lib/types";
import { CopyButton } from "./copy-button";
import { EmptyState } from "./empty-state";
import { useStored } from "./storage-provider";
import { useToast } from "./toast-provider";

export function FavoritesScreen() {
  const { state, update } = useStored();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState<Platform | "all">("all");

  const filtered = state.favorites.filter((card) => {
    const needle = query.trim().toLowerCase();
    const matchesQuery =
      !needle ||
      card.text.toLowerCase().includes(needle) ||
      card.topic.toLowerCase().includes(needle);
    const matchesPlatform = platform === "all" || card.platform === platform;
    return matchesQuery && matchesPlatform;
  });

  function remove(id: string) {
    update((previous) => removeFavorite(previous, id));
    toast("已删除收藏");
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
          Favorites
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">收藏</h1>
        <p className="mt-2 text-sm text-muted">你攒下来的开头素材库。</p>
      </header>

      {state.favorites.length === 0 ? (
        <EmptyState
          title="还没有收藏"
          hint="在生成台点“收藏”，这里会攒成你的素材库。"
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              aria-label="搜索收藏"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜文案或主题"
              className="min-h-11 flex-1 rounded-full border border-line bg-white/60 px-4 text-sm outline-none placeholder:text-muted/70 focus:border-ink"
            />
            <select
              aria-label="按平台筛选"
              value={platform}
              onChange={(event) =>
                setPlatform(event.target.value as Platform | "all")
              }
              className="min-h-11 rounded-full border border-line bg-white/60 px-4 text-sm text-ink outline-none focus:border-ink"
            >
              <option value="all">全部平台</option>
              {PLATFORMS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="没有匹配的收藏" hint="换个关键词或平台试试。" />
          ) : (
            <ul className="flex flex-col gap-3">
              {filtered.map((card) => {
                const platformName =
                  PLATFORMS.find((item) => item.id === card.platform)?.name ??
                  card.platform;
                return (
                  <li key={card.id}>
                    <article className="rounded-2xl border border-line bg-white/50 p-5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                          {platformName}
                        </span>
                        <span className="font-mono text-xs text-muted">
                          {card.score}
                        </span>
                      </div>
                      <p className="mt-3 text-lg font-medium leading-snug">
                        {card.text}
                      </p>
                      <p className="mt-2 text-xs text-muted">
                        {card.topic} · {card.reason}
                      </p>
                      <div className="mt-4 flex items-center justify-end gap-1">
                        <CopyButton text={card.text} />
                        <button
                          type="button"
                          aria-label="删除收藏"
                          onClick={() => remove(card.id)}
                          className="rounded-full px-2.5 py-1 text-xs text-muted transition hover:bg-ink/5 hover:text-accent"
                        >
                          删除
                        </button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
