import Link from "next/link";
import { countAll } from "@/lib/count";
import { CATEGORY_LINK } from "@/lib/questions";
import { tryWeek, weekLabel } from "@/lib/week";
import { Quotes } from "@/app/Quotes";

export const revalidate = 3600;

export async function generateMetadata() {
  const all = countAll((await tryWeek(true)).data?.rows);
  return {
    title: `선크림 양을 말한 AI 답 ${all.doses.length}편, 문장 그대로`,
    description: `GenRank.com이 ${all.weeks}주 동안 받은 선크림 답 ${all.answers}편에서 바를 양을 말한 문장을 모두 옮겼습니다. 크기로 말한 답 ${all.doses.length}편, ‘충분히’라고만 한 답 ${all.vague.length}편입니다.`,
    alternates: { canonical: "/ai" },
  };
}

/** 바르는 양에 대해 AI가 한 말 모두. 첫 화면에는 몇 문장만 있고 나머지는 여기에 있다. */
export default async function SaidPage() {
  const all = countAll((await tryWeek(true)).data?.rows);
  return (
    <section className="night ask">
      <h1>AI는 선크림을 얼마나 바르라고 했나</h1>
      <p className="lead">
        {weekLabel(all.from)}부터 {weekLabel(all.to)}까지 AI 답 {all.answers}편에서 바를 양을 말한 문장을 그대로 옮겼습니다. 문장 아래를 누르면 원문이 열립니다. 출처:{" "}
        <a href={CATEGORY_LINK} target="_blank" rel="noreferrer">
          GenRank.com 선케어
        </a>
      </p>
      <div className="quotes">
        <h2>SPF가 양에 달렸다고 한 {all.label.length}편</h2>
        <Quotes list={all.label} />
      </div>
      <div className="quotes">
        <h2>얼마인지 말한 {all.doses.length}편</h2>
        <Quotes list={all.doses} />
      </div>
      <div className="quotes">
        <h2>‘충분히’라고만 한 {all.vague.length}편</h2>
        <Quotes list={all.vague} />
      </div>
      <Link className="main" href="/" prefetch={false}>
        얼마나 짜는지 재 보기
      </Link>
    </section>
  );
}
