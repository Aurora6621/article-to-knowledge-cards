import { describe, expect, test } from "vitest";
import { countChars, countUnits, countWords } from "./text";

describe("text counters", () => {
  test("按码点计数", () => {
    expect(countChars("你好🎬")).toBe(3);
  });

  test("按空白切词", () => {
    expect(countWords(" one two\tthree ")).toBe(3);
  });

  test("按语言选单位", () => {
    expect(countUnits("hello world", "en")).toBe(2);
    expect(countUnits("你好世界", "zh")).toBe(4);
  });
});
