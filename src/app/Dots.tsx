const GROUPS = 13; // 한꺼번에 떨어지지 않게 나눈 묶음

/**
 * 답 한 편이 점 하나. 고르면 그 말을 하지 않은 답이 떨어지고 말한 답만 남는다.
 * lit = 양에 달렸다고 말한 답, less = 덜 바르면 몇인지 말한 답
 */
export function Dots({ total, lit, less }: { total: number; lit: number; less: number }) {
  const cols = 31, rows = Math.ceil(total / cols);
  const path = (at: number[], r: number) => at.map((k) => `M${(k % cols) * 10 + 5 - r} ${Math.floor(k / cols) * 10 + 5}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join("");
  const all = Array.from({ length: total }, (_, k) => k);
  const groups = (at: number[]) => Array.from({ length: GROUPS }, (_, g) => at.filter((k) => (k * 7) % GROUPS === g));
  const drop = (g: number) => ({ "--wait": `${g * 0.045}s` }) as React.CSSProperties;
  const asks = [["SPF를 적은 답", total], ["양에 달렸다고 말한 답", lit], ["덜 바르면 몇인지 말한 답", less]] as const;
  return (
    <fieldset className="sift" style={{ "--big": Math.min(4, cols / Math.max(1, lit)) } as React.CSSProperties} aria-label="AI 답 골라내기">
      <div className="field">
        <svg className="dots" viewBox={`0 0 ${cols * 10} ${rows * 10}`} role="img" aria-label={`점 하나가 AI 답 한 편. ${asks.map(([what, n]) => `${what} ${n}편`).join(", ")}`}>
          {groups(all.slice(lit)).map((at, g) => <path key={g} d={path(at, 2.6)} className="off" style={drop(g)} />)}
          {groups(all.slice(less, lit)).map((at, g) => <path key={g} d={path(at, 4.4)} className="lit" style={drop(g)} />)}
          <path d={path(all.slice(0, less), 4.4)} fill="#ffd400" />
        </svg>
        {!less && <p className="zero"><b>0편</b><a href="#top">내가 짠 양으로 계산하기</a></p>}
      </div>
      <div>
        {asks.map(([what, n], i) => (
          <label key={what}>
            <input type="radio" name="sift" value={i} defaultChecked={!i} />
            <span>{what}만 남기기</span> <b>{n}편</b>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
