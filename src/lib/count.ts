// 세어 둔 주(src/data/weeks.json)에 그 뒤에 나온 새 주를 더해 센다.
import weeks from "../data/weeks.json" with { type: "json" };
import { partSaid } from "./dose.ts";
import type { saidIn } from "./read.ts";

type Read = ReturnType<typeof saidIn>;
export type Said = { week: string; ai: string; slug: string; quote: string };
type Line = { ai: string; slug: string; quote: string };
type Row = { week: string; spf: number; ais: Record<string, number>; doses: (Line & { size: string })[]; vague: Line[]; label: Line[]; less: Line[] };

/** 한 주의 답을 센 것. weeks.json의 한 줄과 같은 모양이다. */
export function rowOf(week: string, said: Read): Row {
  const ais: Row["ais"] = {};
  for (const { ai } of said) ais[ai] = (ais[ai] ?? 0) + 1;
  const quotes = (key: "label" | "less") => said.flatMap(({ ai, slug, [key]: quote }) => (quote ? [{ ai, slug, quote }] : []));
  return {
    week,
    spf: said.filter((s) => s.spf).length,
    ais,
    doses: said.flatMap(({ ai, slug, dose }) => (dose ? [{ ai, slug, ...dose }] : [])),
    // 충분히 바르라면서 얼마가 충분한지는 말하지 않은 답
    vague: said.flatMap(({ ai, slug, dose, enough }) => (enough && !dose ? [{ ai, slug, quote: enough }] : [])),
    label: quotes("label"), // 적힌 SPF가 바르는 양에 달렸다고 이른 답
    less: quotes("less"), // 덜 바르면 SPF가 몇이 되는지 이른 답
  };
}

export function countAll(fresh: Row[] = []) {
  const rows = [...(weeks as Row[]), ...fresh.filter((f) => !weeks.some((w) => w.week === f.week))].sort((a, b) => a.week.localeCompare(b.week));
  const flat = <K extends "doses" | "vague" | "label" | "less">(key: K) => rows.flatMap((r) => r[key].map((d) => ({ week: r.week, ...d }) as Said & Row[K][number])).reverse(); // 최근 것부터
  const doses = flat("doses"), vague = flat("vague");
  const sizes = new Map<string, number>(), ais = new Map<string, { answers: number; doses: number; vague: number }>();
  for (const { size } of doses) sizes.set(size, (sizes.get(size) ?? 0) + 1);
  for (const r of rows) for (const [ai, n] of Object.entries(r.ais)) ais.set(ai, { answers: (ais.get(ai)?.answers ?? 0) + n, doses: doses.filter((d) => d.ai === ai).length, vague: vague.filter((d) => d.ai === ai).length });
  return {
    weeks: rows.length,
    from: rows[0].week,
    to: rows[rows.length - 1].week,
    answers: [...ais.values()].reduce((t, a) => t + a.answers, 0),
    spf: rows.reduce((t, r) => t + r.spf, 0),
    doses,
    vague,
    label: flat("label"),
    less: flat("less"),
    sizes: [...sizes].sort((a, b) => b[1] - a[1]),
    // last = 그 AI가 가장 최근에 말한, 얼굴에 바를 수 있는 크기. 말한 적이 없으면 undefined
    ais: [...ais].map(([ai, n]) => ({ ai, ...n, last: doses.find((d) => d.ai === ai && partSaid(d.size)) })).sort((a, b) => b.vague - a.vague || a.ai.localeCompare(b.ai, "ko")),
  };
}
