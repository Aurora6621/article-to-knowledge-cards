// @vitest-environment node
import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import { CardGenerationError } from "./generate";
import type { HookCard } from "./types";

const { createHookStreamMock, generateOneMock } = vi.hoisted(() => ({
  createHookStreamMock: vi.fn(),
  generateOneMock: vi.fn(),
}));

vi.mock("@/lib/hook-stream", () => ({
  createHookStream: createHookStreamMock,
}));

vi.mock("@/lib/generate", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/generate")>();
  return { ...actual, generateOne: generateOneMock };
});

import { POST as generatePOST } from "@/app/api/hooks/route";
import { POST as regeneratePOST } from "@/app/api/hooks/regenerate/route";

const originalKey = process.env.ANTHROPIC_API_KEY;

const validBody = {
  topic: "如何早起不痛苦",
  platform: "xiaohongshu",
  contentType: "video",
  language: "zh",
};

const card: HookCard = {
  id: "c1",
  styleId: "contrarian",
  styleName: "反常识",
  text: "hook",
  score: 88,
  reason: "reason",
  language: "zh",
  platform: "xiaohongshu",
  contentType: "video",
  topic: "如何早起不痛苦",
  createdAt: 1,
};

function request(body: unknown): Request {
  return new Request("http://localhost/api/hooks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function streamWithStart(): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode('{"type":"start","generationId":"g1","total":10}\n'),
      );
      controller.close();
    },
  });
}

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = "test-key";
  createHookStreamMock.mockReset();
  generateOneMock.mockReset();
  createHookStreamMock.mockReturnValue(streamWithStart());
});

afterAll(() => {
  if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = originalKey;
});

describe("POST /api/hooks", () => {
  test("非法 body 返回 400", async () => {
    const response = await generatePOST(request({ ...validBody, topic: "a" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "BAD_REQUEST", message: expect.any(String) },
    });
  });

  test("缺少 key 返回 500 且不构造流", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const response = await generatePOST(request(validBody));
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe("MISSING_API_KEY");
    expect(createHookStreamMock).not.toHaveBeenCalled();
  });

  test("成功时返回 NDJSON 流", async () => {
    const response = await generatePOST(request(validBody));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("x-ndjson");
    const text = await response.text();
    expect(text.split("\n")[0]).toContain('"type":"start"');
    expect(createHookStreamMock).toHaveBeenCalledWith({
      brief: validBody,
    });
  });
});

describe("POST /api/hooks/regenerate", () => {
  const regenBody = {
    ...validBody,
    styleId: "contrarian",
    avoid: ["existing hook"],
  };

  test("成功返回单卡", async () => {
    generateOneMock.mockResolvedValueOnce(card);
    const response = await regeneratePOST(request(regenBody));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ card });
    expect(generateOneMock).toHaveBeenCalledWith({
      ...validBody,
      styleId: "contrarian",
      avoid: ["existing hook"],
    });
  });

  test.each([
    ["INVALID_API_KEY", 401],
    ["RATE_LIMITED", 429],
    ["TIMEOUT", 504],
    ["MODEL_ERROR", 502],
    ["INVALID_OUTPUT", 502],
  ] as const)("%s 映射为 %i", async (code, status) => {
    generateOneMock.mockRejectedValueOnce(new CardGenerationError(code, "x"));
    const response = await regeneratePOST(request(regenBody));
    expect(response.status).toBe(status);
    expect((await response.json()).error.code).toBe(code);
  });

  test("缺少 key 返回 500", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const response = await regeneratePOST(request(regenBody));
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe("MISSING_API_KEY");
  });
});
