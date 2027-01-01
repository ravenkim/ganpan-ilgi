"use client";
// 손바닥에 짠 진짜 크림을 사진으로 재기. 같이 찍힌 500원이나 100원 동전이 자가 되므로 화면 크기와 상관없다. 사진은 이 기기를 떠나지 않는다.
// ponytail: 두 원은 손으로 맞춘다. 크림과 동전을 알아서 찾게 하려면 사진 빛에 따라 틀리지 않는지부터 재야 한다.
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";
import { COINS, COIN_MM, partOf, spfLeft } from "@/lib/dose";
import { Cream } from "./Cream";
import { Close } from "./Scale";

type Circle = { x: number; y: number; d: number }; // 사진 폭을 1로 본 가운데 자리와 지름
const START = { coin: { x: 0.3, y: 0.62, d: 0.3 }, cream: { x: 0.7, y: 0.38, d: 0.16 } };
const SAMPLE = { coin: { x: 0.36, y: 0.66, d: 0.36 }, cream: { x: 0.66, y: 0.34, mm: 12 } }; // '그림으로 해 보기'
const in01 = (n: number) => Math.min(1, Math.max(0, n));
const NAMES = { coin: "동전", cream: "크림" };

export function Photo({ spf, onDone }: { spf: number; onDone: (mm: number) => void }) {
  const id = useId();
  const box = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const from = useRef([0, 0]);
  const [src, setSrc] = useState(""); // 사진 주소. "sample"이면 그림
  const [bad, setBad] = useState(false);
  const [at, setAt] = useState<Record<keyof typeof START, Circle>>(START);
  const [ratio, setRatio] = useState(1); // 사진의 가로÷세로. 자르지 않아야 가장자리에 놓인 동전도 보인다
  const [width, setWidth] = useState(0);
  const [kind, setKind] = useState("500원 동전"); // 자로 놓은 동전
  useEffect(() => () => URL.revokeObjectURL(src), [src]);
  useEffect(() => setWidth(stage.current?.clientWidth ?? 0), [src]);

  const mm = Math.min(34, Math.max(2, Math.round((COINS[src === "sample" ? "500원 동전" : kind] * at.cream.d) / at.coin.d)));
  const open = (next: string) => (setBad(false), setAt(START), setRatio(1), setSrc(next));
  const set = (key: keyof typeof START, part: Partial<Circle>) => setAt((v) => ({ ...v, [key]: { ...v[key], ...part } }));
  const drag = (key: keyof typeof START) => (e: PointerEvent) => {
    const dx = e.clientX - from.current[0], dy = e.clientY - from.current[1]; // movementX는 기기마다 단위가 다르다
    from.current = [e.clientX, e.clientY];
    if (e.type === "pointerdown") return e.currentTarget.setPointerCapture(e.pointerId);
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = stage.current!.getBoundingClientRect();
    setAt((v) => ({ ...v, [key]: { ...v[key], x: in01(v[key].x + dx / r.width), y: in01(v[key].y + dy / r.height) } }));
  };

  const nudge = (key: keyof typeof START) => (e: KeyboardEvent) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
    if (!dx && !dy) return;
    e.preventDefault();
    setAt((v) => ({ ...v, [key]: { ...v[key], x: in01(v[key].x + dx / 100), y: in01(v[key].y + dy / 100) } }));
  };

  return (
    <>
      <button type="button" className="text" onClick={() => box.current?.showModal()}>
        사진으로 재기
      </button>
      <dialog ref={box} aria-labelledby={id} onClick={(e) => e.target === box.current && box.current.close()}>
        <div>
          <Close />
          <h2 id={id}>{src ? "두 원을 동전과 크림에 맞추세요" : "손바닥에 짠 진짜 크림을 잽니다"}</h2>
          {src ? (
            <>
              <div className="photo" ref={stage} style={{ "--ratio": ratio } as React.CSSProperties}>
                {src === "sample" ? (
                  <>
                    <img src="/art/hand.webp" alt="" />
                    <b style={{ left: `${SAMPLE.coin.x * 100}%`, top: `${SAMPLE.coin.y * 100}%`, width: `${SAMPLE.coin.d * 100}%` }}>500</b>
                    <span style={{ left: `${SAMPLE.cream.x * 100}%`, top: `${SAMPLE.cream.y * 100}%` }}>
                      <Cream mm={SAMPLE.cream.mm} scale={(SAMPLE.coin.d * width) / COIN_MM} box={SAMPLE.cream.mm + 4} />
                    </span>
                  </>
                ) : (
                  <img src={src} alt="내가 찍은 크림과 동전" onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} onError={() => (setSrc(""), setBad(true))} />
                )}
                {(["coin", "cream"] as const).map((key) => (
                  <i key={key} className={key} tabIndex={0} role="group" aria-label={`${NAMES[key]}에 맞추는 원. 화살표 키로 옮깁니다`} onKeyDown={nudge(key)} onPointerDown={drag(key)} onPointerMove={drag(key)} style={{ left: `${at[key].x * 100}%`, top: `${at[key].y * 100}%`, width: `${at[key].d * 100}%` }} />
                ))}
              </div>
              {(["coin", "cream"] as const).map((key) => (
                <label key={key}>
                  {NAMES[key]} 크기
                  <input type="range" min={0.04} max={0.8} step={0.002} value={at[key].d} onChange={(e) => set(key, { d: Number(e.target.value) })} />
                </label>
              ))}
              {src !== "sample" && (
                <fieldset className="kinds">
                  <legend>놓은 동전</legend>
                  {["500원 동전", "100원 동전"].map((k) => (
                    <label key={k}>
                      <input type="radio" name={`${id}-kind`} checked={kind === k} onChange={() => setKind(k)} /> {k.slice(0, 4)}
                    </label>
                  ))}
                </fieldset>
              )}
              <p className="answer" role="status">크림 {mm}mm, SPF {spfLeft(spf, partOf(mm))}</p>
              <button type="button" className="main" onClick={() => (box.current?.close(), onDone(mm))}>
                이 크기로 보기
              </button>
            </>
          ) : (
            <p>크림 옆에 500원이나 100원 동전을 놓고 바로 위에서 가까이 찍으세요. 동전이 자가 됩니다. 사진은 이 기기에서만 쓰고 보내지 않습니다.</p>
          )}
          {bad && <p role="alert">이 사진을 열지 못했습니다. 다른 사진으로 해 보세요.</p>}
          <label className={src ? "text" : "main"}>
            {src ? "다른 사진" : "사진 찍거나 고르기"}
            <input type="file" accept="image/*" className="hide" onChange={(e) => e.target.files?.[0] && open(URL.createObjectURL(e.target.files[0]))} />
          </label>
          {!src && (
            <button type="button" className="text" onClick={() => open("sample")}>
              사진 없이 그림으로 해 보기
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
