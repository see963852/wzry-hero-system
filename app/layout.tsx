import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "王者榮耀陣容智能克制推薦系統",
  description: "基於英雄機制、版本強度與派生對位矩陣的五位置陣容推薦 MVP。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
