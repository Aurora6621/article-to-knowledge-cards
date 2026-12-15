import { render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AppShell } from "./app-shell";

vi.mock("next/navigation", () => ({ usePathname: () => "/favorites" }));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

test("当前页的导航链接带 aria-current", () => {
  render(
    <AppShell>
      <div>content</div>
    </AppShell>,
  );

  const headerNav = screen.getByRole("navigation", { name: "主导航" });
  expect(
    within(headerNav).getByRole("link", { name: "收藏" }),
  ).toHaveAttribute("aria-current", "page");
  expect(
    within(headerNav).getByRole("link", { name: "生成台" }),
  ).not.toHaveAttribute("aria-current");

  const bottomNav = screen.getByRole("navigation", { name: "底部导航" });
  expect(
    within(bottomNav).getByRole("link", { name: "收藏" }),
  ).toHaveAttribute("aria-current", "page");
});
