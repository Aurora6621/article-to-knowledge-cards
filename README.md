# AI HookLab

一个面向内容创作者的 AI 开头（hook）生成工具：输入一个主题，选择发布平台、内容类型和语言，一次生成 10 条不同风格、可直接使用的开头文案，并为每条给出风格标签、点击欲评分和中文推荐理由。

应用本体位于 `hooklab/` 目录（Next.js 16 App Router）。仓库同时附带一个独立的 Agent Skill：[`skills/make-knowledge-cards/`](skills/make-knowledge-cards/)，用于把文章或本地文件提炼成知识卡片，详见 [skills/make-knowledge-cards/README.md](skills/make-knowledge-cards/README.md)。

## 1. 项目解决什么问题

写内容时，最费时间也最决定打开率的是第一句开头。只靠自己想，容易陷入单一套路，也不知道哪条更有吸引力。

AI HookLab 把「想 10 个不同角度的开头 + 自评点击欲」一次性做完：

- 固定用 10 种写法各生成一条，避免角度雷同；
- 针对所选平台调整语气和长度习惯，而不是生成通用文案；
- 每条附带 0–100 的点击欲评分和一句中文理由，方便比较取舍；
- 支持单条重写、收藏和查看历史，不需要登录或数据库。

## 2. 主要功能

- **10 种固定风格并行生成**：反常识、痛点直击、数字清单、身份共鸣、悬念留白、故事自曝、对比冲突、结果前置、提问互动、权威借势。服务端以 5 路并发调用模型，通过 NDJSON 流逐条把结果推回页面。
- **平台适配**：小红书、抖音、B站、YouTube、X。每个平台有各自的语气要求和中文/英文长度范围；切换平台时会带上该平台默认语言（YouTube、X 默认英文）。
- **内容类型**：视频、图文、产品广告、教程、观点帖，各自有对应的写作指引。
- **语言**：中文 / English。hook 文案跟随所选语言，推荐理由始终为中文。
- **补充信息（可选）**：最多 200 个字符，用于补充角度、目标读者、产品卖点等。
- **卡片操作**：每条结果包含文案、风格标签、评分（0–100）和中文推荐理由，支持一键复制、收藏 / 取消收藏、单条「换个写法」（会避开已有文案）。
- **历史与收藏**：自动保存在浏览器 `localStorage`（键名 `hooklab:v1`），生成过程中会边生成边保存；中途失败或取消的生成也会保留在历史中。上限为 100 条生成记录、300 条收藏。
- **模型与端点可配置**：默认使用 Anthropic 官方接口和 `claude-opus-5-5`；也可通过 `ANTHROPIC_BASE_URL` 接入 DeepSeek 等 Anthropic 兼容端点，兼容端点会自动改用「提示词要求 JSON + 本地解析」模式。
- **无登录、无数据库**：API Key 只保存在服务端环境变量中，不会下发到浏览器；收藏和历史只存在当前浏览器。

## 3. 安装方法

环境要求：Node.js `>= 20.9.0`（Next.js 16 要求）和 npm。

```bash
cd hooklab
npm install
cp .env.example .env.local
```

编辑 `hooklab/.env.local`，填入 API Key：

```bash
ANTHROPIC_API_KEY=你的 API Key
```

可选环境变量：

| 变量 | 说明 |
| --- | --- |
| `HOOKLAB_MODEL` | 指定模型，例如 `claude-sonnet-5-5`；默认 `claude-opus-5-5` |
| `ANTHROPIC_MODEL` | 也会被识别，但仅当值以 `claude-` 开头时生效，避免与本机其他工具的环境变量冲突 |
| `ANTHROPIC_BASE_URL` | 使用 Anthropic 兼容端点（如 `https://api.deepseek.com/anthropic`） |
| `HOOKLAB_STRUCTURED_OUTPUT` | 强制开关结构化输出：`on` / `off`；不设时自动判断（官方端点用结构化输出，其他端点用 JSON 文本模式） |

使用 DeepSeek 等兼容端点时的 `.env.local` 示例：

```bash
ANTHROPIC_BASE_URL=https://api.deepseek.com/anthropic
ANTHROPIC_API_KEY=你的 DeepSeek key
HOOKLAB_MODEL=deepseek-chat   # 以账号实际可用的模型名为准
```

启动开发服务器：

```bash
npm run dev
```

打开 http://localhost:3000 。

常用脚本（均在 `hooklab/` 下运行）：

```bash
npm run dev      # 开发
npm run build    # 生产构建
npm run start    # 启动生产服务
npm run lint     # ESLint
npm test         # Vitest 全量测试（不发起真实 API 请求）
```

## 4. 使用方法

### 网页端

1. 在主题输入框填写想讲的内容（2–120 个字符），例如「如何早起不痛苦」。
2. 需要时点击「补充一句（可选）」，填写角度、目标读者或产品卖点（最多 200 个字符）。
3. 选择平台、内容类型和语言；切换平台会自动切换为该平台的默认语言，也可以手动改回。
4. 点击「生成 10 个开头」，或按 `Ctrl / ⌘ + Enter` 提交。
5. 页面会按风格逐条出现卡片：
   - 点击复制按钮可复制该条文案；
   - 点击「收藏」把卡片加入收藏页；
   - 点击「换个写法」只重写这一条，新文案会尽量避免与本次已有文案重复。
