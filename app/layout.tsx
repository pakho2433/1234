import type { Metadata } from "next";
import "./globals.css";
import PwaRegister from "./PwaRegister";

export const metadata: Metadata = {
  title: "Travel Globe｜我的旅行地球儀",
  description: "把走過的世界，收藏成一顆星球。探索每一段旅程與故事。",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Travel Globe", statusBarStyle: "default" },
  icons: { icon: "/travel-globe-icon.svg", apple: "/apple-touch-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant">
      <body><PwaRegister />{children}</body>
    </html>
  );
}
