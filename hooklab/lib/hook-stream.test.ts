// @vitest-environment node
import { describe, expect, test } from "vitest";
import { createHookStream } from "./hook-stream";
import { CardGenerationError } from "./generate";
import type { GenerateOneDeps, GenerateOneInput } from "./generate";
import { parseNdjsonStream } from "./stream";
import type { GenerationBrief, HookCard, StreamEvent } from "./types";

const brief: GenerationBrief = {
  topic: "如何早起",
  platform: "xiaohongshu",
  contentType: "video",
  language: "zh",
};

type GenerateFn = (
  input: GenerateOneInput,
  deps?: GenerateOneDeps,
) => Promise<HookCard>;

function cardFor(styleId: HookCard["styleId"], index: number): HookCard {
  return {
    id: `card-${index}`,
    styleId,
    styleName: styleId,
    text: `hook ${index}`,
    score: 80,
    reason: "reason",
    language: "zh",
    platform: "xiaohongshu",
    contentType: "video",
    topic: "如何早起",
    createdAt: 1,
  };
}

async function collect(stream: ReadableStream<Uint8Array>): Promise<StreamEvent[]> {
  const events: StreamEvent[] = [];
  for await (const event of parseNdjsonStream(stream)) events.push(event);
  return events;
}

describe("createHookStream", () => {
  test("10 个风格全部成功", async () => {
    let active = 0;
    let peak = 0;
    let executed = 0;
    const generate: GenerateFn = async (input, deps) => {
      active += 1;
      peak = Math.max(peak, active);
      executed += 1;
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      void deps;
      const index = Number(input.styleId.length);
      return cardFor(input.styleId, index);
    };

    const events = await collect(
      createHookStream({ brief, deps: { generate }, concurrency: 3 }),
    );

    expect(peak).toBeLessThanOrEqual(3);
    expect(executed).toBe(10);
    expect(events.filter((e) => e.type === "card")).toHaveLength(10);
    expect(events.at(-1)).toMatchObject({
      type: "done",
      ok: 10,
      failed: 0,
    });
  });

  test("单卡失败不影响其他卡", async () => {
    const generate: GenerateFn = async (input) => {
      await new Promise((resolve) => setTimeout(resolve, 1));
      if (input.styleId === "contrarian") {
        throw new CardGenerationError("RATE_LIMITED", "slow down");
      }
      return cardFor(input.styleId, 0);
    };

    const events = await collect(createHookStream({ brief, deps: { generate } }));

    expect(events.filter((e) => e.type === "card")).toHaveLength(9);
    const errors = events.filter((e) => e.type === "error");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ type: "error", code: "RATE_LIMITED" });
    expect(events.at(-1)).toMatchObject({ type: "done", ok: 9, failed: 1 });
  });

  test("无效 key 只发一次 fatal 并中止", async () => {
    const generate: GenerateFn = async (input) => {
      if (input.styleId === "contrarian") {
        throw new CardGenerationError("INVALID_API_KEY", "bad key");
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
      return cardFor(input.styleId, 0);
    };

    const events = await collect(createHookStream({ brief, deps: { generate } }));

    expect(events.filter((e) => e.type === "fatal")).toHaveLength(1);
    expect(events.filter((e) => e.type === "card")).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({
      type: "done",
      aborted: true,
    });
  });

  test("全局截止把未完成槽标为 TIMEOUT", async () => {
    const generate: GenerateFn = (input, deps) =>
      new Promise((_resolve, reject) => {
        void input;
        deps?.signal?.addEventListener("abort", () => {
          reject(new CardGenerationError("TIMEOUT", "deadline"));
        });
      });

    const events = await collect(
      createHookStream({
        brief,
        deps: { generate },
        deadlineMs: 10,
        concurrency: 10,
      }),
    );

    const timeouts = events.filter(
      (e) => e.type === "error" && e.code === "TIMEOUT",
    );
    expect(timeouts).toHaveLength(10);
    expect(events.at(-1)).toMatchObject({ type: "done", ok: 0, failed: 10 });
  });
});
