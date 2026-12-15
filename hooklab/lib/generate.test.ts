// @vitest-environment node
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { generateOne } from "./generate";
import type { GenerateOneInput } from "./generate";

const originalBaseUrl = process.env.ANTHROPIC_BASE_URL;
const originalStructuredMode = process.env.HOOKLAB_STRUCTURED_OUTPUT;
const originalModel = process.env.HOOKLAB_MODEL;

beforeEach(() => {
  // The developer shell may point at a compatible endpoint (e.g. DeepSeek).
  // Native tests must start from the Anthropic structured-output path.
  delete process.env.ANTHROPIC_BASE_URL;
  delete process.env.HOOKLAB_STRUCTURED_OUTPUT;
  delete process.env.HOOKLAB_MODEL;
});

afterAll(() => {
  if (originalBaseUrl === undefined) delete process.env.ANTHROPIC_BASE_URL;
  else process.env.ANTHROPIC_BASE_URL = originalBaseUrl;
  if (originalStructuredMode === undefined)
    delete process.env.HOOKLAB_STRUCTURED_OUTPUT;
  else process.env.HOOKLAB_STRUCTURED_OUTPUT = originalStructuredMode;
  if (originalModel === undefined) delete process.env.HOOKLAB_MODEL;
  else process.env.HOOKLAB_MODEL = originalModel;
});

const input: GenerateOneInput = {
  topic: "如何早起不痛苦",
  platform: "xiaohongshu",
  contentType: "video",
  language: "zh",
  styleId: "contrarian",
};

const modelOutput = {
  hook: "都说早起靠意志力，其实是你睡前做错了一件事",
  score: 88,
  reason: "颠覆共识，直接给原因",
};

function makeClient(responses: Array<unknown>) {
  const parse = vi.fn();
  for (const response of responses) {
    if (response instanceof Error) parse.mockRejectedValueOnce(response);
    else parse.mockResolvedValueOnce(response);
  }
  return {
    parse,
    client: { messages: { parse } },
  };
}

function makeTextClient(responses: Array<unknown>) {
  const create = vi.fn();
  for (const response of responses) {
    if (response instanceof Error) create.mockRejectedValueOnce(response);
    else create.mockResolvedValueOnce(response);
  }
  return {
    create,
    client: { messages: { create } },
  };
}

function httpError(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), { status });
}

describe("generateOne", () => {
  test("把结构化输出映射为卡片", async () => {
    const { client } = makeClient([{ parsed_output: modelOutput }]);
    const card = await generateOne(input, { client });

    expect(card).toMatchObject({
      styleId: "contrarian",
      styleName: "反常识",
      text: modelOutput.hook,
      score: 88,
      reason: modelOutput.reason,
      language: "zh",
      platform: "xiaohongshu",
      contentType: "video",
      topic: input.topic,
    });
    expect(card.id).toBeTruthy();
    expect(card.createdAt).toBeGreaterThan(0);
  });

  test("请求体使用低 effort、结构化输出与可缓存的 system 块", async () => {
    const { client, parse } = makeClient([{ parsed_output: modelOutput }]);
    await generateOne(input, { client });

    const body = parse.mock.calls[0][0] as {
      model: string;
      max_tokens: number;
      system: Array<{ text: string; cache_control?: { type: string } }>;
      output_config: { effort: string; format: unknown };
    };
    expect(body.model).toBe("claude-opus-5-5");
    expect(body.max_tokens).toBe(2000);
    expect(body.output_config.effort).toBe("low");
    expect(body.output_config.format).toBeTruthy();
    expect(body.system[0].cache_control).toEqual({ type: "ephemeral" });
  });

  test("空 parsed_output 重试一次后失败", async () => {
    const { client, parse } = makeClient([
      { parsed_output: null },
      { parsed_output: null },
    ]);
    await expect(generateOne(input, { client })).rejects.toMatchObject({
      code: "INVALID_OUTPUT",
    });
    expect(parse).toHaveBeenCalledTimes(2);
  });

  test("两次都超长时以 INVALID_OUTPUT 失败", async () => {
    const { client, parse } = makeClient([
      { parsed_output: { ...modelOutput, hook: "字".repeat(40) } },
      { parsed_output: { ...modelOutput, hook: "字".repeat(41) } },
    ]);
    await expect(generateOne(input, { client })).rejects.toMatchObject({
      code: "INVALID_OUTPUT",
    });
    expect(parse).toHaveBeenCalledTimes(2);
  });

  test("超长 hook 触发一次重试", async () => {
    const { client, parse } = makeClient([
      { parsed_output: { ...modelOutput, hook: "字".repeat(40) } },
      { parsed_output: modelOutput },
    ]);
    const card = await generateOne(input, { client });
    expect(card.text).toBe(modelOutput.hook);
    expect(parse).toHaveBeenCalledTimes(2);
  });

  test("429 退避后重试", async () => {
    const sleep = vi.fn(async () => {});
    const { client } = makeClient([
      httpError(429),
      { parsed_output: modelOutput },
    ]);
    const card = await generateOne(input, { client, sleep });
    expect(card.text).toBe(modelOutput.hook);
    expect(sleep).toHaveBeenCalledWith(500);
  });

  test("401 直接失败且不重试", async () => {
    const { client, parse } = makeClient([httpError(401)]);
    await expect(generateOne(input, { client })).rejects.toMatchObject({
      code: "INVALID_API_KEY",
    });
    expect(parse).toHaveBeenCalledTimes(1);
  });

  test("结构化调用保留 messages 方法接收者", async () => {
    const messages = {
      calls: 0,
      async parse() {
        this.calls += 1;
        return { parsed_output: modelOutput };
      },
    };

    await generateOne(input, { client: { messages } });

    expect(messages.calls).toBe(1);
  });

  test("已中止的 signal 立即以 TIMEOUT 失败", async () => {
    const controller = new AbortController();
    controller.abort();
    const { client, parse } = makeClient([{ parsed_output: modelOutput }]);
    await expect(
      generateOne(input, { client, signal: controller.signal }),
    ).rejects.toMatchObject({ code: "TIMEOUT" });
    expect(parse).not.toHaveBeenCalled();
  });
});

