import { spfLeft } from "@/lib/dose";
import { H, W, outline, percentOf, spread } from "@/lib/face";
import { dayOf } from "@/lib/week";
import type { Told } from "./Squeeze";

/** AI마다 말한 만큼만 선크림을 바른 얼굴. 얼마인지 말하지 않은 AI는 맨얼굴이다 */
export function Faces({ ais }: { ais: Told[] }) {
  return (
    <ul className="faces">
      {ais.map((a) => (
        <li key={a.ai}>
          <figure>
            <img src="/art/face.webp" width={W} height={H} loading="lazy" alt="" />
            {a.part > 0 && <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={outline(spread(a.part).done)} /></svg>}
          </figure>
          <b>{a.ai}</b>
          <strong>{a.part ? `얼굴의 ${percentOf(a.part)}%` : "맨얼굴"}</strong>
          <span>{a.answers}편 중 {a.doses}편이 얼마인지 말함</span>
          {a.size && <span>{a.size}, SPF {spfLeft(50, a.part)}</span>}
          <a href={a.href} target="_blank" rel="noreferrer" aria-label={`${a.ai}, ${a.week ? `${dayOf(a.week)} 주 ` : ""}GenRank.com 답 원문`}>{a.week ? `${dayOf(a.week)} 주 원문` : `답 ${a.answers}편 원문`}</a>
        </li>
      ))}
    </ul>
  );
}
