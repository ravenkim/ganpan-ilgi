"use client";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { COIN_MM } from "@/lib/dose";
import { pxPerMm } from "@/lib/screen";
import { useSaved } from "./store";

const CARD = 53.98; // 신용카드·신분증의 짧은 변(ISO/IEC 7810 ID-1), mm
const guess = () => pxPerMm({ ua: navigator.userAgent, width: Math.min(screen.width, screen.height), dpr: devicePixelRatio, coarse: matchMedia("(pointer: coarse)").matches });

/** 1mm가 화면에서 몇 픽셀인지. 맞춘 적이 있으면 그 값을 쓴다. */
export function useScale() {
  const [saved, save] = useSaved<number>("scale");
  const [first, setFirst] = useState(0); // 서버에서는 모른다. 그동안은 globals.css의 --mm을 쓴다
  useLayoutEffect(() => setFirst(guess()), []);
  return [saved && saved > 2 && saved < 12 ? saved : first, save, !!saved] as const;
}

/** 대화창 오른쪽 위의 닫기. 자바스크립트 없이 브라우저가 닫는다 */
export const Close = () => (
  <form method="dialog" className="close">
    <button>닫기</button>
  </form>
);

export function Calibrate({ children }: { children: ReactNode }) {
  const [scale, save] = useScale();
  const id = useId();
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="text" onClick={() => box.current?.showModal()}>
        {children}
      </button>
      <dialog ref={box} aria-labelledby={id} onClick={(e) => e.target === box.current && box.current.close()}>
        <div>
          <Close />
          <h2 id={id}>동전이나 카드를 화면에 대세요</h2>
          <p>노란 원은 500원 동전, 하늘색 띠의 폭은 신용카드의 짧은 변입니다. 하나만 있으면 됩니다.</p>
          <div className="fit">
            <b style={{ width: CARD * scale }} />
            <i style={{ width: COIN_MM * scale, height: COIN_MM * scale }} />
          </div>
          <label style={{ display: "block" }}>
            댄 것과 크기가 같아질 때까지 밉니다
            <input type="range" min={2.5} max={9} step={0.02} value={scale} onChange={(e) => save(Number(e.target.value))} />
          </label>
          <button type="button" className="main" onClick={() => box.current?.close()}>
            맞았습니다
          </button>
        </div>
      </dialog>
    </>
  );
}
