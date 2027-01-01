"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** 답을 받지 못했을 때 짜 둔 것을 잃지 않고 그 자리에서 다시 받기 */
export function Retry() {
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <button type="button" className="text" disabled={busy} onClick={() => start(() => router.refresh())}>
      {busy ? "불러오는 중입니다" : "다시 불러오기"}
    </button>
  );
}
