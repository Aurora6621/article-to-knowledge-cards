# AI HookLab

输入一个主题，选平台、内容类型和语言，一次生成 10 条风格各异的爆款开头 hook。每条包含文案、风格标签、点击欲预估和一句推荐理由，支持复制、收藏和历史记录。

- 平台：小红书 / 抖音 / B站 / YouTube / X
- 类型：视频 / 图文 / 产品广告 / 教程 / 观点帖
- 语言：中文 / English（YouTube、X 默认英文）
- 无登录、无数据库；收藏和历史只存在浏览器 localStorage

## 本地运行

```bash
cd hooklab
npm install
cp .env.example .env.local
# 编辑 .env.local，填入 ANTHROPIC_API_KEY
npm run dev
```

打开 http://localhost:3000 。

没有配置 key 时，提交后会显示配置步骤，不会发起模型请求。

## 模型与成本

- 默认模型：`claude-opus-5-5`
- 切换模型：在 `.env.local` 设置 `HOOKLAB_MODEL`（例如 `claude-sonnet-5-5`）
- `ANTHROPIC_MODEL` 也会被识别，但仅在值以 `claude-` 开头时生效，避免和本机其他工具的环境变量冲突
- 一次生成 = 10 次并行调用，effort 为 `low`，Opus 5.5 约 5–9 美分一次；Sonnet 5.5 约一半

## 使用 DeepSeek 或其他 Anthropic 兼容端点

兼容端点通常没有实现 Anthropic 的 structured outputs（`output_config.format`）。应用会自动检测非 Anthropic 的 `ANTHROPIC_BASE_URL`，改用“提示词要求 JSON + 本地解析”，不需要改代码。

`.env.local` 示例：

```bash
ANTHROPIC_BASE_URL=https://api.deepseek.com/anthropic
ANTHROPIC_API_KEY=你的 DeepSeek key
HOOKLAB_MODEL=deepseek-chat   # 以你账号可用的模型名为准
```

如需强制开关结构化输出，可设 `HOOKLAB_STRUCTURED_OUTPUT=on` 或 `off`；默认是 auto（Anthropic 官方端点用结构化输出，其他端点用 JSON 文本模式）。

## 部署到 Vercel

1. 把仓库导入 Vercel
2. **Root Directory 设为 `hooklab`**
3. 在 Settings → Environment Variables 添加 `ANTHROPIC_API_KEY`
4. Redeploy

Route Handler 已设置 `maxDuration = 60`，全局截止 50 秒，未完成的卡片会返回超时错误而不是拖死整个请求。

如果部署在公开 URL 且担心被他人调用，建议开启 Vercel 的 Deployment Protection；本项目不做应用内登录。

## 技术结构

- Next.js 16 App Router + TypeScript + Tailwind CSS 4
- `app/api/hooks/route.ts`：5 路并发调用 Claude，NDJSON 流逐条返回
- `app/api/hooks/regenerate/route.ts`：单条重写
- `lib/styles.ts`：10 个固定风格
- `lib/prompt.ts`：system / user prompt 与评分规则
- `lib/storage.ts`：localStorage 纯函数
- `lib/use-generation.ts`：客户端流式编排、渐进写入历史

## 脚本

```bash
npm run dev      # 开发
npm run build    # 生产构建
npm run start    # 生产启动
npm run lint
npm test         # Vitest
```
