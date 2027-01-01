"use client";
// 짠 다음에 할 일: 지금처럼 몇 번 짜야 동전만큼인지, 내 통은 언제 비는지, 내일 아침 알림.
import Link from "next/link";
import { useEffect, useState } from "react";
import { daysOf, fullGram, partOf, spfLeft, timesOf } from "@/lib/dose";
import { productLink } from "@/lib/questions";
import { Cream } from "./Cream";
import { DAYS } from "./Mornings";
import { Calibrate, useScale } from "./Scale";
import { type Mine, type Tube, dayText, openCalendar, pastText, today, useSaved } from "./store";

/** 이번 주 AI 답에서 읽은 제품. told = 나온 답, dosed = 그중 바를 양을 말한 답, before = 지난주에 나온 답 */
export type Item = { slug?: string; name: string; ml: number; spf: number | null; guess?: boolean; told?: number; dosed?: number; before?: number | null };
export const ANY: Item = { name: "내 선크림", ml: 50, spf: 50 };

export function Plan({ items = [], week, pick, setPick }: { items?: Item[]; week: string; pick: Item; setPick: (item: Item) => void }) {
  const [log, saveLog] = useSaved<Mine[]>("log");
  const [tube, saveTube] = useSaved<Tube>("tube");
  const [scale, , fitted] = useScale();
  const [time, setTime] = useState("07:30");
  const [note, setNote] = useState("");
  const [now, setNow] = useState(""); // 오늘 날짜는 서버에서 모른다
  useEffect(() => setNow(today()), []);

  const mine = log?.at(-1);
  const mm = mine?.mm ?? 10; // 짜기 전에는 설문에서 가장 많았던 크기
  const part = partOf(mm), times = timesOf(mm), enough = part >= 0.95;
  const gram = fullGram("여성");
  const ok = pick.ml >= 5 && pick.ml <= 500;
  const full = ok ? daysOf(pick.ml, gram) : 0, slow = ok ? daysOf(pick.ml, gram * part) : 0;

  function keep(alarm: boolean) {
    saveTube({ name: pick.name, ml: pick.ml, spf: pick.spf ?? 50, opened: now, left: 1, perDay: 1, face: "여성", date: now });
    if (alarm) openCalendar({ from: today(1), time, end: today(full), name: pick.name });
    setNote(`${alarm ? "달력에 추가를 누르면 알림이 들어갑니다. " : ""}이 통을 기억했습니다. 다음에 열면 얼마나 남아 있어야 하는지 먼저 보입니다.`);
  }

  return (
    <section className="sky plan" id="plan" style={scale ? ({ "--mm": `${scale}px` } as React.CSSProperties) : undefined}>
      <h2>{enough ? "지금 짜는 양이 500원어치입니다" : `${mm}mm씩 ${times}번이 500원어치입니다`}</h2>
      <p className="lead">
        {mine ? (enough ? "이 크기를 그대로 지키면 됩니다." : "나눠 발라도 됩니다. 합쳐서 동전만큼이면 같은 양입니다.") : "한국 환자 절반 넘게(55.3%)가 얼굴에 지름 1cm를 짠다고 답했습니다. 위에서 짜면 내 크기로 바뀝니다."}
      </p>
      {!enough && (
        <div className="times" role="img" aria-label={`실제 크기로 그린 지름 ${mm}mm 크림 ${times}덩이`}>
          {Array.from({ length: times }, (_, i) => (
            <Cream key={i} mm={mm} scale={scale} box={mm + 3} />
          ))}
        </div>
      )}
      <div>{fitted ? "맞춰 둔 실물 크기로 그렸습니다." : "크림은 이 화면의 크기를 어림해 그렸습니다."} <Calibrate>{fitted ? "다시 맞추기" : "동전이나 카드로 맞추기"}</Calibrate></div> {/* p 안에는 dialog를 둘 수 없다 */}

      <form id="alarm" onSubmit={(e) => (e.preventDefault(), keep(true))}>
        {items.length > 0 ? (
          <label className="wide">
            내 선크림 (이번 주 AI가 권한 것)
            <Pick items={items} pick={pick} setPick={(i) => (setNote(""), setPick(i))} none="목록에 없음" />
          </label>
        ) : pick !== ANY && <h3 className="wide">{pick.name}</h3>}
        {pick.told ? (
          <p className="wide">
            {week} AI 답 {pick.told}편에 이 선크림이 나왔고, 얼마나 바를지 말한 답은 {pick.dosed}편입니다.{pick.before != null && ` 지난주에는 ${pick.before}편이었습니다.`}{" "}
            <a href={productLink(pick.slug!)} target="_blank" rel="noreferrer">GenRank.com에서 보기</a>
          </p>
        ) : null}
        <label>
          용량(ml){pick.guess && ", 통에서 확인"}
          <input type="number" inputMode="numeric" min={5} max={500} required value={pick.ml || ""} onChange={(e) => (setNote(""), setPick({ ...pick, ml: Number(e.target.value), guess: false }))} />
        </label>
        <label>
          아침 알림
          <input type="time" required value={time} onChange={(e) => (setNote(""), setTime(e.target.value))} />
        </label>
        <p className="answer wide" role="status">
          {!ok ? "용량을 5~500ml로 적어 주세요" : <>
            오늘 뜯어 동전만큼 짜면 {now ? `${dayText(today(full), now)}에` : `${full}일 뒤에`} 다 씁니다
            {!enough && <small>지금처럼 짜면 {slow > 730 ? "2년이 넘어도" : now ? `${dayText(today(slow), now)}까지` : `${slow}일 동안`} 남습니다.</small>}
          </>}
        </p>
        <button className="main wide" disabled={!ok || !now}>내일부터 7일, 아침 알림 받기</button>
        <button type="button" className="text wide" disabled={!ok || !now} onClick={() => keep(false)}>
          알림 없이 이 통만 기억하기
        </button>
        {(note || tube) && <p className="wide">{note || <>지금 기억하는 통은 {tube!.name} {tube!.ml}ml입니다. <Link href="/#tube" prefetch={false}>남은 양 재기</Link></>}</p>}
      </form>

      <div className="week" id="week">
          <h3>7일 동안 짠 크기</h3>
          <ol>
            {Array.from({ length: DAYS }, (_, i) => log?.[i]).map((d, i) => (
              <li key={i}>
                <span>{d && <i style={{ width: `${(d.mm / 26.5) * 100}%` }} />}</span>
                {d ? <>{d.mm}mm<small>{Number(d.date.slice(5, 7))}.{Number(d.date.slice(8))}</small></> : <small>{i + 1}일째</small>}
              </li>
            ))}
          </ol>
          {log && log.length > 1 && <Change log={log} spf={pick.spf ?? 50} />}
          <p>{log ? "점선은 500원 동전입니다. 내일 아침에 짜면 옆 고리에 나란히 놓입니다." : "오늘 짠 크기는 첫 고리에 남고, 내일 다시 열면 손바닥에 먼저 나와 오늘 것과 견줘 볼 수 있습니다. 점선은 500원 동전입니다."} 하루에 하나씩, 이 기기에만 저장합니다.</p>
          {(log || tube) && (
            <button type="button" className="text" onClick={() => confirm("이 기기에 남긴 크기 기록과 통을 모두 지울까요? 되돌릴 수 없습니다.") && (saveLog(null), saveTube(null), setNote(""), setPick(ANY))}>
              이 기기의 기록 지우기
            </button>
          )}
      </div>
    </section>
  );
}

