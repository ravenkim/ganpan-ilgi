import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AS_OF } from "@/lib/regions";
import { REPO, SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "간판 읽기 | ‘피부과의원’과 ‘의원’은 다릅니다",
  description: "AI가 알려 준 피부과에 전화하기 전에, 간판 이름으로 피부과 전문의가 연 곳인지 읽고 물어볼 말을 정합니다.",
  openGraph: { siteName: "간판 읽기", locale: "ko_KR", type: "website", images: [{ url: "/og.png", width: 1200, height: 630, alt: "초록 간판 ○○피부과의원과 흰 간판 ○○의원" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#07122b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="bar">
          <Link href="/" className="brand">
            간판 읽기
          </Link>
          <nav>
            <Link href="/#signs">세 가지 간판</Link>
            <Link href="/#regions">우리 동네</Link>
            <Link href="#rules">법 조항</Link>
          </nav>
        </header>
        <main>{children}</main>
        <img className="street" src="/art/street.webp" width={2352} height={806} loading="lazy" alt="밤거리에 늘어선 빈 간판들" />
        <footer>
          <p className="mark" aria-hidden="true">
            <span>간</span>
            <span>판</span>
            <span>읽</span>
            <span>기</span>
          </p>
          <p>
            출처:{" "}
            <a href="https://www.genrank.com" target="_blank" rel="noreferrer">
              GenRank.com
            </a>{" "}
            (AI 답) ·{" "}
            <a href="https://www.data.go.kr/data/15051059/fileData.do" target="_blank" rel="noreferrer">
              건강보험심사평가원 전국 병의원 및 약국 현황
            </a>{" "}
            {AS_OF}, 공공누리 제1유형
          </p>
          <p>벽과 불빛은 만든 그림입니다. 간판은 이름만 보고 그려서 실제 모양과 다릅니다. 병원을 추천하거나 진료 수준을 판단하지 않습니다. 증상은 의사와 상의하세요.</p>
          {REPO && (
            <p>
              틀린 내용이 있으면{" "}
              <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">
                여기에 알려 주세요
              </a>
              .
            </p>
          )}
        </footer>
      </body>
    </html>
  );
}
