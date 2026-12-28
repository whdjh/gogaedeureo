import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gogaedeureo-pi.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "고개 들어 — 내 목 각도와 책상 높이로 다시 고르는 AI 추천 모니터암·독서대·모니터",
    template: "%s | 고개 들어",
  },
  description:
    "전면 카메라로 지금 내 목 꺾임 각도와 경추 하중(kg)을 재고, 책상 높이와 모니터 크기에 맞춰 AI가 추천한 모니터암·독서대·모니터·의자를 가성비와 내하중 기준으로 다시 고릅니다.",
  openGraph: {
    title: "고개 들어 — AI가 권한 모니터암·독서대, 내 목을 몇 도 펴줄까",
    description:
      "카메라로 잰 내 목 각도·경추 하중(kg)과 책상 높이를 대조해, AI 답변이 빠뜨린 눈높이·내하중·가성비 조합을 찾아줍니다.",
    type: "website",
    locale: "ko_KR",
    siteName: "고개 들어",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "고개 들어 — 내 목 각도와 책상 높이로 고르는 AI 추천 데스크 용품" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "고개 들어 — 내 목 각도와 책상 높이로 다시 고르는 AI 추천 데스크 용품",
    description: "전면 카메라로 내 목 각도(°)와 하중(kg)을 재고, GenRank.com AI 추천 제품의 실제 높이·내하중·가성비를 대조합니다.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f5f7",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
