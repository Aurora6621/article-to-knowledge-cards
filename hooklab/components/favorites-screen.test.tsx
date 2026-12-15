import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import type { HookCard, StoredState } from "@/lib/types";
import { FavoritesScreen } from "./favorites-screen";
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
  platform: "xiaohongshu",
  contentType: "video",
  topic: "早起",
  createdAt: 1,
};

const cardB: HookCard = {
  id: "b",
  styleId: "story",
  styleName: "故事自曝",
  text: "我用 90 天把 B 站粉丝做到 10 万",
  score: 76,
  reason: "有结果",
  language: "zh",
  platform: "bilibili",
  contentType: "video",
  topic: "涨粉",
  createdAt: 2,
};

function seed(favorites: HookCard[]) {
  const state: StoredState = {
    version: 1,
    generations: [],
    favorites,
  };
  window.localStorage.setItem("hooklab:v1", JSON.stringify(state));
}

function renderScreen() {
  return render(
    <ToastProvider>
      <StorageProvider>
        <FavoritesScreen />
      </StorageProvider>
    </ToastProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

test("按文案搜索只保留匹配项", async () => {
  seed([cardA, cardB]);
  renderScreen();

  await screen.findByText(cardA.text);
  fireEvent.change(screen.getByLabelText("搜索收藏"), {
    target: { value: "早起" },
  });

  expect(screen.getByText(cardA.text)).toBeInTheDocument();
  expect(screen.queryByText(cardB.text)).toBeNull();
});

test("按平台筛选", async () => {
  seed([cardA, cardB]);
  renderScreen();

  await screen.findByText(cardA.text);
  fireEvent.change(screen.getByLabelText("按平台筛选"), {
    target: { value: "bilibili" },
  });

  expect(screen.queryByText(cardA.text)).toBeNull();
  expect(screen.getByText(cardB.text)).toBeInTheDocument();
});

test("删除收藏后从存储中消失", async () => {
  seed([cardA, cardB]);
  renderScreen();

  await screen.findByText(cardA.text);
  const item = screen.getByText(cardA.text).closest("article");
  expect(item).not.toBeNull();
  fireEvent.click(within(item as HTMLElement).getByRole("button", { name: "删除收藏" }));

  await waitFor(() => {
    const stored = JSON.parse(
      window.localStorage.getItem("hooklab:v1") ?? "{}",
    ) as StoredState;
    expect(stored.favorites.map((favorite) => favorite.id)).toEqual(["b"]);
  });
  expect(screen.queryByText(cardA.text)).toBeNull();
});

test("没有收藏时显示空状态", async () => {
  seed([]);
  renderScreen();
  expect(await screen.findByText("还没有收藏")).toBeInTheDocument();
});
