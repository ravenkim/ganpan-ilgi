import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { daysOf, fullGram, spfAt, spfLabel, spfText } from "@/lib/dose";
import { QUESTIONS, productLink, questionLink } from "@/lib/questions";
import { STICK_PART } from "@/lib/sources";
import { tryWeek, weekLabel } from "@/lib/week";
import { MyDays } from "@/app/MyDays";
import { Failed } from "@/app/Notice";
import { Squeeze } from "@/app/Squeeze";

export const dynamic = "force-dynamic"; // 답은 genrank.ts가 주 단위로 저장해 두므로 열 때마다 부르지 않는다
type Props = { params: Promise<{ slug: string }> };

async function open(params: Props["params"]) {
  const slug = decodeURIComponent((await params).slug);
  const { data, why } = await tryWeek();
  return { slug, why, week: data?.week, said: data?.said.filter((s) => s.names.some((n) => n.slug === slug)) ?? [], product: data?.products.find((p) => p.slug === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product: p } = await open(params);
  if (!p) return { title: "선크림 짜 보기", robots: { index: false } };
  const cream = p.form === "cream";
  return {
    title: `${p.name}, ${cream ? (p.spf ? `얼마나 짜야 SPF ${spfLabel(p.spf)}일까` : "얼마나 짜야 할까") : p.form === "stick" ? "문지르면 SPF가 얼마나 남을까" : "AI가 뭐라고 했나"}`,
    description: `${p.name}: ${cream ? "평소만큼 화면에 실물 크기로 짜 보면 남는 SPF가 나옵니다." : "이번 주 이 제품을 권한 AI와 질문을 봅니다."}${p.ml && cream ? ` ${p.ml}ml 한 통은 정량이면 ${daysOf(p.ml, fullGram("여성"))}일입니다.` : ""}`,
    alternates: { canonical: `/p/${encodeURIComponent(p.slug)}` },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug, product: p, said, week, why } = await open(params);
  if (why)
    return (
      <>
        <Squeeze title="얼굴에 바를 만큼 선크림 짜 보세요" />
        <section className="white">
          <h2>이 제품을 불러오지 못했습니다</h2>
          <Failed why={why}>위의 짜 보기는 SPF 50, 50ml로 그대로 쓸 수 있습니다.</Failed>
        </section>
      </>
    );
  if (!p) notFound();
  const label = p.spf ?? 50;

  return (
    <>
      {p.form === "other" ? (
        <section className="yellow stick">
          <h1>{p.name}</h1>
          <p className="answer">짜서 쓰지 않아 크기로 잴 수 없습니다</p>
          <p className="lead">뿌리거나 찍어 바르는 제품은 한 번에 얼마나 묻는지 잰 자료를 찾지 못해 SPF를 어림하지 않습니다.</p>
          <Link className="main" href="/" prefetch={false}>
            크림이라면 얼마나 짜는지 재기
          </Link>
        </section>
      ) : p.form === "stick" ? (
        <section className="yellow stick">
          <h1>{p.name}</h1>
          <p className="answer">평소대로 문지르면 SPF {spfText(spfAt(label, STICK_PART))}</p>
          <p className="lead">
            짜서 쓰는 제품이 아니라 크기로 잴 수 없습니다. 52명이 스틱을 평소대로 바른 실험에서 피부에 남은 양은 1㎠에 0.35mg으로, SPF를 잴 때(2mg)의 6분의 1쯤이었습니다. 같은 자리를 여러 번 겹쳐 문질러야 합니다.{" "}
            <a href="https://doi.org/10.1111/phpp.12171" target="_blank" rel="noreferrer">
              Novick 외, 2015
            </a>
          </p>
          <Link className="main" href="/" prefetch={false}>
            크림이라면 얼마나 짜는지 재기
          </Link>
        </section>
      ) : (
        <Squeeze title="이 선크림을 바르는 만큼 짜 보세요" week={weekLabel(week!).slice(6)} item={{ slug: p.slug, name: p.name, ml: p.ml ?? 50, guess: !p.ml, spf: p.spf, told: p.told, dosed: p.dosed, before: p.before }} />
      )}

      <section className="white">
        <h2>{p.form !== "cream" ? "이번 주 AI가 한 말" : p.name}</h2>
        <p className="lead">
          {weekLabel(week!)} AI 답 {p.told}편에 나왔고, 그 가운데 얼굴에 바를 양을 말한 답은 {p.dosed}편입니다.{" "}
          {p.spf || p.form === "other" ? "" : "답에 SPF가 적혀 있지 않아 50으로 놓고 셉니다. 통에 적힌 값을 확인하세요. "}
          {p.form === "cream" && (p.ml ? `${p.ml}ml 한 통은 정량을 하루 한 번 바르면 ${daysOf(p.ml, fullGram("남성"))}~${daysOf(p.ml, fullGram("여성"))}일입니다. ` : "답에 용량이 적혀 있지 않아 50ml로 셉니다. ")}
          {p.ml && p.form === "cream" && <MyDays ml={p.ml} end="." />}{p.form === "cream" && " 어느 제품이든 덜 짜면 똑같이 줄어듭니다."}
        </p>
        <ul className="asks">
          {QUESTIONS.filter((q) => p.asked.includes(q.slug)).map((q) => (
            <li key={q.slug}>
              <Link href={`/q/${q.slug}`} prefetch={false}>
                {q.text}
              </Link>
              <span>
                답한 AI: {[...new Set(said.filter((s) => s.slug === q.slug).map((s) => s.ai))].join(", ")}.{" "}
                <a href={questionLink(q.slug)} target="_blank" rel="noreferrer">
                  GenRank.com 답 원문
                </a>
              </span>
            </li>
          ))}
        </ul>
        <p>
          <a href={productLink(p.slug)} target="_blank" rel="noreferrer">
            GenRank.com에서 이 제품 보기
          </a>
        </p>
      </section>
    </>
  );
}
