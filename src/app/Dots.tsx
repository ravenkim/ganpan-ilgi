/** 답 한 편이 점 하나. 앞에서부터 lit개는 노랗고 그다음 vague개는 희다. */
export function Dots({ total, lit, vague, label }: { total: number; lit: number; vague: number; label: string }) {
  const cols = 31, rows = Math.ceil(total / cols);
  const path = (from: number, to: number, r: number) => Array.from({ length: to - from }, (_, k) => `M${((from + k) % cols) * 10 + 5 - r} ${Math.floor((from + k) / cols) * 10 + 5}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join("");
  return (
    <svg className="dots" viewBox={`0 0 ${cols * 10} ${rows * 10}`} role="img" aria-label={label}>
      <path d={path(lit + vague, total, 2.6)} className="off" />
      <path d={path(lit, lit + vague, 4.4)} className="vague" />
      <path d={path(0, lit, 4.4)} className="lit" />
    </svg>
  );
}
