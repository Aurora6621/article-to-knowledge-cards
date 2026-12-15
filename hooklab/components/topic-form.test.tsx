import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { TopicForm } from "./topic-form";

function renderForm(onSubmit = vi.fn()) {
  render(<TopicForm onSubmit={onSubmit} />);
  return onSubmit;
}

describe("TopicForm", () => {
  test("切换平台会重置语言默认值", () => {
    renderForm();
    const english = screen.getByRole("radio", { name: "English" });
    expect(english).toHaveAttribute("aria-checked", "false");

    fireEvent.click(screen.getByRole("radio", { name: "YouTube" }));

    expect(screen.getByRole("radio", { name: "English" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  test("提交回调收到完整 brief", () => {
    const onSubmit = renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "YouTube" }));
    fireEvent.change(screen.getByLabelText("主题"), {
      target: { value: " 如何早起 " },
    });
    fireEvent.click(screen.getByRole("button", { name: "生成 10 个开头" }));

    expect(onSubmit).toHaveBeenCalledWith({
      topic: "如何早起",
      platform: "youtube",
      contentType: "video",
      language: "en",
    });
  });

  test("1 个字的主题禁用提交", () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("主题"), {
      target: { value: "a" },
    });
    expect(
      screen.getByRole("button", { name: "生成 10 个开头" }),
    ).toBeDisabled();
  });

  test("Ctrl+Enter 提交", () => {
    const onSubmit = renderForm();
    const topic = screen.getByLabelText("主题");
    fireEvent.change(topic, { target: { value: "如何早起" } });
    fireEvent.keyDown(topic, { key: "Enter", ctrlKey: true });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test("展开补充信息后带入 brief", () => {
    const onSubmit = renderForm();
    fireEvent.change(screen.getByLabelText("主题"), {
      target: { value: "如何早起" },
    });
    fireEvent.click(screen.getByRole("button", { name: "补充一句（可选）" }));
    fireEvent.change(screen.getByLabelText("补充信息"), {
      target: { value: "面向上班族" },
    });
    fireEvent.click(screen.getByRole("button", { name: "生成 10 个开头" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ context: "面向上班族" }),
    );
  });
});
