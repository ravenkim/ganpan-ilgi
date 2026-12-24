import type { SignKind } from "@/lib/sign";

export const colorOf = (sign: SignKind) => (sign === "named" ? "green" : sign === "titled" ? "yellow" : "white");

/** 이름 글자. '피부과'가 이름 안에 있을 때만 색을 달리한다. small은 '진료과목 피부과'가 신고된 곳에만 붙인다. */
export function SignName({ name, sign, small = false }: { name: string; sign: SignKind; small?: boolean }) {
  const at = sign === "named" ? name.indexOf("피부과") : -1;
  return (
    <>
      <span>
        {at < 0 ? name : <>{name.slice(0, at)}<b>피부과</b>{name.slice(at + 3)}</>}
      </span>
      {small && <small>진료과목 피부과</small>}
    </>
  );
}

/** 벽에 걸린 간판. 그림은 빈 간판이고 이름은 글자로 얹는다. 이름이 바뀌면 불이 다시 켜진다. */
export function Board({ name, sign, small = false, as: Name = "p" }: { name: string; sign: SignKind; small?: boolean; as?: "p" | "h1" }) {
  const color = colorOf(sign);
  return (
    <div className={`board ${color}`} data-ui>
      <img key={name} src={`/art/sign-${color}.webp`} width={1600} height={900} alt="" />
      <Name className="name" style={{ "--len": Math.max(name.length, 6) } as React.CSSProperties}>
        <SignName name={name} sign={sign} small={small} />
      </Name>
    </div>
  );
}
