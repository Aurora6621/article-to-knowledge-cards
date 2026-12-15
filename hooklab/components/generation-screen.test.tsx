import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { HookCard, StreamEvent } from "@/lib/types";
import { STYLES } from "@/lib/styles";
import { GenerationScreen } from "./generation-screen";
import { StorageProvider } from "./storage-provider";
import { ToastProvider } from "./toast-provider";

const encoder = new TextEncoder();

const card: HookCard = {
  id: "card-0",
  styleId: STYLES[0].id,
  styleName: STYLES[0].name,
  text: "都说早起靠意志力，其实是你睡前做错了一件事",
  score: 88,
  reason: "颠覆共识，直接给原因",
  language: "zh",
  platform: "xiaohongshu",
  contentType: "video",
  topic: "如何早起",
  createdAt: 1,
};

function streamOf(events: StreamEvent[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const event of events) {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      }
      controller.close();
    },
  });
}

function renderScreen() {
  return render(
    <ToastProvider>
      <StorageProvider>
        <GenerationScreen />
      </StorageProvider>
    </ToastProvider>,
  );
}

async function submit(topic = "如何早起") {
  fireEvent.change(screen.getByLabelText("主题"), {
    target: { value: topic },
  });
  fireEvent.click(screen.getByRole("button", { name: "生成 10 个开头" }));
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  window.localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("缺 key 时显示配置步骤", async () => {
  fetchMock.mockResolvedValueOnce({
    ok: false,
    json: async () => ({
      error: { code: "MISSING_API_KEY", message: "无 key" },
    }),
  });

  renderScreen();
  await submit();

  expect(
    await screen.findByText("还没有配置 ANTHROPIC_API_KEY"),
  ).toBeInTheDocument();
  expect(screen.getByText(/\.env\.local/)).toBeInTheDocument();
  expect(screen.getByText(/Vercel/)).toBeInTheDocument();
});

test("成功时渲染 hook 卡片", async () => {
  fetchMock.mockResolvedValueOnce({
    ok: true,
    body: streamOf([
      { type: "start", generationId: "g1", total: 10 },
      { type: "card", index: 0, card },
      { type: "done", ok: 1, failed: 9 },
    ]),
  });

  renderScreen();
  await submit();

  expect(await screen.findByText(card.text)).toBeInTheDocument();
  expect(screen.getByText("已生成 1/10")).toBeInTheDocument();
});

test("收藏后写入 localStorage", async () => {
  fetchMock.mockResolvedValueOnce({
    ok: true,
    body: streamOf([
      { type: "start", generationId: "g1", total: 10 },
      { type: "card", index: 0, card },
      { type: "done", ok: 1, failed: 9 },
    ]),
  });

  renderScreen();
  await submit();
  await screen.findByText(card.text);

  fireEvent.click(screen.getByRole("button", { name: "收藏" }));

  await waitFor(() => {
    expect(window.localStorage.getItem("hooklab:v1")).toContain("card-0");
  });
});
