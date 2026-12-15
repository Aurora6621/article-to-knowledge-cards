"use client";

import { useCallback, useReducer, useRef, useState } from "react";
import {
  generationReducer,
  initialGenerationState,
  type GenerationState,
} from "./reducer";
import {
  addFailedStyle,
  deleteGeneration,
  finalizeGeneration,
  replaceCard,
  upsertGeneration,
} from "./storage";
import { STYLES } from "./styles";
import { parseNdjsonStream } from "./stream";
import type { GenerationBrief, HookCard, StoredState } from "./types";

export interface GenerationBanner {
  code: string;
  message: string;
}

interface UseGenerationOptions {
  updateStored: (recipe: (state: StoredState) => StoredState) => void;
  onToast?: (message: string) => void;
}

interface ApiPayload {
  error?: { code?: string; message?: string };
  card?: HookCard;
}

async function readJson(response: Response): Promise<ApiPayload | null> {
  try {
    return (await response.json()) as ApiPayload;
  } catch {
    return null;
  }
}

export function useGeneration({
  updateStored,
  onToast,
}: UseGenerationOptions): {
  state: GenerationState;
  banner: GenerationBanner | null;
  generate: (brief: GenerationBrief) => Promise<void>;
  regenerate: (index: number) => Promise<void>;
  cancel: () => void;
  dismissBanner: () => void;
} {
  const [state, dispatch] = useReducer(
    generationReducer,
    initialGenerationState,
  );
  const [banner, setBanner] = useState<GenerationBanner | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const generationIdRef = useRef<string | null>(null);

  const toast = useCallback(
    (message: string) => {
      onToast?.(message);
    },
    [onToast],
  );

  const finishStored = useCallback(
    (received: number) => {
      const id = generationIdRef.current;
      if (!id) return;
      updateStored((stored) =>
        received === 0
          ? deleteGeneration(stored, id)
          : finalizeGeneration(stored, id, Date.now()),
      );
    },
    [updateStored],
  );

  const generate = useCallback(
    async (brief: GenerationBrief) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      generationIdRef.current = null;
      setBanner(null);
      dispatch({ type: "begin", brief });

      const isCurrent = () => abortRef.current === controller;
      let received = 0;

      try {
        const response = await fetch("/api/hooks", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(brief),
          signal: controller.signal,
        });

        if (!response.ok) {
          const payload = await readJson(response);
          if (!isCurrent()) return;
          const code = payload?.error?.code ?? "MODEL_ERROR";
          const message = payload?.error?.message ?? "生成失败";
          if (code === "MISSING_API_KEY" || code === "INVALID_API_KEY") {
            setBanner({ code, message });
          } else {
            toast(message);
          }
          dispatch({ type: "reset" });
          return;
        }

        if (!response.body) throw new Error("响应为空");

        let sawDone = false;

        for await (const event of parseNdjsonStream(response.body)) {
          if (!isCurrent()) return;

          switch (event.type) {
            case "start": {
              generationIdRef.current = event.generationId;
              dispatch({ type: "start", generationId: event.generationId });
              updateStored((stored) =>
                upsertGeneration(stored, {
                  id: event.generationId,
                  ...brief,
                  createdAt: Date.now(),
                  cards: [],
                  failedStyles: [],
                }),
              );
              break;
            }

            case "card": {
              received += 1;
              dispatch({ type: "card", index: event.index, card: event.card });
              const id = generationIdRef.current;
              if (id) {
                updateStored((stored) =>
                  replaceCard(stored, id, event.card),
                );
              }
              break;
            }

            case "error": {
              dispatch({
                type: "error",
                index: event.index,
                code: event.code,
                message: event.message,
              });
              const id = generationIdRef.current;
              const style = STYLES[event.index];
              if (id && style) {
                updateStored((stored) =>
                  addFailedStyle(stored, id, style.id),
                );
              }
              break;
            }

            case "fatal": {
              setBanner({ code: event.code, message: event.message });
              dispatch({
                type: "fatal",
                code: event.code,
                message: event.message,
              });
              break;
            }

            case "done": {
              sawDone = true;
              dispatch({ type: "done", aborted: event.aborted });
              finishStored(received);
              break;
            }
          }
        }

        if (!isCurrent()) return;

        if (!sawDone) {
          dispatch({ type: "done", aborted: true });
          finishStored(received);
          toast("连接中断，已保留已生成内容");
        }
      } catch (error) {
        if (!isCurrent()) return;
        dispatch({ type: "done", aborted: true });
        finishStored(received);
        const aborted =
          error instanceof Error && error.name === "AbortError";
        if (!aborted) toast("连接中断，已保留已生成内容");
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [finishStored, toast, updateStored],
  );

  const regenerate = useCallback(
    async (index: number) => {
      const brief = state.brief;
      const style = STYLES[index];
      if (!brief || !style) return;

      const avoid = state.slots.flatMap((slot) =>
        slot.status === "card" ? [slot.card.text] : [],
      );

      dispatch({ type: "regenerate-start", index });

      try {
        const response = await fetch("/api/hooks/regenerate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...brief, styleId: style.id, avoid }),
        });

        const payload = await readJson(response);

        if (!response.ok) {
          const code = payload?.error?.code ?? "MODEL_ERROR";
          const message = payload?.error?.message ?? "重写失败";
          dispatch({ type: "regenerate-error", index, code, message });
          toast(message);
          return;
        }

        if (!payload?.card) throw new Error("响应缺少卡片");

        dispatch({
          type: "regenerate-success",
          index,
          card: payload.card,
        });

        const id = state.generationId;
        if (id) {
          updateStored((stored) =>
            replaceCard(stored, id, payload.card as HookCard),
          );
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "重写失败";
        dispatch({
          type: "regenerate-error",
          index,
          code: "MODEL_ERROR",
          message,
        });
        toast(message);
      }
    },
    [state.brief, state.generationId, state.slots, toast, updateStored],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    dispatch({ type: "done", aborted: true });
  }, []);

  const dismissBanner = useCallback(() => setBanner(null), []);

  return { state, banner, generate, regenerate, cancel, dismissBanner };
}
