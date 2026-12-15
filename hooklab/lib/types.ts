export type Platform =
  | "xiaohongshu"
  | "douyin"
  | "bilibili"
  | "youtube"
  | "x";

export type ContentType =
  | "video"
  | "imageText"
  | "productAd"
  | "tutorial"
  | "opinion";

export type Language = "zh" | "en";

export type StyleId =
  | "contrarian"
  | "painPoint"
  | "listicle"
  | "identity"
  | "suspense"
  | "story"
  | "contrast"
  | "resultFirst"
  | "question"
  | "authority";

export interface GenerationBrief {
  topic: string;
  platform: Platform;
  contentType: ContentType;
  language: Language;
  context?: string;
}

export interface HookCard {
  id: string;
  styleId: StyleId;
  styleName: string;
  text: string;
  score: number;
  reason: string;
  language: Language;
  platform: Platform;
  contentType: ContentType;
  topic: string;
  createdAt: number;
}

export interface Generation extends GenerationBrief {
  id: string;
  createdAt: number;
  completedAt?: number;
  cards: HookCard[];
  failedStyles: StyleId[];
}

export interface StoredState {
  version: 1;
  generations: Generation[];
  favorites: HookCard[];
}

export type StreamEvent =
  | { type: "start"; generationId: string; total: number }
  | { type: "card"; index: number; card: HookCard }
  | { type: "error"; index: number; code: string; message: string }
  | { type: "fatal"; code: string; message: string }
  | { type: "done"; ok: number; failed: number; aborted?: boolean };
