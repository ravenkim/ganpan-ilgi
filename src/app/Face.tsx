"use client";
import { type PointerEvent, type ReactNode, useEffect, useRef } from "react";
import { BRUSH, CELLS, COLS, H, PATH, ROWS, SKIN, TOTAL, W, bareOf, cellsOf, touch } from "@/lib/face";

const SPEED = { show: 75, self: 330 }; // 저절로 바를 때 1초에 지나는 길의 점 수(전체 약 560개). 보여 줄 때는 천천히
export type Spread = { percent: number; over: boolean; bare: string[] };

/** 하얗게 덮인 칸을 그린다. 작은 그림을 늘려 그려서 크림 가장자리가 부드럽다. */
function paint(canvas: HTMLCanvasElement, done: Uint8Array, thin: number) {
  const ctx = canvas.getContext("2d")!, image = ctx.createImageData(COLS, ROWS);
  for (let i = 0; i < CELLS.length; i++) {
    if (!CELLS[i] || !(done[i] || thin)) continue;
    const x = i % COLS, y = Math.floor(i / COLS), streak = Math.sin(y * 1.9 + Math.sin(x * 0.13) * 2.2); // 손가락이 지나간 결
    image.data.set([255, 252, 246, thin ? 40 + 160 * thin : 152 + 8 * streak], i * 4);
  }
  ctx.putImageData(image, 0, 0);
}

/**
 * 짠 만큼(part = 정량의 몇 배)만 발리는 얼굴.
 * live면 손가락으로 문질러 바르고, 아니거나 self면 이마부터 저절로 발린다. thin이면 같은 양을 얼굴 전체에 얇게 편다.
 */
export function Face({ part, live = false, self = false, thin = false, camera = false, onSpread, onNoCamera, children }: { part: number; live?: boolean; self?: boolean; thin?: boolean; camera?: boolean; onSpread?: (s: Spread) => void; onNoCamera?: () => void; children?: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null), video = useRef<HTMLVideoElement>(null);
  const done = useRef(new Uint8Array(CELLS.length));
  const used = useRef(0), last = useRef<[number, number] | null>(null);
  const budget = cellsOf(part);

  const show = () => paint(canvas.current!, done.current, thin ? Math.min(1, part) : 0);
  const tell = () => onSpread?.({ percent: Math.round((used.current / TOTAL) * 100), over: used.current >= budget, bare: bareOf(done.current) });
  const rub = (x: number, y: number) => {
    used.current += touch(done.current, x, y, budget - used.current);
    // 500원어치는 구석 몇 칸이 남아도 다 바른 것으로 본다
    if (budget === TOTAL && used.current > TOTAL * 0.97) done.current.set(CELLS.map((p) => +!!p)), (used.current = TOTAL);
  };

  // 얼굴이나 바르는 방식이 바뀌면 씻고 다시 바른다. 동전만큼 더할 때(live에서 part만 커질 때)는 이어 바른다
  useEffect(() => {
    done.current.fill(0);
    used.current = 0;
    show();
  }, [live, camera, live ? 0 : part]);
  useEffect(show, [thin]);

  useEffect(() => {
    if ((live && !self) || thin) return;
    let frame = 0, at = 0, before = 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (time: number) => {
      const to = still ? PATH.length : Math.min(PATH.length, at + (Math.min(60, time - (before || time)) / 1000) * (live ? SPEED.self : SPEED.show));
      before = time;
      for (let i = Math.floor(at); i < Math.floor(to) && used.current < budget; i++) rub(...PATH[i]);
      at = to;
      show();
      tell();
      if (at < PATH.length && used.current < budget) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [live, self, part, thin, camera]);

  // 앞 카메라. 화면에 비추기만 하고 저장하거나 보내지 않는다
  useEffect(() => {
    if (!camera) return;
    let stream: MediaStream | undefined, gone = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (gone) return stream.getTracks().forEach((t) => t.stop());
        video.current!.srcObject = stream;
      } catch {
        if (!gone) onNoCamera?.();
      }
    })();
    return () => ((gone = true), stream?.getTracks().forEach((t) => t.stop()));
  }, [camera]);

  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!live || self || thin) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId), (last.current = null);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width) * W, y = ((e.clientY - box.top) / box.height) * H;
    const [ax, ay] = last.current ?? [x, y], steps = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / (BRUSH / 2)));
    for (let i = 1; i <= steps; i++) rub(ax + ((x - ax) * i) / steps, ay + ((y - ay) * i) / steps);
    last.current = [x, y];
    show();
    tell();
  };

  return (
    <div className={`face${live && !self && !thin ? " live" : ""}`}>
      {camera ? <video ref={video} autoPlay muted playsInline aria-label="앞 카메라에 비친 내 얼굴" /> : <img src="/art/face.webp" width={W} height={H} alt="눈을 감은 얼굴. 짠 만큼만 선크림이 하얗게 발린다" />}
      {camera && <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><polygon points={SKIN.join(" ")} /></svg>}
      <canvas ref={canvas} width={COLS} height={ROWS} aria-hidden="true" onPointerDown={move} onPointerMove={move} />
      {children}
    </div>
  );
}
