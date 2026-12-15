import type { StyleId } from "./types";

export interface StyleDef {
  id: StyleId;
  name: string;
  definition: string;
  structure: string;
  avoid: string;
}

export const STYLES: readonly StyleDef[] = [
  {
    id: "contrarian",
    name: "反常识",
    definition: "先立起一个普遍共识，再推翻它，制造认知落差。",
    structure: '"都说 X，可我发现 Y" 或 "X 其实错了"',
    avoid: "不要为了反转而编造事实",
  },
  {
    id: "painPoint",
    name: "痛点直击",
    definition: "说出目标人群具体、难堪、说不出口的困境。",
    structure: '"每次 X 的时候，你是不是也……"',
    avoid: '不要泛泛地说"焦虑""内耗"',
  },
  {
    id: "listicle",
    name: "数字清单",
    definition: "用数字承诺明确、可交付的清单。",
    structure: '"3 个方法 / 5 个信号，让 X 从 A 变成 B"',
    avoid: "数字必须兑现，不要虚报",
  },
  {
    id: "identity",
    name: "身份共鸣",
    definition: "直接点名人群标签，让目标读者觉得在说自己。",
    structure: '"25 岁还在 X 的人，请停一下"',
    avoid: "不要使用贬低性标签",
  },
  {
    id: "suspense",
    name: "悬念留白",
    definition: "抛出异常结果或现象，但不立刻给出原因。",
    structure: '"我删掉了 X，结果 Y"',
    avoid: "悬念后面必须能兑现",
  },
  {
    id: "story",
    name: "故事自曝",
    definition: "用第一人称的具体场景或失败经历切入。",
    structure: '"去年我因为 X 亏了 Y"',
    avoid: "不要编造夸张经历",
  },
  {
    id: "contrast",
    name: "对比冲突",
    definition: "用前后对比或两种做法的冲突制造张力。",
    structure: '"别人 A，我 B，差的是……"',
    avoid: "不要制造虚假对立",
  },
  {
    id: "resultFirst",
    name: "结果前置",
    definition: "先把结果或收益摆出来，再勾出过程。",
    structure: '"我用 30 天把 X 做到了 Y"',
    avoid: "结果要可信、可复现",
  },
  {
    id: "question",
    name: "提问互动",
    definition: "问一个只有目标人群会点头的问题。",
    structure: '"你是不是收藏了 100 个 X 却……"',
    avoid: "不要连问三个以上问题",
  },
  {
    id: "authority",
    name: "权威借势",
    definition: "用真实数据、行业事实或可靠背书建立可信度。",
    structure: '"看完 50 份 X 报告，我发现……"',
    avoid: "不得编造数据、机构和头衔",
  },
];

export const STYLE_IDS: readonly StyleId[] = STYLES.map((style) => style.id);

export function getStyle(id: StyleId): StyleDef {
  const style = STYLES.find((item) => item.id === id);
  if (!style) throw new Error(`Unknown style: ${id}`);
  return style;
}
