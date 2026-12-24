import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { countAll } from "@/lib/count";
import { QUESTIONS, questionLink } from "@/lib/questions";
import { tryWeek, weekLabel } from "@/lib/week";
import { Products } from "@/app/Products";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return QUESTIONS.find((q) => q.slug === slug) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await find(params);
  return {
    title: `“${q.text}” AI 답에 빠진 것`,
    description: `AI에게 “${q.text}”라고 물었을 때 나온 제품의 SPF와 용량, 그리고 얼마나 발라야 그 SPF가 나오는지 알려 준 답이 몇 편인지 봅니다.`,
    alternates: { canonical: `/q/${q.slug}` },
  };
}

export default async function QuestionPage({ params }: Props) {
  const q = await find(params);
  const { data, why } = await tryWeek();
  const said = data?.said.filter((s) => s.slug === q.slug) ?? [];
  const list = data?.products.filter((p) => p.asked.includes(q.slug)) ?? [];
  const all = countAll(data?.rows);
  const past = all.doses.filter((d) => d.slug === q.slug);

  return (
    <>
      <section className="night ask">
        <h1>{q.text}</h1>
        {data && !said.length ? (
          <p className="lead" role="status">
            {weekLabel(data.week)}에는 이 질문의 AI 답이 없습니다. 아래에서 지난 답을 볼 수 있습니다.
          </p>
        ) : data ? (
          <>
            <p className="lead">
              {weekLabel(data.week)}, 같은 질문에 AI가 준 답 {said.length}편입니다. 얼굴에 바를 양을 말한 답은 {said.filter((s) => s.dose).length}편입니다. 출처:{" "}
              <a href={questionLink(q.slug)} target="_blank" rel="noreferrer">
                GenRank.com 답 원문
              </a>
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">AI</th>
                  <th scope="col">SPF</th>
                  <th scope="col">바를 양</th>
                </tr>
              </thead>
              <tbody>
                {said.map((s, i) => (
                  <tr key={i}>
                    <th scope="row">{s.ai}</th>
                    <td>{s.spf ? "있음" : "없음"}</td>
                    <td>{s.dose ? <q>{s.dose.quote}</q> : "없음"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <p className="lead" role="alert">
            {why}
          </p>
        )}
        <Link className="main" href="/" prefetch={false}>
          얼마나 짜는지 재 보기
        </Link>
      </section>

      {data && (
        <section className="white">
          <h2>{list.length ? `이 질문에 나온 선크림 ${list.length}개` : "이번 주에는 제품 이름이 나오지 않았습니다"}</h2>
          {list.length > 0 && <p className="lead">날수는 하루 한 번 얼굴에만 정량을 바를 때입니다. 순서는 가나다순입니다.</p>}
          <Products list={list} />
        </section>
      )}

      <section className="yellow">
        <h2>{past.length ? `${all.weeks}주 동안 양을 말한 답은 ${past.length}편` : `${all.weeks}주 동안 양을 말한 답은 없었습니다`}</h2>
        <ul className="sources">
          {past.map((d) => (
            <li key={d.week + d.ai}>
              <q>{d.quote}</q>{" "}
              <a href={questionLink(q.slug)} target="_blank" rel="noreferrer">
                {d.ai}, {weekLabel(d.week)}
              </a>
            </li>
          ))}
        </ul>
        <h3>다른 질문</h3>
        <ul className="asks">
          {QUESTIONS.filter((x) => x !== q).map((x) => (
            <li key={x.slug}>
              <Link href={`/q/${x.slug}`} prefetch={false}>
                {x.text}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
