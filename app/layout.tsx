import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeepfakePaperScout",
  description: "深度伪造检测文献相关性判断 Agent",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
