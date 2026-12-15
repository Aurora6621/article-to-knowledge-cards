import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider, useToast } from "./toast-provider";

function Trigger() {
  const toast = useToast();
  return <button onClick={() => toast("已复制")}>toast</button>;
}

afterEach(() => {
  vi.useRealTimers();
});

test("显示消息并在 2 秒后消失", () => {
  vi.useFakeTimers();

  render(
    <ToastProvider>
      <Trigger />
    </ToastProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "toast" }));
  expect(screen.getByRole("status")).toHaveTextContent("已复制");

  act(() => {
    vi.advanceTimersByTime(2000);
  });

  expect(screen.queryByRole("status")).toBeNull();
});