describe("text JSON mode for compatible endpoints", () => {
  beforeEach(() => {
    process.env.ANTHROPIC_BASE_URL = "https://api.deepseek.com/anthropic";
  });

  afterEach(() => {
    delete process.env.ANTHROPIC_BASE_URL;
    delete process.env.HOOKLAB_STRUCTURED_OUTPUT;
  });

  test("要求 JSON 并解析带代码块的文本回复", async () => {
    const { client, create } = makeTextClient([
      {
        content: [
          {
            type: "text",
            text: '```json\n{"hook":"都说早起靠意志力，其实不是","score":87,"reason":"有反差"}\n```',
          },
        ],
      },
    ]);

    const card = await generateOne(input, { client });

    expect(card).toMatchObject({
      text: "都说早起靠意志力，其实不是",
      score: 87,
      reason: "有反差",
      styleName: "反常识",
    });

    const body = create.mock.calls[0][0] as {
      output_config?: unknown;
      messages: Array<{ content: string }>;
    };
    expect(body.output_config).toBeUndefined();
    expect(body.messages[0].content).toContain("JSON");
    expect(body.messages[0].content).toContain("hook");
  });

  test("普通文本回复重试一次后以 INVALID_OUTPUT 失败", async () => {
    const { client, create } = makeTextClient([
      { content: [{ type: "text", text: "hook：这才不是 JSON" }] },
      { content: [{ type: "text", text: "还是一段普通文案" }] },
    ]);

    await expect(generateOne(input, { client })).rejects.toMatchObject({
      code: "INVALID_OUTPUT",
    });
    expect(create).toHaveBeenCalledTimes(2);
  });

  test("文本调用保留 messages 方法接收者", async () => {
    const messages = {
      calls: 0,
      async create() {
        this.calls += 1;
        return {
          content: [
            {
              type: "text",
              text: '{"hook":"都说早起靠意志力，其实不是","score":80,"reason":"有反差"}',
            },
          ],
        };
      },
    };

    await generateOne(input, { client: { messages } });

    expect(messages.calls).toBe(1);
  });

  test("HOOKLAB_STRUCTURED_OUTPUT=on 可在兼容端点上强制结构化输出", async () => {
    process.env.HOOKLAB_STRUCTURED_OUTPUT = "on";
    const { client, parse } = makeClient([{ parsed_output: modelOutput }]);

    const card = await generateOne(input, { client });

    expect(card.text).toBe(modelOutput.hook);
    expect(parse).toHaveBeenCalledTimes(1);
  });
});
