// AI 답을 그대로 보여 줄 수 없는 세 경우에 화면에 나오는 말: 느림, 빈 답, 받지 못함.
import type { ReactNode } from "react";
import { CATEGORY_LINK } from "@/lib/questions";
import { dayOf, nextWeek, weekLabel } from "@/lib/week";
import { Retry } from "./Retry";

/** 느릴 때. 제품과 질문 화면을 처음 여는 동안 보인다(각 폴더의 loading.tsx) */
export default function Slow() {
  return (
    <section className="yellow problem" role="status">
      <p className="answer">이번 주 AI 답을 읽는 중입니다</p>
      <p className="lead">처음 여는 제품은 몇 초 걸립니다. 15초가 넘으면 이유를 알려 드립니다.</p>
    </section>
  );
}

/** 답은 받았는데 비어 있을 때. what = 무엇이 없는지 */
export function Empty({ week, what, children }: { week: string; what: string; children?: ReactNode }) {
  return (
    <p className="lead" role="status">
      {weekLabel(week)}에는 {what} 없습니다. {children} 다음 측정은 {dayOf(nextWeek(week))} 일요일입니다.
    </p>
  );
}

/** 답을 받지 못했을 때. why = 까닭(src/lib/week.ts의 WHY), children = 그래도 할 수 있는 일 */
export function Failed({ why, children }: { why: string; children?: ReactNode }) {
  return (
    <p className="lead" role="alert">
      {why} {children} <Retry />
    </p>
  );
}

/** 데이터 바로 아래에 붙는 한 줄: 언제 잰 어느 답인지와 그 답이 있는 GenRank.com 페이지 */
export function Source({ when, page = "선케어", href = CATEGORY_LINK }: { when: string; page?: string; href?: string }) {
  return (
    <p className="source">
      출처: <a href={href} target="_blank" rel="noreferrer">GenRank.com {page}</a>, {when}
    </p>
  );
}
