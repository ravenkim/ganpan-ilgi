// 아홉 주(src/data/weeks.json)에 그 뒤에 나온 새 주를 더해 센다.
import weeks from "../data/weeks.json" with { type: "json" };
import type { Week } from "./week.ts";

export type Said = { week: string; ai: string; slug: string; size: string; quote: string };

export function countAll(now: Week | null) {
  const rows = [...weeks];
  if (now && !weeks.some((w) => w.week === now.week))
    rows.push({ week: now.week, answers: now.said.length, spf: now.said.filter((s) => s.spf).length, doses: now.said.flatMap((s) => (s.dose ? [{ ai: s.ai, slug: s.slug, ...s.dose }] : [])) });
  const doses: Said[] = rows.flatMap((r) => r.doses.map((d) => ({ week: r.week, ...d })));
  const sizes = new Map<string, number>();
  for (const { size } of doses) sizes.set(size, (sizes.get(size) ?? 0) + 1);
  return {
    weeks: rows.length,
    from: rows[0].week,
    to: rows[rows.length - 1].week,
    answers: rows.reduce((t, r) => t + r.answers, 0),
    spf: rows.reduce((t, r) => t + r.spf, 0),
    doses: doses.reverse(), // 최근 것부터
    sizes: [...sizes].sort((a, b) => b[1] - a[1]),
  };
}
