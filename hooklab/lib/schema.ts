import { z } from "zod";
import { countChars } from "./text";

export const platformSchema = z.enum([
  "xiaohongshu",
  "douyin",
  "bilibili",
  "youtube",
  "x",
]);

export const contentTypeSchema = z.enum([
  "video",
  "imageText",
  "productAd",
  "tutorial",
  "opinion",
]);

export const languageSchema = z.enum(["zh", "en"]);

export const styleIdSchema = z.enum([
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

export const topicSchema = z
  .string()
  .refine((value) => {
    const length = countChars(value.trim());
    return length >= 2 && length <= 120;
  }, "主题需为 2–120 个字符");

export const contextSchema = z
  .string()
  .refine((value) => countChars(value) <= 200, "补充信息最多 200 个字符")
  .optional();

export const generateRequestSchema = z.object({
  topic: topicSchema,
  platform: platformSchema,
  contentType: contentTypeSchema,
  language: languageSchema,
  context: contextSchema,
});

export const regenerateRequestSchema = generateRequestSchema.extend({
  styleId: styleIdSchema,
  avoid: z.array(z.string()).max(10),
});

export const hookCardModelSchema = z.object({
  hook: z.string().min(1),
  score: z.number().int().min(0).max(100),
  reason: z.string().min(1),
});

export type HookCardModel = z.infer<typeof hookCardModelSchema>;
