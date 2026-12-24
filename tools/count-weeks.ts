// 지난 측정 주의 답을 세어 src/data/weeks.json을 만든다. 답 원문은 저장하지 않고 센 수와 해당하는 한 줄만 남긴다.
// 이미 센 주는 그대로 두고 더한다. 주 하나에 8번 부르므로 분당 30건에 맞춰 세 주씩 나눠 돌린다.
//   GENRANK_API_KEY=... node tools/count-weeks.ts 2026-10-25 2026-11-01 ...
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { rowOf as Rows } from "../src/lib/count.ts";
import { questionResults } from "../src/lib/genrank.ts";
import { QUESTIONS } from "../src/lib/questions.ts";
import { saidIn } from "../src/lib/read.ts";

const file = new URL("../src/data/weeks.json", import.meta.url);
if (!existsSync(file)) writeFileSync(file, "[]");
const { rowOf } = (await import("../src/lib/count.ts")) as { rowOf: typeof Rows };
const asked = process.argv.slice(2);
const out: ReturnType<typeof Rows>[] = JSON.parse(readFileSync(file, "utf8")).filter((r: { week: string }) => !asked.includes(r.week));
for (const week of asked) {
  const answers = [];
  for (const { slug } of QUESTIONS) answers.push({ slug, responses: (await questionResults(slug, week)).responses });
  out.push(rowOf(week, saidIn(answers)));
}
out.sort((a, b) => a.week.localeCompare(b.week));
writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
console.log(out.map((r) => [r.week, Object.values(r.ais).reduce((t, n) => t + n, 0), r.spf, r.doses.length, r.thins.length].join(" ")).join("\n"));
