"use client";
// 이 기기에만 남기는 것: 전화해 본 결과와 마지막으로 본 동네. 저장소를 막아 둔 브라우저에서는 기록 없이 쓴다.
import { useEffect, useState } from "react";

export type Note = { name: string; place: string; reply: string; date: string; path?: string };
export type Seen = { slug: string; label: string; week: string };

export const load = <T,>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};
export const keep = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => {
    const saved = load<Note[]>("sign-notes");
    if (Array.isArray(saved)) setNotes(saved);
  }, []);
  const save = (next: Note[]) => {
    setNotes(next);
    keep("sign-notes", next);
  };
  return [notes, save] as const;
}
