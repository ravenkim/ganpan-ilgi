"use client";
// 이 기기에만 남기는 것: 날마다 짠 크기(log), 화면 배율(scale), 쓰는 통(tube). 저장소를 막아 둔 브라우저에서는 저장 없이 쓴다.
import { useCallback, useMemo, useSyncExternalStore } from "react";

const kept = new Map<string, string | null>();
const listeners = new Set<() => void>();
const read = (key: string) => {
  if (!kept.has(key)) {
    try {
      kept.set(key, localStorage.getItem(key));
    } catch {
      kept.set(key, null);
    }
  }
  return kept.get(key)!;
};

export function useSaved<T>(key: string): [T | null, (value: T | null) => void] {
  const raw = useSyncExternalStore(
    (f) => (listeners.add(f), () => listeners.delete(f)),
    () => read(key),
    () => null,
  );
  const save = useCallback(
    (value: T | null) => {
      const text = value === null ? null : JSON.stringify(value);
      kept.set(key, text);
      try {
        if (text === null) localStorage.removeItem(key);
        else localStorage.setItem(key, text);
      } catch {}
      listeners.forEach((f) => f());
    },
    [key],
  );
  // 저장된 글이 같으면 같은 객체를 돌려준다. 매번 새로 만들면 이 값을 보는 effect가 끝없이 돈다
  const value = useMemo<T | null>(() => {
    try {
      return JSON.parse(raw ?? "null");
    } catch {
      return null;
    }
  }, [raw]);
  return [value, save];
}

/** 달력 파일을 연다. 휴대폰은 달력에 넣을지 묻고, PC는 내려받는다. */
export const openCalendar = (q: Record<string, string>) => location.assign(`/suncream.ics?${new URLSearchParams(q)}`);

export type Mine = { mm: number; date: string };
export type Tube = { name: string; ml: number; spf: number; opened: string; left: number; perDay: number; face: "여성" | "남성"; date: string };

/** 오늘 날짜 'YYYY-MM-DD' (기기 시각) */
export const today = (plus = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + plus);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
/** '3월 2일'. now에서 열 달 넘게 떨어져 있으면 '2028년 3월 2일' */
export const dayText = (date: string, now = date) => `${Math.abs(daysBetween(now, date)) < 300 ? "" : `${date.slice(0, 4)}년\u00a0`}${Number(date.slice(5, 7))}월\u00a0${Number(date.slice(8, 10))}일`;
/** 지난 기록을 부르는 말: 하루 전이면 '어제', 아니면 날짜 */
export const pastText = (date: string) => (daysBetween(date, today()) === 1 ? "어제" : dayText(date));
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
