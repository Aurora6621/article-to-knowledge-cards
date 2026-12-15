import { describe, expect, test } from "vitest";
import { parseNdjsonStream } from "./stream";
import type { StreamEvent } from "./types";

function streamFrom(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>): Promise<StreamEvent[]> {
  const events: StreamEvent[] = [];
  for await (const event of parseNdjsonStream(stream)) events.push(event);
  return events;
}

describe("parseNdjsonStream", () => {
  test("一行跨 chunk 时仍能解析三条事件", async () => {
    const events = await collect(
      streamFrom([
        '{"type":"start","generationId":"g1","total":10}\n{"type":"do',
        'ne","ok":1,"failed":0}\n{"type":"error","index":2,"code":"X","message":"m"}\n',
      ]),
    );
    expect(events).toEqual([
      { type: "start", generationId: "g1", total: 10 },
      { type: "done", ok: 1, failed: 0 },
      { type: "error", index: 2, code: "X", message: "m" },
    ]);
  });

  test("兼容 CRLF 与末尾无换行", async () => {
    const events = await collect(
      streamFrom(['{"type":"start","generationId":"g1","total":10}\r\n', '{"type":"done","ok":1,"failed":0}']),
    );
    expect(events).toHaveLength(2);
    expect(events[1].type).toBe("done");
  });

  test("跳过坏行与未知事件", async () => {
    const events = await collect(
      streamFrom([
        '{bad json}\n{"type":"mystery","x":1}\n\n{"type":"done","ok":0,"failed":10}\n',
      ]),
    );
    expect(events).toEqual([{ type: "done", ok: 0, failed: 10 }]);
  });
});
