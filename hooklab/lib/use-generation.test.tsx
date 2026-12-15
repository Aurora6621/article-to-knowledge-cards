import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { STYLES } from "./styles";
import { createEmptyState } from "./storage";
import type { GenerationBrief, HookCard, StoredState, StreamEvent } from "./types";
import { useGeneration } from "./use-generation";

const brief: GenerationBrief = {
  topic: "如何早起",
  platform: "xiaohongshu",
  contentType: "video",
  language: "zh",
};

const encoder = new TextEncoder();

function makeCard(index: number, text = `hook ${index}`): HookCard {
  return {
    id: `card-${index}-${text}`,
    styleId: STYLES[index].id,
    styleName: STYLES[index].name,
    text,
    score: 80,
    reason: "reason",
    language: "zh",
    platform: "xiaohongshu",
    contentType: "video",
    topic: "如何早起",
    createdAt: 1,
  };
}

function encodeEvents(events: StreamEvent[]): Uint8Array[] {
  return events.map((event) =>
    encoder.encode(`${JSON.stringify(event)}\n`),
  );
}

function successEvents(): StreamEvent[] {
  return [
    { type: "start", generationId: "g1", total: 10 },
    ...STYLES.map((_, index) => ({
      type: "card" as const,
      index,
      card: makeCard(index),
    })),
    { type: "done", ok: 10, failed: 0 },
  ];
}

function streamOf(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

function okResponse(events: StreamEvent[]): Response {
  return { ok: true, body: streamOf(encodeEvents(events)) } as unknown as Response;
}

function setup(onToast = vi.fn()) {
  const stored: { value: StoredState } = { value: createEmptyState() };
  const updateStored = vi.fn((recipe: (state: StoredState) => StoredState) => {
    stored.value = recipe(stored.value);
  });
  const hook = renderHook(() =>
    useGeneration({ updateStored, onToast }),
  );
  return { ...hook, stored, updateStored, onToast };
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useGeneration", () => {
  test("成功流填满 10 个槽并写入存储", async () => {
    fetchMock.mockResolvedValueOnce(okResponse(successEvents()));
    const { result, stored, updateStored } = setup();

    await act(async () => {
      await result.current.generate(brief);
    });

    expect(result.current.state.phase).toBe("done");
    expect(
      result.current.state.slots.filter((slot) => slot.status === "card"),
    ).toHaveLength(10);
    expect(updateStored).toHaveBeenCalled();
    expect(stored.value.generations).toHaveLength(1);
    expect(stored.value.generations[0].cards).toHaveLength(10);
    expect(stored.value.generations[0].completedAt).toBeTypeOf("number");
  });

  test("缺 key 时设置页级横幅并回到 idle", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: { code: "MISSING_API_KEY", message: "no key" },
      }),
    });
    const { result } = setup();

    await act(async () => {
      await result.current.generate(brief);
    });

    expect(result.current.banner).toEqual({
      code: "MISSING_API_KEY",
      message: "no key",
    });
    expect(result.current.state.phase).toBe("idle");
  });

  test("流中断时保留已到卡片并提示", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of encodeEvents([
          { type: "start", generationId: "g1", total: 10 },
          { type: "card", index: 0, card: makeCard(0) },
        ])) {
          controller.enqueue(chunk);
        }
        setTimeout(() => controller.error(new Error("network")), 0);
      },
    });
    fetchMock.mockResolvedValueOnce({ ok: true, body } as unknown as Response);
    const { result, onToast, stored } = setup();

    await act(async () => {
      await result.current.generate(brief);
    });

    expect(result.current.state.phase).toBe("aborted");
    expect(result.current.state.slots[0].status).toBe("card");
    expect(onToast).toHaveBeenCalledWith(
      expect.stringContaining("连接中断"),
    );
    expect(stored.value.generations[0].cards).toHaveLength(1);
  });

  test("再次生成会 abort 上一次请求", async () => {
    const signals: AbortSignal[] = [];
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      const signal = init.signal as AbortSignal;
      signals.push(signal);
      if (signals.length === 1) {
        return new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      }
      return Promise.resolve(okResponse(successEvents()));
    });
    const { result } = setup();

    let first: Promise<void> = Promise.resolve();
    await act(async () => {
      first = result.current.generate(brief);
      await result.current.generate({ ...brief, topic: "新的主题" });
    });
    await act(async () => {
      await first;
    });

    expect(signals).toHaveLength(2);
    expect(signals[0].aborted).toBe(true);
    expect(result.current.state.brief?.topic).toBe("新的主题");
  });

  test("regenerate 只替换目标槽并写回存储", async () => {
    fetchMock.mockResolvedValueOnce(okResponse(successEvents()));
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ card: makeCard(0, "新写的 hook") }),
    } as unknown as Response);
    const { result, stored } = setup();

    await act(async () => {
      await result.current.generate(brief);
    });
    await act(async () => {
      await result.current.regenerate(0);
    });

    expect(result.current.state.slots[0]).toMatchObject({
      status: "card",
      card: { text: "新写的 hook" },
    });
    expect(result.current.state.slots[1]).toMatchObject({
      status: "card",
      card: { text: "hook 1" },
    });
    expect(stored.value.generations[0].cards[0].text).toBe("新写的 hook");

    const regenCall = fetchMock.mock.calls[1];
    const body = JSON.parse(regenCall[1].body as string) as {
      avoid: string[];
      styleId: string;
    };
    expect(body.styleId).toBe(STYLES[0].id);
    expect(body.avoid).toContain("hook 0");
  });
});
