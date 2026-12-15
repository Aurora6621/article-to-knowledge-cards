"use client";

import { toggleFavorite } from "@/lib/storage";
import type { HookCard } from "@/lib/types";
import { useGeneration } from "@/lib/use-generation";
import { ErrorBanner } from "./error-banner";
import { HookGrid } from "./hook-grid";
import { useStored } from "./storage-provider";
import { useToast } from "./toast-provider";
import { TopicForm } from "./topic-form";

export function GenerationScreen() {
  const { state: stored, update } = useStored();
  const toast = useToast();
  const { state, banner, generate, regenerate, dismissBanner } = useGeneration({
    updateStored: update,
    onToast: toast,
  });

  function handleFavorite(card: HookCard) {
    const exists = stored.favorites.some((item) => item.id === card.id);
    update((previous) => toggleFavorite(previous, card));
    toast(exists ? "已取消收藏" : "已收藏");
  }

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
          AI HookLab
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          今天想讲什么？
        </h1>
        <p className="mt-2 text-sm text-muted">
          选好平台和类型，一次拿到 10 个不同风格、能直接用的开头。
        </p>
      </header>

      {banner ? (
        <ErrorBanner code={banner.code} onDismiss={dismissBanner} />
      ) : null}

      <section className="rounded-3xl border border-line bg-white/40 p-5 sm:p-7">
        <TopicForm onSubmit={generate} disabled={state.phase === "generating"} />
      </section>

      <HookGrid
        state={state}
        favorites={stored.favorites}
        onToggleFavorite={handleFavorite}
        onRegenerate={regenerate}
      />
    </div>
  );
}
