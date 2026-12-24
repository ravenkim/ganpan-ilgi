"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { useSaved } from "./store";

// 처음 값. 요즘 휴대폰 화면의 폭은 65mm 안팎이고, PC는 CSS가 정한 1인치 96픽셀을 쓴다.
const guess = () => (matchMedia("(pointer: coarse)").matches ? Math.min(screen.width, screen.height) / (Math.min(screen.width, screen.height) < 600 ? 65 : 150) : 96 / 25.4);

/** 1mm가 화면에서 몇 픽셀인지. 맞춘 적이 있으면 그 값을 쓴다. */
export function useScale() {
  const [saved, save] = useSaved<number>("scale");
  const [first, setFirst] = useState(0); // 서버에서는 모른다. 그동안은 globals.css의 --mm을 쓴다
  useLayoutEffect(() => setFirst(guess()), []);
  return [saved && saved > 2 && saved < 12 ? saved : first, save, !!saved] as const;
}

export function Calibrate() {
  const [scale, save, fitted] = useScale();
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="text" onClick={() => box.current?.showModal()}>
        {fitted ? "화면 크기 다시 맞추기" : "실물 크기로 맞추기"}
      </button>
      <dialog ref={box} aria-labelledby="fit" onClick={(e) => e.target === box.current && box.current.close()}>
        <div>
          <h2 id="fit">500원 동전을 원 위에 올리세요</h2>
          <div className="fit">
            <i style={{ width: 26.5 * scale, height: 26.5 * scale }} />
          </div>
          <label>
            원의 크기가 동전과 같아질 때까지 밉니다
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
