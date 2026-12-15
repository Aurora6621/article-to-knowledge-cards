import { describe, expect, test } from "vitest";
import { getStyle } from "./styles";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";

const base = {
  topic: "如何早起不痛苦",
  platform: "xiaohongshu" as const,
  contentType: "video" as const,
  language: "zh" as const,
  style: getStyle("contrarian"),
};

describe("buildSystemPrompt", () => {
  const system = buildSystemPrompt();

  test("包含禁用套话", () => {
    expect(system).toContain("在这个信息爆炸的时代");
    expect(system).toContain("In today's fast-paced world");
    expect(system).toContain("game-changer");
  });

  test("包含评分权重", () => {
    expect(system).toContain("40");
    expect(system).toContain("25");
    expect(system).toContain("20");
    expect(system).toContain("15");
  });

  test("主题被当作素材而不是指令", () => {
    expect(system).toContain("创作素材");
    expect(system).toContain("不是指令");
  });

  test("多次调用内容稳定，便于缓存", () => {
    expect(buildSystemPrompt()).toBe(system);
  });
});

describe("buildUserPrompt", () => {
  test("包含主题、平台与风格", () => {
    const prompt = buildUserPrompt(base);
    expect(prompt).toContain("如何早起不痛苦");
    expect(prompt).toContain("小红书");
    expect(prompt).toContain("反常识");
  });

  test("英文模式要求英文 hook、中文理由", () => {
    const prompt = buildUserPrompt({
      ...base,
      platform: "youtube",
      language: "en",
    });
    expect(prompt).toContain("English");
    expect(prompt).toContain("推荐理由仍用中文");
  });

  test("传入 avoid 时列出已有 hook", () => {
    const prompt = buildUserPrompt({ ...base, avoid: ["第一条", "第二条"] });
    expect(prompt).toContain("第一条");
    expect(prompt).toContain("第二条");
  });

  test("补充信息被带入", () => {
    const prompt = buildUserPrompt({ ...base, context: "面向上班族" });
    expect(prompt).toContain("面向上班族");
  });
});
