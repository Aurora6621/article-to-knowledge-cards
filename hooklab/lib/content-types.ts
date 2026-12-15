import type { ContentType } from "./types";

export interface ContentTypeDef {
  id: ContentType;
  name: string;
  guideZh: string;
  guideEn: string;
}

export const CONTENT_TYPES: readonly ContentTypeDef[] = [
  {
    id: "video",
    name: "视频",
    guideZh: "口播开头，前 3 秒必须留人，句子要短。",
    guideEn: "A spoken opening; hold attention in the first 3 seconds; keep sentences short.",
  },
  {
    id: "imageText",
    name: "图文",
    guideZh: "像封面标题，一眼能读完，可少量使用 emoji。",
    guideEn: "Reads like a cover title, finishable at a glance; sparse emoji allowed.",
  },
  {
    id: "productAd",
    name: "产品广告",
    guideZh: "从痛点或结果切入，不要夸大功效。",
    guideEn: "Lead with the pain or the result; do not overclaim.",
  },
  {
    id: "tutorial",
    name: "教程",
    guideZh: "明确收益与步骤承诺，让人相信能学会。",
    guideEn: "Promise a clear payoff and steps; make the reader believe it is learnable.",
  },
  {
    id: "opinion",
    name: "观点帖",
    guideZh: "立场鲜明，有论据，允许适度冲突。",
    guideEn: "Take a clear stance with a reason; a little tension is welcome.",
  },
];
