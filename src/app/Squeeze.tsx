"use client";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Links } from "./Links";
import { productLink } from "@/lib/questions";
import { COIN_MM, fullGram, mmOf, partOf, spfLabel, spfLeft, timesOf } from "@/lib/dose";
import { Cream } from "./Cream";
import { Photo } from "./Photo";
import { ANY, type Item, Pick, Plan } from "./Plan";
import { useScale } from "./Scale";
import { type Mine, type Tube, dayText, daysBetween, pastText, today, useSaved } from "./store";

const MAX = 1.6; // 동전 넓이의 1.6배까지 짜진다
const HAND = 0.13; // 누르는 동안 1초에 나오는 양(동전 넓이의 몇 배)
const LEAST = 5; // 이보다 작으면(mm) 잘못 누른 것으로 보고 내 양으로 남기지 않는다
const AUTO = 0.4; // '마저 짜기'의 빠르기
const SHOW = [900, 1700, 1500, 350]; // 처음 온 사람에게 한 번 보여 주기(ms): 1cm로 기다림, 동전까지 짜기, 멈춤, 1cm로 돌아가기
const USUAL = 10; // 짜기 전에 보여 주는 크기(mm). 한국 환자 조사에서 가장 많이 고른 1cm

type Props = { title: ReactNode; intro?: ReactNode; item?: Item; received?: number; items?: Item[]; week?: string; coin?: { name: string; mm: number; from: string; href: string } }; // from = 그렇게 말한 AI와 주

