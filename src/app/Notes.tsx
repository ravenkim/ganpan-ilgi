"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { load, useNotes, type Note, type Seen } from "./notes";

export function NoteList({ notes, save }: { notes: Note[]; save: (next: Note[]) => void }) {
  return (
    <ul>
      {notes.map((n) => (
        <li key={n.name + n.place}>
          <strong>{n.path ? <Link href={n.path}>{n.name}</Link> : n.name}</strong>
          <span>
            {n.place} · {n.date}
          </span>
          <em>{n.reply}</em>
          <button type="button" onClick={() => save(notes.filter((x) => x !== n))} aria-label={`${n.name} 기록 지우기`}>
            지우기
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 다시 온 사람에게만: 지난번에 본 동네와 전화해 본 곳. week는 지금 걸려 있는 답의 주 */
export function Again({ week }: { week: string }) {
  const [notes, save] = useNotes();
  const [seen, setSeen] = useState<Seen | null>(null);
  useEffect(() => setSeen(load<Seen>("sign-town")), []);
  if (!seen && !notes.length) return null;
  return (
    <section className="field paper notes again">
      <h2>이어서 읽기</h2>
      {seen && (
        <Link className="btn main" href={`/${seen.slug}`}>
          {seen.label} {seen.week < week ? "새로 걸린 간판 보기" : "다시 보기"}
        </Link>
      )}
      {notes.length > 0 && <NoteList notes={notes} save={save} />}
      <p>지난번에 본 동네와 전화해 본 곳입니다. 이 기기에만 저장됩니다.</p>
    </section>
  );
}
