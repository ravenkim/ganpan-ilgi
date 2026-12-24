// 지난 측정 주의 답을 세어 src/data/weeks.json을 만든다. 답 원문은 저장하지 않고 센 수와 양을 말한 한 줄만 남긴다.
// 이미 센 주는 그대로 두고 더한다. 주 하나에 8번 부르므로 분당 30건에 맞춰 세 주씩 나눠 돌린다.
//   GENRANK_API_KEY=... node tools/count-weeks.ts 2026-10-25 2026-11-01 ...
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { questionResults } from "../src/lib/genrank.ts";
import { QUESTIONS } from "../src/lib/questions.ts";
import { aiName, doseIn, saysSpf } from "../src/lib/read.ts";

type Row = { week: string; answers: number; spf: number; doses: object[] };
const file = new URL("../src/data/weeks.json", import.meta.url);
const asked = process.argv.slice(2);
const out: Row[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).filter((r: Row) => !asked.includes(r.week)) : [];
for (const week of asked) {
  const row: Row = { week, answers: 0, spf: 0, doses: [] };
  for (const { slug } of QUESTIONS) {
    const { responses } = await questionResults(slug, week);
    for (const { model_id, response_text } of responses) {
      if (!response_text) continue;
      row.answers += 1;
      row.spf += Number(saysSpf(response_text));
      const dose = doseIn(response_text);
      if (dose) row.doses.push({ ai: aiName(model_id), slug, ...dose });
    }
  }
  out.push(row);
}
out.sort((a, b) => a.week.localeCompare(b.week));
writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
console.log(out.map((r) => [r.week, r.answers, r.spf, r.doses.length].join(" ")).join("\n"));
