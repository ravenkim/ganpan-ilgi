// 지역 하나의 이번 주 답을 읽고 지난주와 견준다. 첫 화면, 지역 화면, 병의원 화면이 함께 쓴다.
import { pathOf } from "./clinics.ts";
import { lastWeekResults, questionResults } from "./genrank.ts";
import { LEAF, type Region } from "./regions.ts";
import { readAnswers, regionWords } from "./sign.ts";

/** compare가 false면 지난주 답을 받지 않는다 */
export async function readRegion(region: Region, compare = true) {
  const slug = `${LEAF}--${region.slug}`, words = regionWords(region.name, region.sido);
  const got = await questionResults(slug, region.id);
  const before = compare ? await lastWeekResults(slug, region.id, got.week_start) : null;
  const read = readAnswers(got.responses, region.clinics, words);
  // 적는 법이 조금씩 달라 같은 곳이 바뀐 것처럼 보일 수 있으므로, 신고 자료와 이어진 이름만 견준다
  const old = before && readAnswers(before.responses, region.clinics, words).names.filter((n) => n.record);
  const had = new Set(old?.map((n) => n.key)), has = new Set(read.names.map((n) => n.key));
  return {
    ...read,
    names: read.names.map((n) => ({ ...n, path: n.record ? pathOf(region, n.key) : undefined, fresh: old && n.record ? !had.has(n.key) : undefined })),
    gone: old?.filter((n) => !has.has(n.key)).map((n) => ({ name: n.name, sign: n.sign, path: pathOf(region, n.key) })) ?? null,
    lastWeek: old?.length ?? 0,
    question: got.question.text,
    week: got.week_start,
    link: linkOf(region),
  };
}

export const linkOf = (region: Region) => `https://www.genrank.com/ko-kr/q/${LEAF}--${region.slug}`;

/** '2026-12-20' → '2026년 12월 20일~26일' */
export function weekLabel(week: string) {
  const from = new Date(`${week}T00:00:00Z`), to = new Date(from.getTime() + 6 * 86_400_000);
  const month = to.getUTCMonth() === from.getUTCMonth() ? "" : `${to.getUTCMonth() + 1}월 `;
  return `${from.getUTCFullYear()}년 ${from.getUTCMonth() + 1}월 ${from.getUTCDate()}일~${month}${to.getUTCDate()}일`;
}
