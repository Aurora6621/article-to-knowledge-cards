import type { Language, Platform } from "./types";

export interface PlatformDef {
  id: Platform;
  name: string;
  defaultLanguage: Language;
  guideZh: string;
  guideEn: string;
}

export const PLATFORMS: readonly PlatformDef[] = [
  {
    id: "xiaohongshu",
    name: "小红书",
    defaultLanguage: "zh",
    guideZh:
      "口语化、有身份感和情绪，落到具体生活场景；15–30 字；emoji 克制使用；不要有硬广感。",
    guideEn:
      "Conversational, identity-driven and emotional, grounded in a concrete everyday scene; 8–16 words; no hard-sell tone.",
  },
  {
    id: "douyin",
    name: "抖音",
    defaultLanguage: "zh",
    guideZh:
      "口播开头，前 3 秒必须留人；短句、冲突或悬念要立刻出现；10–25 字。",
    guideEn:
      "A spoken opening that holds attention in the first 3 seconds; short sentences, immediate tension or curiosity; 8–16 words.",
  },
  {
    id: "bilibili",
    name: "B站",
    defaultLanguage: "zh",
    guideZh:
      "有社区感，允许梗和自嘲，但标题党必须兑现；15–35 字。",
    guideEn:
      "Community-native, light memes and self-deprecation allowed, but the promise must pay off; 8–16 words.",
  },
  {
    id: "youtube",
    name: "YouTube",
    defaultLanguage: "en",
    guideZh:
      "制造好奇缺口并承诺具体结果；20–45 字；不要空泛的标题党。",
    guideEn:
      "Create a curiosity gap and promise a concrete payoff; 10–16 words; avoid empty clickbait.",
  },
  {
    id: "x",
    name: "X",
    defaultLanguage: "en",
    guideZh:
      "短促、断言、反常识；10–25 字；像一条推文的开头。",
    guideEn:
      "Short, declarative, contrarian; 6–14 words; sounds like the opening line of a post.",
  },
];

const LENGTH_RANGES: Record<
  Platform,
  { zh: readonly [number, number]; en: readonly [number, number] }
> = {
  xiaohongshu: { zh: [15, 30], en: [8, 16] },
  douyin: { zh: [10, 25], en: [8, 16] },
  bilibili: { zh: [15, 35], en: [8, 16] },
  youtube: { zh: [20, 45], en: [10, 16] },
  x: { zh: [10, 25], en: [6, 14] },
};

export function defaultLanguageFor(platform: Platform): Language {
  const found = PLATFORMS.find((item) => item.id === platform);
  if (!found) throw new Error(`Unknown platform: ${platform}`);
  return found.defaultLanguage;
}

export function getLengthRange(
  platform: Platform,
  language: Language,
): [number, number] {
  const ranges = LENGTH_RANGES[platform];
  if (!ranges) throw new Error(`Unknown platform: ${platform}`);
  return [...ranges[language]] as [number, number];
}
