import { describe, expect, test } from "vitest";
import { generationReducer, initialGenerationState } from "./reducer";
import type { GenerationBrief, HookCard } from "./types";

const brief: GenerationBrief = {
  topic: "如何早起",
  platform: "xiaohongshu",
  contentType: "video",
  language: "zh",
};

function card(id = "c1"): HookCard {
  return {
    id,
    styleId: "contrarian",
    styleName: "反常识",
    text: "都说早起靠意志力",
    score: 80,
    reason: "有反差",
    language: "zh",
    platform: "xiaohongshu",
    contentType: "video",
    topic: "如何早起",
    createdAt: 1,
  };
}

describe("generationReducer", () => {
  test("begin 创建 10 个 pending 槽", () => {
    const state = generationReducer(initialGenerationState, {
      type: "begin",
      brief,
    });
    expect(state.phase).toBe("generating");
    expect(state.brief).toEqual(brief);
    expect(state.slots).toHaveLength(10);
    expect(state.slots.every((slot) => slot.status === "pending")).toBe(true);
  });

  test("card 只改对应槽", () => {
    const started = generationReducer(initialGenerationState, {
      type: "begin",
      brief,
    });
    const state = generationReducer(started, {
      type: "card",
      index: 2,
      card: card(),
    });
    expect(state.slots[2]).toEqual({
      status: "card",
      card: card(),
      regenerating: false,
    });
    expect(state.slots[0].status).toBe("pending");
  });

  test("fatal 把剩余 pending 标为 CANCELLED", () => {
    const started = generationReducer(initialGenerationState, {
      type: "begin",
      brief,
    });
    const withCard = generationReducer(started, {
      type: "card",
      index: 0,
      card: card(),
    });
    const state = generationReducer(withCard, {
      type: "fatal",
      code: "INVALID_API_KEY",
      message: "bad key",
    });
    expect(state.phase).toBe("aborted");
    expect(state.slots[0].status).toBe("card");
    expect(state.slots[1]).toEqual({
      status: "error",
      code: "CANCELLED",
      message: "已取消",
      regenerating: false,
    });
  });

  test("regenerate-error 保留旧卡", () => {
    const withCard = generationReducer(
      generationReducer(initialGenerationState, { type: "begin", brief }),
      { type: "card", index: 1, card: card() },
    );
    const loading = generationReducer(withCard, {
      type: "regenerate-start",
      index: 1,
    });
    expect(loading.slots[1]).toMatchObject({ status: "card", regenerating: true });

    const state = generationReducer(loading, {
      type: "regenerate-error",
      index: 1,
      code: "MODEL_ERROR",
      message: "boom",
    });
    expect(state.slots[1]).toMatchObject({
      status: "card",
      regenerating: false,
      card: card(),
    });
  });

  test("regenerate-success 替换卡片", () => {
    const withCard = generationReducer(
      generationReducer(initialGenerationState, { type: "begin", brief }),
      { type: "card", index: 1, card: card("old") },
    );
    const state = generationReducer(withCard, {
      type: "regenerate-success",
      index: 1,
      card: card("new"),
    });
    expect(state.slots[1]).toMatchObject({
      status: "card",
      regenerating: false,
      card: card("new"),
    });
  });

  test("done 进入完成态，aborted 保持中止态", () => {
    const started = generationReducer(initialGenerationState, {
      type: "begin",
      brief,
    });
    expect(generationReducer(started, { type: "done" }).phase).toBe("done");
    expect(
      generationReducer(started, { type: "done", aborted: true }).phase,
    ).toBe("aborted");
  });

  test("reset 回到 idle", () => {
    const started = generationReducer(initialGenerationState, {
      type: "begin",
      brief,
    });
    expect(generationReducer(started, { type: "reset" })).toEqual(
      initialGenerationState,
    );
  });
});
