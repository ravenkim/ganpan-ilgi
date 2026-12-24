// 아홉 주(src/data/weeks.json)에 그 뒤에 나온 새 주를 더해 센다.
import weeks from "../data/weeks.json" with { type: "json" };
import type { saidIn } from "./read.ts";

type Read = ReturnType<typeof saidIn>;
export type Said = { week: string; ai: string; slug: string; quote: string };
type Row = { week: string; spf: number; ais: Record<string, number>; doses: { ai: string; slug: string; size: string; quote: string }[]; thins: { ai: string; slug: string; quote: string }[] };

/** 한 주의 답을 센 것. weeks.json의 한 줄과 같은 모양이다. */
export function rowOf(week: string, said: Read): Row {
  const ais: Row["ais"] = {};
  for (const { ai } of said) ais[ai] = (ais[ai] ?? 0) + 1;
  return {
    week,
    spf: said.filter((s) => s.spf).length,
    ais,
    doses: said.flatMap(({ ai, slug, dose }) => (dose ? [{ ai, slug, ...dose }] : [])),
    // 얇게 바르라면서 얼마나 바를지는 말하지 않은 답. 문질러 바르는 선스틱 질문은 뺀다
    thins: said.flatMap(({ ai, slug, dose, thin }) => (thin && !dose && !slug.endsWith("sun-stick") ? [{ ai, slug, quote: thin }] : [])),
  };
}

export function countAll(fresh: Row[] = []) {
  const rows = [...(weeks as Row[]), ...fresh.filter((f) => !weeks.some((w) => w.week === f.week))].sort((a, b) => a.week.localeCompare(b.week));
  const flat = <K extends "doses" | "thins">(key: K) => rows.flatMap((r) => r[key].map((d) => ({ week: r.week, ...d }) as Said & Row[K][number])).reverse(); // 최근 것부터
  const doses = flat("doses"), thins = flat("thins");
  const sizes = new Map<string, number>(), ais = new Map<string, { answers: number; doses: number }>();
  for (const { size } of doses) sizes.set(size, (sizes.get(size) ?? 0) + 1);
  for (const r of rows) for (const [ai, n] of Object.entries(r.ais)) ais.set(ai, { answers: (ais.get(ai)?.answers ?? 0) + n, doses: doses.filter((d) => d.ai === ai).length });
  return {
    weeks: rows.length,
    from: rows[0].week,
    to: rows[rows.length - 1].week,
    answers: [...ais.values()].reduce((t, a) => t + a.answers, 0),
    spf: rows.reduce((t, r) => t + r.spf, 0),
    doses,
    thins,
    sizes: [...sizes].sort((a, b) => b[1] - a[1]),
    ais: [...ais].map(([ai, n]) => ({ ai, ...n })).sort((a, b) => b.doses - a.doses || a.ai.localeCompare(b.ai, "ko")),
  };
}
