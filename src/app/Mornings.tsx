"use client";
import Link from "next/link";
import { COIN_MM } from "@/lib/dose";
import { type Mine, useSaved } from "./store";

export const DAYS = 7;

/** 어느 화면에서나 위에 보이는 7일 기록. 잰 날은 동전 고리 안에 그날 크림이 찬다. */
export function Mornings() {
  const log = useSaved<Mine[]>("log")[0] ?? [];
  return (
    <Link href="/#week" prefetch={false} className="mornings" aria-label={`7일 가운데 ${log.length}일 쟀습니다. 기록 보기`}>
      7일 재기
      {Array.from({ length: DAYS }, (_, i) => (
        <i key={i}>{log[i] && <b style={{ width: `${Math.min(100, (log[i].mm / COIN_MM) * 100)}%` }} />}</i>
      ))}
    </Link>
  );
}
