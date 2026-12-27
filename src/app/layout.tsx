import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { REPO, SITE } from "@/lib/site";
import { Mornings } from "./Mornings";
import "./globals.css";
import "./phone.css";
import "./wide.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "오백원어치 | 선크림은 짜는 만큼만 SPF입니다", template: "%s | 오백원어치" },
  description: "평소 얼굴에 바르는 만큼 선크림을 화면에 실물 크기로 짜 보세요. 통에 적힌 SPF 50이 내가 짠 양의 SPF로 바뀝니다.",
  openGraph: { siteName: "오백원어치", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffd400" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header>
          <Link href="/" prefetch={false} className="brand">
            오백원어치
          </Link>
          <Mornings />
          <nav>
            <Link href="/#tube" prefetch={false}>내 통</Link>
            <Link href="/#products" prefetch={false}>제품</Link>
            <Link href="/#how" prefetch={false}>계산법</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          <p className="mark">통에 적힌 SPF는 500원 동전만큼 짠 사람의 것입니다.</p>
          <nav>
            <Link href="/#ai" prefetch={false}>AI 답</Link>
            <Link href="/#tube" prefetch={false}>쓰던 통</Link>
            <Link href="/#products" prefetch={false}>제품</Link>
            <Link href="/#questions" prefetch={false}>질문</Link>
            <Link href="/#how" prefetch={false}>계산법</Link>
          </nav>
          <p>
            AI 답 출처:{" "}
            <a href="https://www.genrank.com/ko-kr/c/products-beauty-suncare" target="_blank" rel="noreferrer">
              GenRank.com
            </a>
            . 손바닥은 만든 그림이고 특정한 사람이 아닙니다. 의료 조언이 아니며, 피부 질환이 있으면 의사와 상의하세요.
          </p>
          {REPO && (
            <p>
              틀린 내용은{" "}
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
