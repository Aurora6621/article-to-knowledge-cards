import { CONCURRENCY, GLOBAL_DEADLINE_MS } from "./config";
import { CardGenerationError, generateOne } from "./generate";
import { runPool } from "./pool";
import { STYLES } from "./styles";
import type { GenerationBrief, StreamEvent } from "./types";

export interface HookStreamOptions {
  brief: GenerationBrief;
  generationId?: string;
  deadlineMs?: number;
  concurrency?: number;
  deps?: { generate?: typeof generateOne };
}

export function createHookStream(
  options: HookStreamOptions,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const abort = new AbortController();
  let cancelled = false;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const generationId = options.generationId ?? crypto.randomUUID();
      const generate = options.deps?.generate ?? generateOne;
      const concurrency = options.concurrency ?? CONCURRENCY;
      const deadlineMs = options.deadlineMs ?? GLOBAL_DEADLINE_MS;
      const settled = new Map<number, "ok" | "failed">();
      let fatal = false;

      const emit = (event: StreamEvent) => {
        if (cancelled) return;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      emit({ type: "start", generationId, total: STYLES.length });

      const deadline = setTimeout(() => abort.abort(), deadlineMs);

      const jobs = STYLES.map((style, index) => ({ style, index }));

      await runPool(jobs, concurrency, async ({ style, index }) => {
        if (abort.signal.aborted) return;

        try {
          const card = await generate(
            { ...options.brief, styleId: style.id, avoid: [] },
            { signal: abort.signal },
          );
          settled.set(index, "ok");
          if (!abort.signal.aborted) emit({ type: "card", index, card });
        } catch (error) {
          settled.set(index, "failed");
          if (fatal) return;

          const code = abort.signal.aborted
            ? "TIMEOUT"
            : error instanceof CardGenerationError
              ? error.code
              : "MODEL_ERROR";
          const message = error instanceof Error ? error.message : "生成失败";

          if (code === "INVALID_API_KEY") {
            fatal = true;
            emit({ type: "fatal", code, message });
            abort.abort();
            return;
          }

          if (!fatal) emit({ type: "error", index, code, message });
        }
      });

      clearTimeout(deadline);

      for (let index = 0; index < STYLES.length; index += 1) {
        if (settled.has(index)) continue;
        settled.set(index, "failed");
        if (!fatal) {
          emit({ type: "error", index, code: "TIMEOUT", message: "请求超时" });
        }
      }

      const ok = [...settled.values()].filter((value) => value === "ok").length;
      const failed = settled.size - ok;

      emit({
        type: "done",
        ok,
        failed,
        ...(fatal ? { aborted: true } : {}),
      });
      controller.close();
    },

    cancel() {
      cancelled = true;
      abort.abort();
    },
  });
}
