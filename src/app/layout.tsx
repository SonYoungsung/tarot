import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "규은 타로 · GYUEUN TOROT",
  description: "함께 보는 실시간 타로 리딩",
};

export const viewport: Viewport = {
  themeColor: "#efefdb",
  width: "device-width",
  initialScale: 1,
  // 메신저 인앱브라우저의 노치/홈바까지 채우고, 접근성 위해 확대는 허용
  viewportFit: "cover",
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
