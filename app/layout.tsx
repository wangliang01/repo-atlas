import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_SC } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { themeScript } from "@/components/theme-script";
import { buildSearchIndex } from "@/lib/search-index";
import "./globals.css";
import "./ranking-colors.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

// 中文字体只取 latin 子集 + 关掉 preload，避免把上百个 CJK 分片塞进首屏
const notoSans = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-sans",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Repo Atlas",
  description: "王亮的个人站：前端 + Node，最近在做 AI 工具。我写的仓库、我在扫的 AI 项目，和一些笔记。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // 随每页 HTML 只下发轻量骨架索引（不含长正文），打开搜索再按需拉取 /search-index.json 升级全文检索
  const searchIndex = buildSearchIndex({ includeBody: false });
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} ${notoSans.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <SiteHeader searchIndex={searchIndex} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