6. 顶部导航可进入「收藏」和「历史」页面，查看保存在当前浏览器中的内容。历史中未完成的生成也会保留，并显示失败条目。
7. 一次生成共进行 10 次并行模型调用（并发 5、全局截止 50 秒、单条超时 20 秒）；未配置 Key 时页面会提示配置步骤，不会发起模型请求。

### 部署到 Vercel

1. 将仓库导入 Vercel。
2. 将 **Root Directory** 设为 `hooklab`。
3. 在 Settings → Environment Variables 中添加 `ANTHROPIC_API_KEY`（以及按需添加的其他变量）。
4. 重新部署。

Route Handler 已设置 `maxDuration = 60`，全局截止 50 秒；未完成的卡片会返回超时错误，不会拖死整个请求。若部署在公开 URL 且不希望被他人调用，建议开启 Vercel 的 Deployment Protection。

### 直接调用 API

`POST /api/hooks` 接收 JSON，返回 `application/x-ndjson` 流：

```bash
curl -N http://localhost:3000/api/hooks \
  -H "Content-Type: application/json" \
  -d '{"topic":"如何早起不痛苦","platform":"xiaohongshu","contentType":"video","language":"zh"}'
```

单条重写接口为 `POST /api/hooks/regenerate`，在相同请求字段上增加 `styleId` 和 `avoid`（已有 hook 文本数组，最多 10 条），返回单个卡片 JSON。

## 5. 输入输出示例

### 输入

页面表单或 API 请求对应的输入：

```json
{
  "topic": "如何早起不痛苦",
  "platform": "xiaohongshu",
  "contentType": "video",
  "language": "zh",
  "context": "目标读者是总熬夜的上班族"
}
```

- `topic`：2–120 个字符（按 Unicode 字符计数，中英文均按字符个数）。
- `platform`：`xiaohongshu` | `douyin` | `bilibili` | `youtube` | `x`。
- `contentType`：`video` | `imageText` | `productAd` | `tutorial` | `opinion`。
- `language`：`zh` | `en`。
- `context`：可选，最多 200 个字符（同样按字符计数）。

### 输出（NDJSON 流）

`POST /api/hooks` 按事件逐行输出，字段契约如下（文案内容由模型生成，以下仅为结构示意）：

```json
{"type":"start","generationId":"gen_abc123","total":10}
{"type":"card","index":0,"card":{"id":"card_1","styleId":"contrarian","styleName":"反常识","text":"都说早起靠自律，其实我越定闹钟起得越晚。","score":82,"reason":"用反转制造认知落差，场景具体，符合小红书口吻。","language":"zh","platform":"xiaohongshu","contentType":"video","topic":"如何早起不痛苦","createdAt":1765800000000}}
{"type":"card","index":1,"card":{"id":"card_2","styleId":"painPoint","styleName":"痛点直击","text":"闹钟响了第七次，你是不是又按掉了？","score":78,"reason":"直接点出起床困难的具体瞬间，代入感强。","language":"zh","platform":"xiaohongshu","contentType":"video","topic":"如何早起不痛苦","createdAt":1765800000100}}
{"type":"error","index":3,"code":"TIMEOUT","message":"生成超时"}
{"type":"done","ok":9,"failed":1}
```

事件类型：`start`、`card`、`error`、`fatal`、`done`。其中 `fatal`（如 API Key 无效）会中止整次生成。

### 页面上的卡片

每条成功生成的卡片在页面和收藏 / 历史页中展示四类信息：

- **文案**：例如「都说早起靠自律，其实我越定闹钟起得越晚。」
- **风格标签**：例如「反常识」
- **点击欲评分**：0–100，按停留力（40）、人群精准（25）、平台原生感（20）、具体利益（15）四项权衡
- **推荐理由**：一句中文说明为什么这样写有效

### 附带 Skill：make-knowledge-cards

本仓库 `skills/make-knowledge-cards/` 是一个独立的 Agent Skill，与网页应用无代码依赖：把用户粘贴的文章或本地 `.md` / `.markdown` / `.txt` / `.pdf` 文件提炼成 5–8 张中文或英文知识卡片（每张含标题、核心知识、简明解释、例子或自测问题；PDF 会先提取并清理文本）。安装与示例见 [skills/make-knowledge-cards/README.md](skills/make-knowledge-cards/README.md)。

## 仓库结构

```text
.
├── hooklab/                     # Next.js 16 应用（Vercel Root Directory）
│   ├── app/                     # 页面与 API Route（/api/hooks、/api/hooks/regenerate）
│   ├── components/              # 页面组件
│   ├── lib/                     # 提示词、Schema、流式编排、localStorage 等
│   └── README.md                # 应用本身的详细说明
├── skills/
│   └── make-knowledge-cards/    # 独立的 Agent Skill
└── CLAUDE.md                    # 开发指引
```
