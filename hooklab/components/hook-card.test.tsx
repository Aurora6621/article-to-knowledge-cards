import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { HookCard as HookCardType } from "@/lib/types";
import { CopyButton } from "./copy-button";
import { ErrorCard } from "./error-card";
import { HookCard } from "./hook-card";
import { SkeletonCard } from "./skeleton-card";

const card: HookCardType = {
  id: "c1",
  styleId: "contrarian",
  styleName: "反常识",
  text: "都说早起靠意志力，其实是你睡前做错了一件事",
  score: 88,
  reason: "颠覆共识，直接给原因",
  language: "zh",
  platform: "xiaohongshu",
  contentType: "video",
  topic: "如何早起",
  createdAt: 1,
};

const writeText = vi.fn().mockResolvedValue(undefined);

beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

describe("HookCard", () => {
  test("渲染文案、风格与评分", () => {
    render(
      <HookCard
        index={0}
        card={card}
        isFavorite={false}
        regenerating={false}
        onToggleFavorite={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.getByText(card.text)).toBeInTheDocument();
    expect(screen.getByText("反常识")).toBeInTheDocument();
    expect(screen.getByText(card.reason)).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "点击欲预估" })).toHaveAttribute(
      "aria-valuenow",
      "88",
    );
  });

  test("收藏与换写法触发回调", () => {
    const onToggleFavorite = vi.fn();
    const onRegenerate = vi.fn();
    render(
      <HookCard
        index={0}
        card={card}
        isFavorite={false}
        regenerating={false}
        onToggleFavorite={onToggleFavorite}
        onRegenerate={onRegenerate}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "收藏" }));
    fireEvent.click(screen.getByRole("button", { name: "换个写法" }));

    expect(onToggleFavorite).toHaveBeenCalledTimes(1);
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  test("重写中禁用按钮", () => {
    const onRegenerate = vi.fn();
    render(
      <HookCard
        index={0}
        card={card}
        isFavorite
        regenerating
        onToggleFavorite={vi.fn()}
        onRegenerate={onRegenerate}
      />,
    );

    const button = screen.getByRole("button", { name: "换个写法" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onRegenerate).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "收藏" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("CopyButton", () => {
  test("复制文案并显示已复制", async () => {
    render(<CopyButton text="复制我" />);
    fireEvent.click(screen.getByRole("button", { name: "复制" }));

    expect(writeText).toHaveBeenCalledWith("复制我");
    expect(
      await screen.findByRole("button", { name: "已复制" }),
    ).toBeInTheDocument();
  });
});

describe("ErrorCard", () => {
  test("点重试触发回调", () => {
    const onRetry = vi.fn();
    render(
      <ErrorCard
        index={2}
        message="请求超时"
        regenerating={false}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText("请求超时")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("SkeletonCard", () => {
  test("标记为加载中", () => {
    render(<SkeletonCard index={3} />);
    expect(screen.getByLabelText("第 4 条生成中")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});
