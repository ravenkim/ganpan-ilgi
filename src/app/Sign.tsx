import type { SignKind } from "@/lib/sign";

/** 이름으로 그린 간판. '피부과'가 이름 안에 있을 때만 노랗게 칠한다. small은 '진료과목 피부과'가 신고된 곳에만 붙인다. */
export function Sign({ name, sign, small = false, mini = false }: { name: string; sign: SignKind; small?: boolean; mini?: boolean }) {
  const lit = sign === "named" || sign === "titled";
  const [before, ...rest] = lit ? name.split(sign === "titled" ? "피부과 전문의" : "피부과") : [name];
  return (
    <span className={`sign${lit ? " lit" : ""}${mini ? " mini" : ""}`} style={{ "--len": Math.max(name.length, 6) } as React.CSSProperties}>
      <span className="sign-name">
        {before}
        {lit && <b>{sign === "titled" ? "피부과 전문의" : "피부과"}</b>}
        {rest.join("피부과")}
      </span>
      {small && <small>진료과목 피부과</small>}
    </span>
  );
}
