import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { StorageProvider } from "@/components/storage-provider";
import { ToastProvider } from "@/components/toast-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI HookLab — 一次生成 10 个爆款开头",
  description:
    "输入主题，选择平台和内容类型，一次得到 10 条不同风格的爆款开头 hook。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <ToastProvider>
          <StorageProvider>
            <AppShell>{children}</AppShell>
          </StorageProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
