import type { Said } from "@/lib/count";
import { QUESTIONS, questionLink } from "@/lib/questions";
import { weekLabel } from "@/lib/week";

/** AI 답의 문장 그대로. 문장마다 AI, 측정 주, GenRank.com 원문 링크가 붙는다. */
export function Quotes({ list }: { list: Said[] }) {
  return (
    <ul>
      {list.map((d) => (
        <li key={d.week + d.ai + d.slug}>
          <q>{d.quote}</q>
          <a href={questionLink(d.slug)} target="_blank" rel="noreferrer">
            {d.ai}, {weekLabel(d.week)}, {QUESTIONS.find((q) => q.slug === d.slug)?.short}
          </a>
        </li>
      ))}
    </ul>
  );
}
