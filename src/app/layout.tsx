import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { REPO, SITE } from "@/lib/site";
import { Links } from "./Links";
import { Mornings } from "./Mornings";
import "./globals.css";
import "./phone.css";
import "./wide.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "선크림 1cm는 이마에서 끝납니다 | 오백원어치", template: "%s | 오백원어치" },
  description: "평소만큼 선크림을 화면에 실물 크기로 짜서 얼굴에 문질러 보세요. 통에 적힌 SPF 50이 얼굴 어디에서 끝나는지 보입니다.",
  openGraph: { siteName: "오백원어치", locale: "ko_KR", type: "website" },
  appleWebApp: { title: "오백원어치" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f2c400", colorScheme: "only light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {["ko", "inter"].map((f) => <link key={f} rel="preload" href={`/fonts/${f}.woff2`} as="font" type="font/woff2" crossOrigin="" />)}
        <header>
          <Link href="/" prefetch={false} className="brand">
            오백원어치
          </Link>
          <Mornings />
          <Links />
        </header>
        <main>{children}</main>
        <footer>
          <p className="mark">통에 적힌 SPF는 500원 동전만큼 짠 사람의 것입니다.</p>
          <Links />
          <p>
            AI 답 출처:{" "}
            <a href="https://www.genrank.com/ko-kr/c/products-beauty-suncare" target="_blank" rel="noreferrer">
              GenRank.com
            </a>
            . 얼굴과 손바닥은 만든 그림이고 특정한 사람이 아닙니다. 의료 조언이 아니며, 피부 질환이 있으면 의사와 상의하세요.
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
        <link rel="stylesheet" href="/fonts/fonts.css" />
      </body>
    </html>
  );
}
