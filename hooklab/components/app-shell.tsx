"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const NAV = [
  { href: "/", label: "生成台" },
  { href: "/favorites", label: "收藏" },
  { href: "/history", label: "历史" },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link
            href="/"
            className="font-mono text-sm font-semibold tracking-[0.25em]"
          >
            HOOKLAB<span className="text-accent">.</span>
          </Link>

          <nav
            aria-label="主导航"
            className="hidden items-center gap-1 sm:flex"
          >
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "rounded-full bg-ink px-4 py-1.5 text-sm text-paper"
                      : "rounded-full px-4 py-1.5 text-sm text-muted transition hover:text-ink"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-28 pt-8 sm:pb-16">
        {children}
      </main>

      <nav
        aria-label="底部导航"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur sm:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch px-4">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "flex flex-1 items-center justify-center py-3 text-sm font-medium text-accent"
                    : "flex flex-1 items-center justify-center py-3 text-sm text-muted"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
