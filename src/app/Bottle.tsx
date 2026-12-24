"use client";
// 지금 쓰는 통으로 재기: 줄어든 양과 지난 날로 한 번에 바른 양을 거꾸로 구한다.
import { useEffect, useState } from "react";
import { FACE_CM2, type Face, daysOf, fullGram, gramPerUse, mmOf, spfAt, spfText } from "@/lib/dose";
import { Cream } from "./Cream";
import { useScale } from "./Scale";
import { type Tube, dayText, daysBetween, today, useSaved } from "./store";

type Item = { name: string; ml: number; spf: number | null };

export function Bottle({ items }: { items: Item[] }) {
  const [saved, save] = useSaved<Tube>("tube");
  const [t, setT] = useState<Tube>({ name: "내 선크림", ml: 50, spf: 50, opened: "", left: 0.6, perDay: 1, face: "여성", date: "" });
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [scale] = useScale();
  useEffect(() => setT((v) => saved ?? { ...v, opened: today(-30) }), [saved]);
  const set = (part: Partial<Tube>) => {
    setNote("");
    setTouched(true);
    setT((v) => ({ ...v, ...part }));
  };

  const now = t.opened ? today() : "";
  const days = t.opened ? daysBetween(t.opened, now) : 30;
  const ok = days >= 1 && t.ml >= 5 && t.ml <= 500;
  const gram = gramPerUse(t.ml, t.left, days, t.perDay);
  const full = fullGram(t.face);
  const part = gram / full;
  const mm = mmOf(part);
  const right = daysOf(t.ml, full, t.perDay); // 정량으로 바르면 비는 날
  const shouldLeft = Math.max(0, 1 - days / right);
  const more = Math.floor((t.ml * t.left) / (full * t.perDay)); // 오늘부터 정량으로
  const empty = t.opened ? today(more) : "";

  function calendar() {
    const day = empty.replaceAll("-", "");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//obaekwon//KO", "BEGIN:VEVENT", `UID:${Date.now()}@obaekwon`, `DTSTAMP:${now.replaceAll("-", "")}T000000Z`, `DTSTART;VALUE=DATE:${day}`, `SUMMARY:${t.name} 다 써야 하는 날`, `DESCRIPTION:이날까지 통이 비지 않았다면 정량보다 덜 바른 것입니다.`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "suncream.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="bottle">
      <form onSubmit={(e) => e.preventDefault()}>
        {items.length > 0 && (
          <label>
            쓰는 선크림
            <select
              value={items.some((i) => i.name === t.name) ? t.name : ""}
              onChange={(e) => {
                const i = items.find((x) => x.name === e.target.value);
                set(i ? { name: i.name, ml: i.ml, spf: i.spf ?? 50 } : { name: "내 선크림" });
              }}
            >
              <option value="">목록에 없음</option>
              {items.map((i) => (
                <option key={i.name} value={i.name}>
                  {i.name} {i.ml}ml
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          통에 적힌 용량(ml)
          <input type="number" inputMode="numeric" min={5} max={500} value={t.ml || ""} onChange={(e) => set({ ml: Number(e.target.value) })} />
        </label>
        <label>
          통에 적힌 SPF
          <select value={t.spf} onChange={(e) => set({ spf: Number(e.target.value) })}>
            {[...new Set([15, 20, 30, 35, 40, 45, 50, t.spf])].sort((a, b) => a - b).map((n) => (
              <option key={n} value={n}>
                {n >= 50 ? "50 이상" : n}
              </option>
            ))}
          </select>
        </label>
        <label>
          쓰기 시작한 날
          <input type="date" max={now || undefined} value={t.opened} onChange={(e) => e.target.value && set({ opened: e.target.value })} />
        </label>
        <fieldset>
          <legend>하루에 바르는 횟수</legend>
          {[1, 2, 3].map((n) => (
            <label key={n}>
              <input type="radio" name="per" checked={t.perDay === n} onChange={() => set({ perDay: n })} />
              {n}번
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>얼굴 넓이(한국 성인 평균)</legend>
          {(Object.keys(FACE_CM2) as Face[]).map((f) => (
            <label key={f}>
              <input type="radio" name="face" checked={t.face === f} onChange={() => set({ face: f })} />
              {f} {FACE_CM2[f]}㎠
            </label>
          ))}
        </fieldset>
        <label className="level">
          통에 남은 양 {Math.round(t.left * 100)}%
          <input type="range" min={0} max={0.95} step={0.05} value={t.left} onChange={(e) => set({ left: Number(e.target.value) })} />
        </label>
      </form>

      <div className="found" role="status">
        <Flat left={t.left} should={shouldLeft} />
        {ok ? (
          <>
            <p className="answer">
              {t.date || touched ? "" : "예를 들어 이 통이라면 "}한 번에 {gram.toFixed(2)}g, <b>SPF {spfText(spfAt(t.spf, part))}</b>만큼 발랐습니다
            </p>
            <div className="real">
              <Cream mm={Math.min(34, mm)} scale={scale} box={36} />
              <i className="ring on" style={{ "--mm": `${scale}px` } as React.CSSProperties} />
            </div>
            <p>
              {mm > 34 ? "동전보다 훨씬 넓게 짠 양입니다. 목이나 팔에도 바르셨나요?" : `실제 크기로 지름 ${Math.round(mm)}mm입니다. 고리는 500원 동전입니다.`} 정량이었다면 {days}일이 지난 오늘은{" "}
              {shouldLeft > 0 ? `${Math.round(shouldLeft * 100)}%만 남아야 합니다.` : `벌써 비었어야 합니다(${right}일이면 한 통).`}
            </p>
            {t.left > 0 && empty && (
              <p>
                오늘부터 정량을 바르면 <b>{dayText(empty)}</b>에 다 씁니다.
              </p>
            )}
            <div className="do">
              {!t.date && !touched ? <p>내 통에 맞게 칸을 바꾸면 저장할 수 있습니다.</p> : <button
                type="button"
                className="main"
                onClick={() => {
                  save({ ...t, date: now });
                  setNote("이 기기에 저장했습니다. 다음에 열면 남아 있어야 할 양을 먼저 알려 드립니다.");
                }}
              >
                이 통 저장
              </button>}
              {t.left > 0 && (
                <button type="button" className="text" onClick={calendar}>
                  다 쓰는 날을 달력에
                </button>
              )}
            </div>
            {note && <p>{note}</p>}
          </>
        ) : (
          <p className="answer">{t.ml >= 5 && t.ml <= 500 ? "어제나 그 전에 쓰기 시작한 통만 잴 수 있습니다" : "용량을 5~500ml로 적어 주세요"}</p>
        )}
      </div>
    </div>
  );
}

/** 남은 양을 튜브 그림으로. 점선은 정량을 발랐다면 남아 있을 높이. */
function Flat({ left, should }: { left: number; should: number }) {
  const y = (v: number) => 150 - v * 120;
  return (
    <svg className="flat" viewBox="0 0 120 190" role="img" aria-label={`통에 ${Math.round(left * 100)}% 남음. 정량이었다면 ${Math.round(should * 100)}%`}>
      <clipPath id="t">
        <path d="M14 14H106L96 150C94 158 72 160 70 162H50C48 160 26 158 24 150Z" />
      </clipPath>
      <g clipPath="url(#t)">
        <rect width="120" height="190" fill="#fff" />
        <rect y={y(left)} width="120" height="150" fill="#ffd400" />
      </g>
      <path d="M12 6H108V16H12Z M48 164H72V184H48Z" fill="#17140d" />
      <path d={`M8 ${y(should)}H112`} stroke="#17140d" strokeWidth="2.5" strokeDasharray="6 5" />
    </svg>
  );
}
