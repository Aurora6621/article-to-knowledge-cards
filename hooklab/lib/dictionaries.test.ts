import { describe, expect, test } from "vitest";
import { CONTENT_TYPES } from "./content-types";
import {
  PLATFORMS,
  defaultLanguageFor,
  getLengthRange,
} from "./platforms";
import { STYLES, STYLE_IDS, getStyle } from "./styles";

describe("style dictionary", () => {
  test("有 10 个风格且顺序固定", () => {
    expect(STYLES).toHaveLength(10);
    expect(STYLE_IDS).toEqual([
      "contrarian",
      "painPoint",
      "listicle",
      "identity",
      "suspense",
      "story",
      "contrast",
      "resultFirst",
      "question",
      "authority",
    ]);
  });

  test("id 唯一且可读取", () => {
    expect(new Set(STYLE_IDS).size).toBe(10);
    expect(getStyle("contrarian").name).toBe("反常识");
    expect(() => getStyle("nope" as never)).toThrow();
  });
});

describe("platform dictionary", () => {
  test("覆盖 5 个平台", () => {
    expect(PLATFORMS.map((p) => p.id)).toEqual([
      "xiaohongshu",
      "douyin",
      "bilibili",
      "youtube",
      "x",
    ]);
  });

  test("默认语言按平台区分", () => {
    expect(defaultLanguageFor("xiaohongshu")).toBe("zh");
    expect(defaultLanguageFor("douyin")).toBe("zh");
    expect(defaultLanguageFor("bilibili")).toBe("zh");
    expect(defaultLanguageFor("youtube")).toBe("en");
    expect(defaultLanguageFor("x")).toBe("en");
  });

  test("中英长度范围不同", () => {
    expect(getLengthRange("youtube", "en")).toEqual([10, 16]);
    expect(getLengthRange("youtube", "zh")).toEqual([20, 45]);
    expect(getLengthRange("x", "en")).toEqual([6, 14]);
  });
});

describe("content type dictionary", () => {
  test("覆盖 5 种内容类型", () => {
    expect(CONTENT_TYPES.map((c) => c.id)).toEqual([
      "video",
      "imageText",
      "productAd",
      "tutorial",
      "opinion",
    ]);
  });
});
