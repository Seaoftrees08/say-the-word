import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Say the Word | AI説得協力ゲーム",
  description:
    "3〜6人のプレイヤーが協力して、敵AIに秘密の言葉を言わせるリアルタイム協力ゲーム。Discord等で音声通話をしながら遊ぼう！",
  keywords: ["ゲーム", "AI", "協力", "パーティーゲーム", "ブラウザゲーム"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