export function Squeeze({ title, intro, item, received, items = [], week = "이번 주", coin }: Props) {
  const [pick, setPick] = useState<Item>(item ?? ANY);
  const [tube] = useSaved<Tube>("tube");
  const spf = pick.spf ?? 50; // 답에 SPF가 없던 제품
  const [part, setPart] = useState(0);
  const [mode, setMode] = useState<"idle" | "hold" | "auto" | "done">("idle");
  const [sent, setSent] = useState("");
  const [log, saveLog] = useSaved<Mine[]>("log");
  const [scale] = useScale();
  const now = useRef(0), goal = useRef(1); // goal = 저절로 짤 때 멈출 양
  const [told, setTold] = useState(false); // AI가 말한 크기로 짜 본 것
  const [filled, setFilled] = useState(false); // 내 양 위에 동전만큼 마저 채운 것
  const before = (log ?? []).filter((d) => d.date !== today()); // 하루에 하나만 남긴다
  const running = mode === "hold" || mode === "auto";
  const [demo, setDemo] = useState(0); // 보여 주는 동안의 크기(mm). 내 양으로 남기지 않는다
  const seen = useRef(false);

  // 기억해 둔 통이 있으면 그 통으로 짠다
  useEffect(() => {
    if (tube && !item) setPick(items.find((i) => i.name === tube.name) ?? { name: tube.name, ml: tube.ml, spf: tube.spf });
  }, [tube]);

  // 누르는 동안 한 프레임씩 짠다
  useEffect(() => {
    if (!running) return;
    let frame = 0, last = performance.now();
    const stop = mode === "auto" ? goal.current : MAX;
    const tick = (time: number) => {
      now.current = Math.min(stop, now.current + (Math.min(100, time - last) / 1000) * (mode === "auto" ? AUTO : HAND));
      last = time;
      setPart(now.current);
      if (now.current >= stop) finish();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode]);

  // 처음 온 사람에게는 1cm가 동전만큼 커지며 SPF가 통에 적힌 숫자가 되는 것을 한 번 보여 준다. 손대면 바로 멈춘다
  useEffect(() => {
    if (mode !== "idle" || seen.current || log || tube || received || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [wait, grow, stay, back] = SHOW, begin = performance.now();
    let frame = requestAnimationFrame(function tick(time) {
      const t = time - begin - wait;
      if (t > 0) seen.current = true;
      if (t > grow + stay + back) return setDemo(0);
      const q = t < grow + stay ? Math.min(1, t / grow) : 1 - (t - grow - stay) / back;
      if (t > 0) setDemo(USUAL + (COIN_MM - USUAL) * q);
      frame = requestAnimationFrame(tick);
    });
    return () => (cancelAnimationFrame(frame), setDemo(0));
  }, [mode, log, tube, received]);

  // 창을 벗어나면 손을 뗀 것으로 본다
  useEffect(() => {
    addEventListener("blur", finish);
    return () => removeEventListener("blur", finish);
  });

  /** 정해진 크기까지 저절로 짠다: 동전만큼, 또는 AI가 답에서 말한 크기만큼 */
  function auto(size: number, fromAi = false) {
    goal.current = partOf(size);
    setTold(fromAi);
    setFilled(!fromAi);
    setMode("auto");
  }
  function start() {
    if (running || now.current >= MAX) return;
    if (told || filled) now.current = 0; // 저절로 짠 것 위에 이어 짜면 내 양이 아니다
    setTold(false);
    setFilled(false);
    if (!now.current) now.current = 0.012;
    setSent("");
    setMode("hold");
  }
  function finish() {
    if (!running) return;
    // 적는 mm와 계산하는 크기를 같게 해, 화면과 보낸 글의 SPF가 어긋나지 않게 한다
    if (mode === "hold") now.current = partOf(Math.round(mmOf(now.current)));
    if (mode === "auto") (now.current = goal.current), navigator.vibrate?.(30); // 도중에 누르면 끝까지 건너뛴다
    // 저절로 짠 것은 내 양이 아니므로 직접 짠 것만 남긴다
    else if (mmOf(now.current) >= LEAST) saveLog([...before, { mm: Math.round(mmOf(now.current)), date: today() }].slice(-7));
    setPart(now.current);
    setMode("done");
  }
  /** 사진으로 잰 진짜 크림. 짠 것과 똑같이 이어 간다 */
  function measured(size: number) {
    now.current = partOf(size);
    setPart(now.current);
    setTold(false);
    setFilled(false);
    setSent("");
    setMode("done");
    saveLog([...before, { mm: size, date: today() }].slice(-7));
  }
  function again() {
    now.current = 0;
    setPart(0);
    setFilled(false);
    setSent("");
    setMode("idle");
  }
  async function send() {
    const url = `${location.origin}/s/${mm}`;
    const text = received
      ? `나는 ${mm}mm, SPF ${spfLeft(spf, partOf(mm))}. 보내 준 것은 ${received}mm, SPF ${spfLeft(spf, partOf(received))}. 통에는 둘 다 ${label}이래요.`
      : `내 선크림은 지름 ${mm}mm. 통에는 SPF ${label}인데 이만큼이면 ${spfLeft(spf, partOf(mm))}래요. 얼마나 짜는지 보내 주세요.`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setSent("보낼 말과 주소를 복사했습니다. 대화창에 붙여 넣으세요.");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setSent(`이 주소를 보내세요: ${url}`);
    }
  }

  const mm = Math.max(1, Math.round(mmOf(part)));
  const label = spfLabel(spf);
  // 짜기 전에는 받은 크기, 지난번에 짠 크기, 흔히 짜는 크기 가운데 있는 것을 놓아 둔다
  const shown = part ? mmOf(part) : demo ? demo : received ?? log?.at(-1)?.mm ?? USUAL;
  const range = spfLeft(spf, partOf(shown));
  const enough = part >= 0.95;
  const mine = log?.at(-1)?.date === today() ? log.at(-1)!.mm : 0; // 오늘 직접 짠 크기. 저절로 채운 것은 남기지 않는다
  const small = mm < LEAST;
  const nth = filled && mine ? Math.min(timesOf(mine), Math.ceil(part / partOf(mine))) : 0; // 채우는 동안 내 크기로 몇 번째인지
  const last = before.at(-1), grew = last ? mm - last.mm : 0;
  const result = told
    ? <>AI가 말한 {coin!.name}은 지름 {coin!.mm}mm, 500원 동전 넓이의 {Math.round(partOf(coin!.mm) * 100)}%입니다. <a href={coin!.href} target="_blank" rel="noreferrer">{coin!.from} 답</a></>
    : small
    ? `아직 ${mm}mm입니다. 평소만큼 나올 때까지 누르고 계세요.`
    : filled
      ? mine ? `여기까지가 500원어치, 내가 짠 ${mine}mm의 ${timesOf(mine)}배입니다.` : "여기까지가 500원어치입니다."
    : received
      ? `받은 ${received}mm는 SPF ${spfLeft(spf, partOf(received))}, 나는 ${mm}mm로 ${range}입니다. ${enough ? `통에 적힌 ${label}만큼 짰습니다.` : partOf(received) >= 0.95 ? "나만 덜 짰습니다." : `통에는 둘 다 ${label}입니다.`}`
    : enough
      ? `지름 ${mm}mm. 이만큼 발라야 통에 적힌 SPF ${label}입니다.`
      : `지름 ${mm}mm(${last && grew ? `${pastText(last.date)}보다 ${Math.abs(grew)}mm ${grew > 0 ? "큼" : "작음"}` : `${(fullGram("여성") * partOf(mm)).toFixed(2)}g`}). ${timesOf(mm)}번 짜야 통에 적힌 SPF입니다.`;

  return (
    <>
    <section className={`squeeze ${mode === "idle" && demo ? "show" : mode}`} style={scale ? ({ "--mm": `${scale}px` } as React.CSSProperties) : undefined}>
      <div className="body">
        <h1>{title}</h1>
        <p className="label">
          {!part && items.length ? (
            <Pick items={items} pick={pick} setPick={setPick} none={`AI가 권한 ${items.length}개에서 내 통 고르기`} />
          ) : (
            <small>{part ? (told ? `AI가 말한 ${coin!.name}만큼이면 (통에는 ${label})` : filled ? "500원 동전만큼이면" : `내가 짠 만큼 어림하면 (통에는 ${label})`) : item ? `${item.name}${item.spf ? "" : ", 답에 SPF가 없어 50으로 셈"}` : "통에 적힌 SPF는 짜는 만큼 바뀝니다"}</small>
          )}
          <span className={range.length > 4 ? "num long" : "num"}>
            <i>{range !== label && <s aria-label={`통에는 ${label}`}>{label}</s>}SPF</i> {range}
          </span>
        </p>
      </div>
      <Shoulder />
      <div className="palm">
        <img src="/art/hand.webp" width={498} height={1134} alt="" />
        <b className="stream" />
        {received && <i className="ring got" style={{ width: `calc(var(--mm) * ${received})`, height: `calc(var(--mm) * ${received})` }} />}
        <i className="ring on" />
        <Cream mm={shown} scale={scale} />
        {partOf(shown) < 0.45 && <span className="ringname">500원 동전</span>}
        {nth > 0 && <span className="full" aria-hidden="true">{nth}번째</span>}
        {!part && demo >= COIN_MM * 0.97 && <span className="full">500원어치</span>}
        {!part && !demo && <span className="ringname usual">{received ? `받은 ${received}mm` : log?.length ? `지난번 ${log.at(-1)!.mm}mm` : "절반이 짠 1cm"}</span>}
      </div>
      <div className="hands">
        <p className="said" role="status">
          {sent && mode === "done" ? sent : mode === "done" ? <><span className="sr">SPF {range}. </span>{result}{filled && mine > 0 && ` 기록은 ${mine}mm입니다.`}{!small && !told && !filled && !received && mine > 0 && <> 기록했습니다. {tube ? <a href="#week">7일 기록 보기</a> : <a href="#alarm">내일 아침 알림 받기</a>}</>}</> : running ? "" : received ? `실선 고리가 받은 ${received}mm입니다. 내 것도 평소만큼 짜 보세요.` : <Before mine={log?.at(-1)} intro={intro} pick={pick} week={week} />}
        </p>
        <button
          type="button"
          className="main press"
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start();
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key !== " " && e.key !== "Enter") return;
            e.preventDefault();
            if (!e.repeat) start();
          }}
          onKeyUp={(e) => (e.key === " " || e.key === "Enter") && finish()}
          onBlur={finish}
          onClick={(e) => {
            // 화면 낭독기는 누르고 있을 수 없어 한 번 누르면 1초어치를 짠다
            if (e.detail === 0 && !running) {
              start();
              setTimeout(() => dispatchEvent(new Event("blur")), 1000);
            }
          }}
        >
          {mode === "auto" ? `${told ? coin!.name : "500원"}만큼 짜는 중` : mode === "hold" ? "평소만큼 나왔으면 떼세요" : part >= MAX ? "다 짰습니다" : part && !told && !filled ? "누르면 더 나옵니다" : "누르고 있으면 나옵니다"}
        </button>
        <div className="next">
          {mode === "done" ? (
            <>
              {!enough && (
                <button type="button" className="text" onClick={() => auto(COIN_MM)}>
                  동전만큼 채우기
                </button>
              )}
              <button type="button" className="text" onClick={again}>
                다시 짜기
              </button>
              {!small && !told && !filled && (
                <button type="button" className="text" onClick={send}>
                  {received ? "답장 보내기" : "내 양 보내기"}
                </button>
              )}
            </>
          ) : (
            <>
              <Photo spf={spf} onDone={measured} />
              {coin && !running && (
                <button type="button" className="text" onClick={() => auto(coin.mm, true)}>
                  AI가 말한 {coin.name}만큼
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
    <Links className="jump" />
    <Plan items={items} week={week} pick={pick} setPick={setPick} />
    </>
  );
}

/** 짜기 전에 보이는 한 줄: 다시 온 사람에게는 지난번 것을 */
function Before({ mine, intro, pick, week }: { mine?: Mine; intro?: ReactNode; pick: Item; week: string }) {
  const [tube] = useSaved<Tube>("tube");
  if (pick.told && pick.name !== tube?.name)
    return <>{week} <a href={productLink(pick.slug!)} target="_blank" rel="noreferrer">GenRank.com 답 {pick.told}편</a>에 나온 선크림입니다. 얼마나 바를지 말한 답은 {pick.dosed}편입니다.{!pick.spf && " SPF는 답에 없어 50으로 셉니다."}</>;
  if (tube) {
    const used = daysBetween(tube.date, today()) * tube.perDay * fullGram(tube.face);
    const left = Math.max(0, tube.ml * tube.left - used);
    if (tube.date === today())
      return (
        <>
          {tube.name}, {tube.left === 1 ? "오늘 뜯은 통입니다." : `오늘 ${Math.round(tube.left * 100)}% 남았다고 적었습니다.`} 정량을 바르면 {dayText(today(Math.floor(left / (tube.perDay * fullGram(tube.face)))), today())}에 빕니다. <Link href="/#tube" prefetch={false}>고치기</Link>
        </>
      );
    return (
      <>
        {tube.name}, 정량이면 오늘 {Math.round((left / tube.ml) * 100)}% 남아야 합니다.{mine && ` ${dayText(mine.date)}에는 ${mine.mm}mm를 짰습니다.`} <Link href="/#tube" prefetch={false}>남은 양 재기</Link>
      </>
    );
  }
  if (mine?.date === today()) return <>오늘은 지름 {mine.mm}mm를 짰습니다. 다시 짜면 오늘 기록이 바뀝니다.</>;
  if (mine) return <>{`${pastText(mine.date)}${pastText(mine.date) === "어제" ? "" : "에"}는 지름 ${mine.mm}mm를 짰습니다. 오늘 아침에는 얼마나 짰나요?`}</>;
  return <>{intro ?? "선크림은 짠 만큼만 SPF입니다. 거울 앞에서 하던 대로 짜 보세요."}</>;
}

/** 튜브의 어깨와 주둥이. 휴대폰에서는 아래로, 넓은 화면에서는 오른쪽 손바닥으로 향한다. */
function Shoulder() {
  return (
    <div className="shoulder" aria-hidden="true">
      <svg className="down" viewBox="0 0 100 40" preserveAspectRatio="none">
        <path d="M0 0H100C100 22 74 26 57 28V40H43V28C26 26 0 22 0 0Z" />
      </svg>
      <svg className="right" viewBox="0 0 40 100" preserveAspectRatio="none">
        <path d="M0 0C22 0 26 26 28 45H40V55H28C26 74 22 100 0 100Z" />
      </svg>
      <b />
    </div>
  );
}
