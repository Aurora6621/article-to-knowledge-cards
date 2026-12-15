import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import type { Generation, HookCard, StoredState } from "@/lib/types";
import { HistoryScreen } from "./history-screen";
import { StorageProvider } from "./storage-provider";
import { ToastProvider } from "./toast-provider";

const cardA: HookCard = {
  id: "a",
  styleId: "contrarian",
  styleName: "反常识",
  text: "早起其实不用意志力",
  score: 88,
  reason: "有反差",
  language: "zh",
  platform: "youtube",
  contentType: "video",
  topic: "新主题",
  createdAt: 2000,
};

const cardB: HookCard = {
  id: "b",
  styleId: "story",
  styleName: "故事自曝",
  text: "旧主题的那条 hook",
  score: 70,
  reason: "有故事",
  language: "zh",
  platform: "bilibili",
  contentType: "tutorial",
  topic: "旧主题",
  createdAt: 1000,
};

const genNew: Generation = {
  id: "g-new",
  topic: "新主题",
  platform: "youtube",
  contentType: "video",
  language: "en",
  createdAt: 2000,
  completedAt: 3000,
  cards: [cardA],
  failedStyles: [],
};

const genOld: Generation = {
  id: "g-old",
  topic: "旧主题",
  platform: "bilibili",
  contentType: "tutorial",
  language: "zh",
  createdAt: 1000,
  cards: [cardB],
  failedStyles: ["contrarian"],
};

function seed(generations: Generation[]) {
  const state: StoredState = { version: 1, generations, favorites: [] };
  window.localStorage.setItem("hooklab:v1", JSON.stringify(state));
}

function renderScreen() {
  return render(
    <ToastProvider>
      <StorageProvider>
        <HistoryScreen />
      </StorageProvider>
    </ToastProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

test("按 createdAt 降序排列并标记未完成", async () => {
  seed([genOld, genNew]);
  renderScreen();

  await screen.findByText("新主题");
  const items = screen.getAllByTestId("history-item");
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent("新主题");
  expect(items[1]).toHaveTextContent("旧主题");
  expect(items[1]).toHaveTextContent("未完成");
  expect(items[0]).not.toHaveTextContent("未完成");
});

test("展开后显示卡片", async () => {
  seed([genOld, genNew]);
  renderScreen();

  await screen.findByText("新主题");
  const oldItem = screen.getAllByTestId("history-item")[1];
  expect(screen.queryByText(cardB.text)).toBeNull();

  fireEvent.click(within(oldItem).getByRole("button", { name: "展开" }));

  expect(screen.getByText(cardB.text)).toBeInTheDocument();
});

test("清空历史后显示空状态", async () => {
  seed([genOld, genNew]);
  renderScreen();

  await screen.findByText("新主题");
  fireEvent.click(screen.getByRole("button", { name: "清空历史" }));

  await waitFor(() => {
    const stored = JSON.parse(
      window.localStorage.getItem("hooklab:v1") ?? "{}",
    ) as StoredState;
    expect(stored.generations).toEqual([]);
  });
  expect(await screen.findByText("还没有历史")).toBeInTheDocument();
});
