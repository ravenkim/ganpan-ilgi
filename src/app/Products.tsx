import Link from "next/link";
import { daysOf, fullGram } from "@/lib/dose";
import { productLink } from "@/lib/questions";
import type { Week } from "@/lib/week";
import { MyDays } from "./MyDays";

/** 이번 주 AI 답에 나온 제품. 순위가 아니라 가나다순이다. change면 날수 대신 지난주와 달라진 답 수를 적는다. */
export function Products({ list, change }: { list: Week["products"]; change?: boolean }) {
  return (
    <ul className="products">
      {list.map((p) => (
        <li key={p.slug}>
          <Link href={`/p/${encodeURIComponent(p.slug)}`} prefetch={false}>
            {p.name}
          </Link>
          <span>
            {p.spf ? `SPF ${p.spf >= 50 ? "50+" : p.spf}` : "SPF는 답에 없음"}
            {p.ml && ` · ${p.ml}${p.form === "cream" ? "ml" : "g"}`} · AI{"\u00a0"}{p.ais.length}곳{p.fresh && !change && " · 지난주에는 없던 제품"}
          </span>
          {change ? (
            <span className="big">
              이번 주 답 <strong>{p.told}편</strong> {p.before != null && `지난주 ${p.before}편`}
            </span>
          ) : p.form !== "cream" ? (
            <span>{p.form === "stick" ? "짜지 않고 문질러 바르는 제품" : "짜서 쓰지 않아 크기로 잴 수 없는 제품"}</span>
          ) : p.ml ? (
            <span className="big">
              정량이면 <strong>{daysOf(p.ml, fullGram("여성"))}일</strong> <MyDays ml={p.ml} />
            </span>
          ) : (
            <span>용량은 답에 없음</span>
          )}
          <a href={productLink(p.slug)} target="_blank" rel="noreferrer" aria-label={`${p.name}, GenRank.com 답 ${p.told}편 원문`}>
            GenRank.com 답 {p.told}편 원문
          </a>
        </li>
      ))}
    </ul>
  );
}
