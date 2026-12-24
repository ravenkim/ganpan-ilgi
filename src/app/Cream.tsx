"use client";
import { useEffect, useRef } from "react";

const PITCH = 3.4; // 감긴 줄기 사이 간격(mm)

/** 지름이 정확히 mm인 크림을 감아 올린 모양으로 그린다. px는 1mm가 화면에서 몇 픽셀인지. */
function draw(ctx: CanvasRenderingContext2D, mm: number, px: number) {
  const size = ctx.canvas.width, r = mm / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  if (mm <= 0) return;
  ctx.setTransform(px, 0, 0, px, size / 2, size / 2); // 여기서부터 단위는 mm
  ctx.lineCap = ctx.lineJoin = "round";

  // 사파리의 캔버스에는 filter가 없어, 굵기를 바꿔 옅게 여러 번 겹쳐 가장자리를 흐린다
  const soft = (blur: number, paint: (grow: number) => void) => {
    if (!blur) return paint(0);
    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 7; i++) paint(blur * (1.5 - i / 2));
    ctx.globalAlpha = 1;
  };

  // 바깥에서 가운데로 감기며 솟는다. shift만큼 안쪽으로 옮긴 같은 곡선으로 홈과 빛을 그린다
  const turns = Math.max(0.9, r / PITCH);
  const curl = (width: number, color: string, shift: number, blur = 0) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const t = i / 160, q = Math.max(0, (r - 0.2) * (1 - t) - shift), a = 0.9 + t * turns * 2 * Math.PI;
      ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    soft(blur, (grow) => {
      ctx.lineWidth = Math.max(0.05, width + grow * 2);
      ctx.stroke();
    });
  };
  const disc = (x: number, y: number, radius: number, color: string, blur = 0) => {
    ctx.fillStyle = color;
    soft(blur, (grow) => {
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.1, radius + grow), 0, 7);
      ctx.fill();
    });
  };
  const band = Math.min(PITCH, r);
  disc(0.5, 0.9, r, "rgba(92, 42, 20, .4)", 0.5); // 손바닥에 지는 그림자
  disc(0, 0, r, "#e4dacb");
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 7);
  ctx.clip();
  disc(-0.25, -0.35, r - 0.15, "#fbf7ef", 0.25);
  curl(band * 0.3, "#d5c8b5", 0, 0.28);
  curl(band * 0.42, "#ffffff", band * 0.42, 0.22);
  ctx.restore();
  disc(0.12, 0.18, band * 0.3, "#d9cdbb", 0.2); // 튜브를 뗄 때 솟은 꼭지
  disc(-0.05, -0.08, band * 0.24, "#ffffff", 0.08);
}

/** 화면에 실물 크기로 놓인 크림. scale은 CSS 픽셀로 1mm. */
export function Cream({ mm, scale, box = 38 }: { mm: number; scale: number; box?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const px = scale * Math.min(3, devicePixelRatio || 1);
    const size = Math.round(box * px);
    if (canvas.width !== size) canvas.width = canvas.height = size;
    draw(canvas.getContext("2d")!, mm, px);
  }, [mm, scale, box]);
  return <canvas ref={ref} className="cream" style={{ width: box * scale, height: box * scale }} aria-hidden="true" />;
}
