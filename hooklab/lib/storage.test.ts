// @vitest-environment node
import { describe, expect, test } from "vitest";
import {
  STORAGE_KEY,
  addFailedStyle,
  clearHistory,
  createEmptyState,
  deleteGeneration,
  finalizeGeneration,
  loadState,
  removeFavorite,
  replaceCard,
  saveState,
  toggleFavorite,
  upsertGeneration,
} from "./storage";
import type { Generation, HookCard } from "./types";

function makeCard(overrides: Partial<HookCard> = {}): HookCard {
  return {
    id: "card-1",
    styleId: "contrarian",
    styleName: "反常识",
    text: "都说早起靠意志力",
    score: 82,
    reason: "有反差",
    language: "zh",
    platform: "xiaohongshu",
    contentType: "video",
    topic: "早起",
    createdAt: 1,
    ...overrides,
  };
}

function makeGeneration(
  id: string,
  overrides: Partial<Generation> = {},
): Generation {
  return {
    id,
    topic: "早起",
    platform: "xiaohongshu",
    contentType: "video",
    language: "zh",
    createdAt: 1,
    cards: [],
    failedStyles: [],
    ...overrides,
  };
}

function memoryStorage(initial: string | null = null) {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
    read: () => value,
  };
}

describe("loadState", () => {
  test("损坏的 JSON 返回空状态", () => {
    expect(loadState({ getItem: () => "{not json" })).toEqual(createEmptyState());
  });

  test("版本不符返回空状态", () => {
    expect(
      loadState({ getItem: () => JSON.stringify({ version: 2, generations: [], favorites: [] }) }),
    ).toEqual(createEmptyState());
  });

  test("读取合法状态", () => {
    const state = { version: 1 as const, generations: [makeGeneration("g1")], favorites: [] };
    expect(loadState({ getItem: () => JSON.stringify(state) })).toEqual(state);
  });
});

describe("saveState", () => {
  test("写入成功返回 true", () => {
    const storage = memoryStorage();
    expect(saveState(storage, createEmptyState())).toBe(true);
    expect(storage.read()).toContain('"version":1');
  });

  test("配额不足时返回 false 而不抛错", () => {
    const storage = {
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(saveState(storage, createEmptyState())).toBe(false);
  });
});

describe("generations", () => {
  test("upsert 插入到最前并裁掉最旧", () => {
    let state = createEmptyState();
    for (let i = 0; i <= 100; i += 1) {
      state = upsertGeneration(
        state,
        makeGeneration(`g-${i}`, { createdAt: i }),
      );
    }
    expect(state.generations).toHaveLength(100);
    expect(state.generations[0].id).toBe("g-100");
    expect(state.generations.at(-1)?.id).toBe("g-1");
  });

  test("replaceCard 按 styleId 替换并移除失败标记", () => {
    const state = {
      ...createEmptyState(),
      generations: [
        makeGeneration("g1", {
          cards: [makeCard()],
          failedStyles: ["contrarian"],
        }),
      ],
    };
    const next = replaceCard(state, "g1", makeCard({ id: "card-2", text: "新文案" }));
    expect(next.generations[0].cards[0].text).toBe("新文案");
    expect(next.generations[0].failedStyles).toEqual([]);
    expect(state.generations[0].cards[0].text).toBe("都说早起靠意志力");
  });

  test("addFailedStyle 去重", () => {
    const state = {
      ...createEmptyState(),
      generations: [makeGeneration("g1")],
    };
    const once = addFailedStyle(state, "g1", "story");
    const twice = addFailedStyle(once, "g1", "story");
    expect(twice.generations[0].failedStyles).toEqual(["story"]);
  });

  test("finalizeGeneration 写入 completedAt", () => {
    const state = {
      ...createEmptyState(),
      generations: [makeGeneration("g1")],
    };
    const next = finalizeGeneration(state, "g1", 1234);
    expect(next.generations[0].completedAt).toBe(1234);
  });

  test("delete 与 clearHistory", () => {
    const state = {
      ...createEmptyState(),
      generations: [makeGeneration("g1"), makeGeneration("g2")],
    };
    expect(deleteGeneration(state, "g1").generations.map((g) => g.id)).toEqual(["g2"]);
    expect(clearHistory(state).generations).toEqual([]);
  });
});

describe("favorites", () => {
  test("再次切换会取消收藏", () => {
    const card = makeCard();
    const added = toggleFavorite(createEmptyState(), card);
    expect(added.favorites).toHaveLength(1);
    expect(toggleFavorite(added, card).favorites).toHaveLength(0);
  });

  test("removeFavorite 按 id 删除", () => {
    const card = makeCard();
    const added = toggleFavorite(createEmptyState(), card);
    expect(removeFavorite(added, card.id).favorites).toEqual([]);
  });

  test("最多保留 300 条，最新在前", () => {
    let state = createEmptyState();
    for (let i = 0; i < 301; i += 1) {
      state = toggleFavorite(
        state,
        makeCard({ id: `card-${i}`, text: `hook ${i}` }),
      );
    }
    expect(state.favorites).toHaveLength(300);
    expect(state.favorites[0].id).toBe("card-300");
  });
});

describe("STORAGE_KEY", () => {
  test("固定为 hooklab:v1", () => {
    expect(STORAGE_KEY).toBe("hooklab:v1");
  });
});
