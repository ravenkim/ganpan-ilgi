import Link from "next/link";
import { daysOf, fullGram } from "@/lib/dose";
import { productLink } from "@/lib/questions";
import type { Week } from "@/lib/week";
import { MyDays } from "./MyDays";

/** 이번 주 AI 답에 나온 제품. 순위가 아니라 가나다순이다. */
export function Products({ list }: { list: Week["products"] }) {
  return (
    <ul className="products">
      {list.map((p) => (
        <li key={p.slug}>
          <Link href={`/p/${encodeURIComponent(p.slug)}`} prefetch={false}>
            {p.name}
          </Link>
          <span>
            {p.spf ? `SPF ${p.spf >= 50 ? "50+" : p.spf}` : "SPF는 답에 없음"}
            {p.ml && ` · ${p.ml}${p.form === "cream" ? "ml" : "g"}`} · AI {p.ais.length}곳{p.fresh && " · 이번 주에 처음 나옴"}
          </span>
          {p.form !== "cream" ? (
            <span>{p.form === "stick" ? "짜지 않고 문질러 바르는 제품" : "짜서 쓰지 않아 크기로 잴 수 없는 제품"}</span>
          ) : p.ml ? (
            <span className="big">
              정량이면 <strong>{daysOf(p.ml, fullGram("여성"))}일</strong> <MyDays ml={p.ml} />
            </span>
          ) : (
            <span>용량은 답에 없음</span>
          )}
          <a href={productLink(p.slug)} target="_blank" rel="noreferrer" aria-label={`${p.name}, GenRank.com에서 보기`}>
            GenRank.com에서 보기
          </a>
        </li>
      ))}
    </ul>
  );
}
