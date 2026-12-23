/** AI 답 한 편이 간판 하나. 불이 켜진 것이 lit편이다. 창문처럼 흩어 놓되 자리는 늘 같다. */
export function Lights({ total, lit, label }: { total: number; lit: number; label: string }) {
  const step = [37, 5, 3, 1].find((s) => total % s && s < total) ?? 1; // total과 서로소면 자리가 겹치지 않는다
  const on = new Set(Array.from({ length: lit }, (_, i) => (i * step + 4) % total));
  return (
    <div className="lights" role="img" aria-label={label} style={{ "--cols": Math.min(total, 14) } as React.CSSProperties}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={on.has(i) ? "on" : undefined} />
      ))}
    </div>
  );
}
