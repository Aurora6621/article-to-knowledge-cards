import { describe, expect, test } from "vitest";
import {
  generateRequestSchema,
  hookCardModelSchema,
  regenerateRequestSchema,
} from "./schema";

const validRequest = {
  topic: "如何早起不痛苦",
  platform: "youtube",
  contentType: "video",
  language: "en",
} as const;

describe("generateRequestSchema", () => {
  test("拒绝短于 2 个字的主题", () => {
    expect(
      generateRequestSchema.safeParse({ ...validRequest, topic: "a" }).success,
    ).toBe(false);
  });

  test("接受合法请求", () => {
    const result = generateRequestSchema.safeParse(validRequest);
    expect(result.success).toBe(true);
  });

  test("只接受 zh/en 语言", () => {
    expect(
      generateRequestSchema.safeParse({ ...validRequest, language: "fr" })
        .success,
    ).toBe(false);
  });

  test("补充信息最多 200 字", () => {
    expect(
      generateRequestSchema.safeParse({ ...validRequest, context: "字".repeat(201) })
        .success,
    ).toBe(false);
  });
});

describe("regenerateRequestSchema", () => {
  test("avoid 最多 10 条", () => {
    const base = {
      ...validRequest,
      styleId: "contrarian",
      avoid: Array.from({ length: 11 }, (_, i) => `hook ${i}`),
    };
    expect(regenerateRequestSchema.safeParse(base).success).toBe(false);
    expect(
      regenerateRequestSchema.safeParse({ ...base, avoid: base.avoid.slice(0, 10) })
        .success,
    ).toBe(true);
  });
});

describe("hookCardModelSchema", () => {
  test("拒绝越界评分", () => {
    expect(
      hookCardModelSchema.safeParse({ hook: "x", score: 101, reason: "r" }).success,
    ).toBe(false);
  });
});
