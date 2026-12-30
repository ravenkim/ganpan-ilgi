// 이번 주와 지난주의 답을 받아 화면에 쓸 모양으로 묶는다.
import { cache } from "react";
import { rowOf } from "./count.ts";
import { GenRankError, finishedWeeks, questionResults } from "./genrank.ts";
import { QUESTIONS } from "./questions.ts";
import { productsIn, saidIn, toldOf } from "./read.ts";

const all = (week: string) => Promise.all(QUESTIONS.map(async ({ slug }) => ({ slug, responses: (await questionResults(slug, week)).responses })));

export const thisWeek = cache(async () => {
  const [week, before] = await finishedWeeks();
  const answers = await all(week);
  // 지난주 답은 '새로 나온 제품'과 집계에만 쓴다. 못 받으면 빼고 보여 준다.
  const last = before ? await all(before).catch(() => null) : null;
  const old = last && new Set(productsIn(last).map((p) => p.slug));
  const said = saidIn(answers), lastSaid = last && saidIn(last);
  const products = productsIn(answers)
    .map((p) => ({ ...p, fresh: old ? !old.has(p.slug) : false, ...toldOf(p.slug, said), before: lastSaid && toldOf(p.slug, lastSaid).told }))
    .sort((a, b) => a.name.localeCompare(b.name, "ko")); // 순위가 아니라 가나다순
  return { week, products, said, rows: [rowOf(week, said), ...(lastSaid ? [rowOf(before, lastSaid)] : [])] };
});

export type Week = Awaited<ReturnType<typeof thisWeek>>;

/**
 * 답을 받지 못했을 때도 짜 보기와 통 재기는 되도록, 이유를 문장으로 돌려준다.
 * keep이면(미리 만들어 두는 첫 화면) 배포한 뒤의 실패는 오류로 던져서 Next가 지난번에 만든 화면을 그대로 두게 한다.
 */
export async function tryWeek(keep = false): Promise<{ data: Week; why?: undefined } | { data: null; why: string }> {
  try {
    return { data: await thisWeek() };
  } catch (error) {
    if (!(error instanceof GenRankError) || (keep && error.kind !== "no-key" && process.env.NEXT_PHASE !== "phase-production-build")) throw error;
    return { data: null, why: WHY[error.kind] ?? "GenRank.com에서 이번 주 답을 받지 못했습니다." };
  }
}

const WHY: Partial<Record<GenRankError["kind"], string>> = {
  rate: "답을 받는 요청이 몰려 잠시 멈췄습니다. 1분 뒤에 다시 열어 주세요.",
  quota: "오늘 GenRank.com에서 받을 수 있는 횟수를 다 썼습니다. 자정이 지나면 다시 나옵니다.",
  unavailable: "GenRank.com에서 이번 주 답을 받지 못했습니다. 잠시 뒤에 다시 열어 주세요.",
};

/** '2026-12-20' → '2026년 12월 20일 주' */
export const weekLabel = (week: string) => `${week.slice(0, 4)}년 ${Number(week.slice(5, 7))}월 ${Number(week.slice(8))}일 주`;
/** '2026-12-20' → '12월 20일' */
export const dayOf = (week: string) => weekLabel(week).slice(6, -2);
/** 측정은 일요일마다 한 번이다 */
export const nextWeek = (week: string) => new Date(Date.parse(week) + 7 * 86_400_000).toISOString().slice(0, 10);
