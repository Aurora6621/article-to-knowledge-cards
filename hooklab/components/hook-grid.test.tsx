import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import type { GenerationState, Slot } from "@/lib/reducer";
import type { HookCard } from "@/lib/types";
import { HookGrid } from "./hook-grid";

const brief = {
  topic: "如何早起",
  platform: "xiaohongshu",
  contentType: "video",
  language: "zh",
} as const;

function card(overrides: Partial<HookCard> = {}): HookCard {
  return {
    id: overrides.id ?? "c1",
    styleId: "contrarian",
    styleName: "反常识",
    text: overrides.text ?? "hook",
    score: overrides.score ?? 80,
    reason: "reason",
    language: "zh",
    platform: "xiaohongshu",
    contentType: "video",
    topic: "如何早起",
    createdAt: 1,
    ...overrides,
  };
}

function pendingSlots(): Slot[] {
  return Array.from({ length: 10 }, () => ({ status: "pending" }));
}

function stateWith(slots: Slot[], phase: GenerationState["phase"]): GenerationState {
  return { phase, generationId: "g1", brief, slots };
}

describe("HookGrid", () => {
  test("idle 不渲染", () => {
    const { container } = render(
      <HookGrid
        state={stateWith([], "idle")}
        favorites={[]}
        onToggleFavorite={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  test("生成中显示进度、卡片、失败与骨架", () => {
    const onRegenerate = vi.fn();
    const slots = pendingSlots();
    slots[0] = { status: "card", card: card(), regenerating: false };
    slots[1] = {
      status: "error",
      code: "TIMEOUT",
      message: "请求超时",
      regenerating: false,
    };

    render(
      <HookGrid
        state={stateWith(slots, "generating")}
        favorites={[]}
        onToggleFavorite={vi.fn()}
        onRegenerate={onRegenerate}
      />,
    );

    expect(screen.getByText("已生成 1/10")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("请求超时")).toBeInTheDocument();
    expect(screen.getAllByLabelText(/条生成中/)).toHaveLength(8);

    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(onRegenerate).toHaveBeenCalledWith(1);
  });

  test("收藏状态从 favorites 传入", () => {
    const slots = pendingSlots();
    const hook = card();
    slots[0] = { status: "card", card: hook, regenerating: false };

    render(
      <HookGrid
        state={stateWith(slots, "done")}
        favorites={[hook]}
        onToggleFavorite={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "收藏" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("完成后按分数排序，同分保持原序", () => {
    const slots = pendingSlots();
    slots[0] = {
      status: "card",
      card: card({ id: "low", text: "低分", score: 60 }),
      regenerating: false,
    };
    slots[1] = {
      status: "card",
      card: card({ id: "high", text: "高分", score: 90 }),
      regenerating: false,
    };
    slots[2] = {
      status: "card",
      card: card({ id: "tie", text: "同分", score: 60 }),
      regenerating: false,
    };

    render(
      <HookGrid
        state={stateWith(slots, "done")}
        favorites={[]}
        onToggleFavorite={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    const sort = screen.getByRole("button", { name: "按评分排序" });
    expect(sort).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(sort);

    const articles = screen.getAllByRole("article");
    expect(articles[0]).toHaveTextContent("高分");
    expect(articles[1]).toHaveTextContent("低分");
    expect(articles[2]).toHaveTextContent("同分");
  });
});
