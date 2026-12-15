import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { StorageProvider, useStored } from "./storage-provider";
import { toggleFavorite } from "@/lib/storage";
import type { HookCard } from "@/lib/types";

const card: HookCard = {
  id: "card-1",
  styleId: "contrarian",
  styleName: "反常识",
  text: "都说早起靠意志力",
  score: 88,
  reason: "有反差",
  language: "zh",
  platform: "xiaohongshu",
  contentType: "video",
  topic: "早起",
  createdAt: 1,
};

function Probe() {
  const { ready, state, update, error } = useStored();
  return (
    <div>
      <span data-testid="ready">{ready ? "ready" : "loading"}</span>
      <span data-testid="count">{state.favorites.length}</span>
      <span data-testid="error">{error ?? ""}</span>
      <button onClick={() => update((s) => toggleFavorite(s, card))}>add</button>
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("挂载后读取存储，更新后写回", async () => {
  render(
    <StorageProvider>
      <Probe />
    </StorageProvider>,
  );

  await waitFor(() => {
    expect(screen.getByTestId("ready")).toHaveTextContent("ready");
  });

  fireEvent.click(screen.getByRole("button", { name: "add" }));

  expect(screen.getByTestId("count")).toHaveTextContent("1");
  await waitFor(() => {
    expect(window.localStorage.getItem("hooklab:v1")).toContain("card-1");
  });
});

test("写入失败时提示错误但保留内存状态", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });

  render(
    <StorageProvider>
      <Probe />
    </StorageProvider>,
  );

  await waitFor(() => {
    expect(screen.getByTestId("ready")).toHaveTextContent("ready");
  });

  fireEvent.click(screen.getByRole("button", { name: "add" }));

  expect(screen.getByTestId("count")).toHaveTextContent("1");
  expect(screen.getByTestId("error").textContent).not.toBe("");
  expect(screen.getByRole("status")).toHaveTextContent("本地存储");
});

test("localStorage 访问被禁用时仍可用并提示", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get() {
      throw new DOMException("denied", "SecurityError");
    },
  });

  try {
    render(
      <StorageProvider>
        <Probe />
      </StorageProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("ready")).toHaveTextContent("ready");
    });

    fireEvent.click(screen.getByRole("button", { name: "add" }));

    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(screen.getByTestId("error").textContent).not.toBe("");
  } finally {
    if (descriptor) Object.defineProperty(window, "localStorage", descriptor);
  }
});