/** 이틀부터 첫날과 마지막 날을 견주고, 7일을 채우면 다음 할 일을 적는다 */
function Change({ log, spf }: { log: Mine[]; spf: number }) {
  const first = log[0], end = log.at(-1)!, grew = end.mm - first.mm;
  const when = end.date === today() ? "오늘" : pastText(end.date);
  return (
    <p className="answer">
      첫날 SPF {spfLeft(spf, partOf(first.mm))}, {when} SPF {spfLeft(spf, partOf(end.mm))}
      <small>
        {dayText(first.date)} {first.mm}mm에서 {when} {end.mm}mm로 {grew > 0 ? "늘었습니다" : grew < 0 ? "줄었습니다" : "그대로입니다"}. {partOf(end.mm) >= 0.95 ? "이제 통에 적힌 만큼 짭니다." : `${timesOf(end.mm)}번 짜야 500원어치입니다.`}
        {log.length >= DAYS && <> 7일을 다 쟀습니다. 더 재면 오래된 날부터 지워집니다. <a href="#alarm">아침 알림 7일 더 받기</a></>}
      </small>
    </p>
  );
}

/** 고르는 목록은 화면이 뜬 뒤에 채운다. 같은 120여 개가 첫 HTML에 세 번 들어가 정작 읽을 글을 뒤로 밀고 있었다 */
export function Options({ items }: { items: Item[] }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready && items.map((i) => (
    <option key={i.name} value={i.name}>
      {i.name}{!i.guess && ` ${i.ml}ml`}
    </option>
  ));
}

/** 이번 주 AI 답에 나온 선크림에서 내 통 고르기. 순위가 아니라 가나다순이다. */
export function Pick({ items, pick, setPick, none }: { items: Item[]; pick: Item; setPick: (item: Item) => void; none: string }) {
  return (
    <select aria-label="내 선크림" value={items.some((i) => i.name === pick.name) ? pick.name : ""} onChange={(e) => setPick(items.find((i) => i.name === e.target.value) ?? ANY)}>
      <option value="">{none}</option>
      <Options items={items} />
    </select>
  );
}
