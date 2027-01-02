"use client";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Links } from "./Links";
import { productLink } from "@/lib/questions";
import { BRUSH, H, percentOf, spread } from "@/lib/face";
import { COIN_MM, fullGram, mmOf, partOf, spfLabel, spfLeft, timesOf } from "@/lib/dose";
import { Cream } from "./Cream";
import { Face, type Spread } from "./Face";
import { Photo } from "./Photo";
import { ANY, type Item, Pick, Plan } from "./Plan";
import { useScale } from "./Scale";
import { type Mine, type Tube, dayText, daysBetween, pastText, today, useSaved } from "./store";

const MAX = 1.6; // 동전 넓이의 1.6배까지 짜진다
const HAND = 0.13; // 누르는 동안 1초에 나오는 양(동전 넓이의 몇 배)
const LEAST = 5; // 이보다 작으면(mm) 잘못 누른 것으로 보고 내 양으로 남기지 않는다
const AUTO = 0.4; // '동전만큼 채우기'의 빠르기
const USUAL = 10; // 짜기 전에 보여 주는 크기(mm). 한국 환자 조사에서 가장 많이 고른 1cm

/** AI가 답에서 말한 만큼. size가 없으면 얼마인지 말한 적이 없는 AI */
export type Told = { ai: string; answers: number; doses: number; part: number; size?: string; week?: string; href: string };

type Props = { title: ReactNode; intro?: ReactNode; item?: Item; received?: number; items?: Item[]; week?: string; ais?: Told[] };

export function Squeeze({ title, intro, item, received, items = [], week = "이번 주", ais = [] }: Props) {
  const [pick, setPick] = useState<Item>(item ?? ANY);
  const [tube] = useSaved<Tube>("tube");
  const spf = pick.spf ?? 50; // 답에 SPF가 없던 제품
  const [part, setPart] = useState(0);
  const [mode, setMode] = useState<"idle" | "hold" | "auto" | "done" | "rub">("idle");
  const [sent, setSent] = useState("");
  const [log, saveLog] = useSaved<Mine[]>("log");
  const [scale] = useScale();
  const now = useRef(0);
  const [turn, setTurn] = useState(-1); // AI 말대로 바르는 동안 몇 번째 AI인지
  const told = ais[turn] as Told | undefined;
  const [filled, setFilled] = useState(false); // 내 양 위에 동전만큼 마저 채운 것
  const before = (log ?? []).filter((d) => d.date !== today()); // 하루에 하나만 남긴다
  const running = mode === "hold" || mode === "auto";
  // 얼굴에 바르는 동안: 얼마나 발렸는지, 저절로 바르는지, 얇게 폈는지, 내 얼굴(앞 카메라)인지
  const [skin, setSkin] = useState<Spread>({ percent: 0, over: false, bare: [] });
  const [self, setSelf] = useState(false), [thin, setThin] = useState(false), [camera, setCamera] = useState(false), [noCamera, setNoCamera] = useState(false);

  // 기억해 둔 통이 있으면 그 통으로 짠다
  useEffect(() => {
    if (tube && !item) setPick(items.find((i) => i.name === tube.name) ?? { name: tube.name, ml: tube.ml, spf: tube.spf });
  }, [tube]);

  // 누르는 동안 한 프레임씩 짠다
  useEffect(() => {
    if (!running) return;
    let frame = 0, last = performance.now();
    const stop = mode === "auto" ? 1 : MAX;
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

  // 창을 벗어나면 손을 뗀 것으로 본다
  useEffect(() => {
    addEventListener("blur", finish);
    return () => removeEventListener("blur", finish);
  });

  /** 500원 동전만큼 저절로 마저 짠다 */
  function auto() {
    setFilled(true);
    setMode("auto");
  }
  /** 다음 AI가 말한 만큼 얼굴에 바른다 */
  function listen(next: number) {
    setSkin({ percent: 0, over: false, bare: [] });
    setTurn(next);
    setMode("rub");
  }
  function start() {
    if (running || now.current >= MAX) return;
    if (filled) now.current = 0; // 저절로 짠 것 위에 이어 짜면 내 양이 아니다
    setFilled(false);
    if (!now.current) now.current = 0.012;
    setSent("");
    setMode("hold");
  }
  function finish() {
    if (!running) return;
    // 적는 mm와 계산하는 크기를 같게 해, 화면과 보낸 글의 SPF가 어긋나지 않게 한다
    if (mode === "hold") now.current = partOf(Math.round(mmOf(now.current)));
    if (mode === "auto") (now.current = 1), navigator.vibrate?.(30); // 도중에 누르면 끝까지 건너뛴다
    // 저절로 짠 것은 내 양이 아니므로 직접 짠 것만 남긴다
    else if (mmOf(now.current) >= LEAST) saveLog([...before, { mm: Math.round(mmOf(now.current)), date: today() }].slice(-7));
    setPart(now.current);
    setMode("done");
  }
  /** 사진으로 잰 진짜 크림. 짠 것과 똑같이 이어 간다 */
  function measured(size: number) {
    now.current = partOf(size);
    setPart(now.current);
    setFilled(false);
    setSent("");
    setMode("done");
    saveLog([...before, { mm: size, date: today() }].slice(-7));
  }
  /** 짠 크림을 얼굴에 바르기 시작한다 */
  function face(mine = false) {
    setSkin({ percent: 0, over: false, bare: [] });
    setSent("");
    setSelf(false);
    setThin(false);
    setNoCamera(false);
    setCamera(mine);
    setMode("rub");
  }
  /** 얼굴 위에서 동전만큼 더 짜서 저절로 다 바른다 */
  function fill() {
    now.current = 1;
    setPart(1);
    setFilled(true);
    setThin(false);
    setSelf(true);
  }
  function again() {
    now.current = 0;
    setPart(0);
    setTurn(-1);
    setCamera(false);
    setFilled(false);
    setSent("");
    setMode("idle");
  }
  async function send() {
    const url = `${location.origin}/s/${mm}`;
    const text = received
      ? `나는 ${mm}mm, SPF ${spfLeft(spf, partOf(mm))}. 보내 준 것은 ${received}mm, SPF ${spfLeft(spf, partOf(received))}. 통에는 둘 다 ${label}이래요.`
      : `내 선크림은 지름 ${mm}mm, ${percentOf(partOf(mm)) < 100 ? `제대로 바르면 얼굴의 ${percentOf(partOf(mm))}%에서 끝나요` : "얼굴 전체에 발려요"}. 통에는 SPF ${label}인데 다 펴면 ${spfLeft(spf, partOf(mm))}래요. 얼마나 짜는지 보내 주세요.`;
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
  const shown = part ? mmOf(part) : received ?? log?.at(-1)?.mm ?? USUAL;
  const range = spfLeft(spf, partOf(shown));
  const enough = part >= 0.95;
  const mine = log?.at(-1)?.date === today() ? log.at(-1)!.mm : 0; // 오늘 직접 짠 크기. 저절로 채운 것은 남기지 않는다
  const small = mm < LEAST;
  const nth = filled && mine ? Math.min(timesOf(mine), Math.ceil(part / partOf(mine))) : 0; // 채우는 동안 내 크기로 몇 번째인지
  const last = before.at(-1), grew = last ? mm - last.mm : 0;
  const result = small
    ? `아직 ${mm}mm입니다. 평소만큼 나올 때까지 누르고 계세요.`
    : filled
      ? mine ? `여기까지가 500원어치, 내가 짠 ${mine}mm의 ${timesOf(mine)}배입니다.` : "여기까지가 500원어치입니다."
    : received
      ? `받은 ${received}mm는 SPF ${spfLeft(spf, partOf(received))}, 나는 ${mm}mm로 ${range}입니다. ${enough ? `통에 적힌 ${label}만큼 짰습니다.` : partOf(received) >= 0.95 ? "나만 덜 짰습니다." : `통에는 둘 다 ${label}입니다.`}`
    : enough
      ? `지름 ${mm}mm. 이만큼 발라야 통에 적힌 SPF ${label}입니다.`
      : `지름 ${mm}mm(${last && grew ? `${pastText(last.date)}보다 ${Math.abs(grew)}mm ${grew > 0 ? "큼" : "작음"}` : `${(fullGram("여성") * partOf(mm)).toFixed(2)}g`}). ${timesOf(mm)}번 짜야 통에 적힌 SPF입니다.`;

  const whole = part >= 0.95;
  const rubbed = told
    ? <>{told.size ? `${dayText(told.week!)} 주에 ${told.size}만큼이라고 했습니다. ${told.part < 0.95 ? `다 펴 바르면 SPF ${spfLeft(spf, told.part)}입니다.` : "얼굴 전체에 발립니다."}` : "얼마나 바르라는 말이 한 번도 없어서 맨얼굴입니다."} <a href={told.href} target="_blank" rel="noreferrer">GenRank.com 원문</a></>
    : thin
    ? <>{mm}mm를 얼굴 전체에 펴면 어디나 SPF {range}입니다. 500원 동전만큼이면 다 통에 적힌 대로입니다.</>
    : skin.over
      ? whole ? "500원어치는 얼굴 전체에 발립니다. 여기까지가 통에 적힌 SPF입니다." : <>{mm}mm는 얼굴의 {skin.percent}%에서 끝났습니다. 맨얼굴로 남은 곳은 {skin.bare.join(", ")}입니다.</>
      : self ? "" : camera ? "점선에 얼굴을 맞추고 화면을 문지르세요. 카메라 화면은 저장하거나 보내지 않습니다." : noCamera ? "카메라를 켜지 못했습니다. 브라우저에서 카메라를 허용하거나, 이 그림 얼굴에 바르세요." : "얼굴을 손가락으로 문지르세요. 짠 만큼만 발립니다.";

  return (
    <>
    <section className={`squeeze ${mode}`} style={scale ? ({ "--mm": `${scale}px` } as React.CSSProperties) : undefined}>
      <div className="body">
        <h1 className={mode === "rub" ? "sr" : undefined}>{title}</h1>
        <p className="label">
          {!part && !told && items.length ? (
            <Pick items={items} pick={pick} setPick={setPick} none={`AI가 권한 ${items.length}개에서 내 통 고르기`} />
          ) : (
            <small>{told ? <><b className="who">{told.ai} 말만 들으면</b>답 {told.answers}편 중 {told.doses}편이 얼마인지 말함</> : mode === "rub" ? (thin ? `같은 양을 얼굴 전체에 얇게 펴면 (통에는 ${label})` : `하얀 데만 통에 적힌 SPF ${label}`) : part ? (filled ? "500원 동전만큼이면" : `내가 짠 만큼 어림하면 (통에는 ${label})`) : item ? `${item.name}${item.spf ? "" : ", 답에 SPF가 없어 50으로 셈"}` : "통에 적힌 SPF는 짜는 만큼 바뀝니다"}</small>
          )}
          <span className="row">
          <span className={range.length > 4 && !(mode === "rub" && !thin) ? "num long" : "num"}>
            {mode === "rub" && !thin ? <><i>얼굴의</i> {skin.percent}%</> : <><i>{range !== label && <s aria-label={`통에는 ${label}`}>{label}</s>}SPF</i> {range}</>}
          </span>
          {mode === "idle" && partOf(shown) < 0.95 && <small>그만큼을 얼굴에<br />다 펴 바르면</small>}
          </span>
        </p>
      </div>
      <Shoulder />
      <div className="palm">
        <img className="hand" src="/art/hand.webp" width={498} height={1134} alt="" />
        <b className="stream" />
        {received && <i className="ring got" style={{ width: `calc(var(--mm) * ${received})`, height: `calc(var(--mm) * ${received})` }} />}
        <i className="ring on" />
        <Cream mm={shown} scale={scale} />
        {partOf(shown) < 0.45 && <span className="ringname">500원 동전</span>}
        {nth > 0 && <span className="full" aria-hidden="true">{nth}번째</span>}
        {(mode === "idle" || mode === "rub") && (
          <Face key={turn} part={told ? told.part : mode === "rub" ? part : partOf(shown)} live={mode === "rub"} self={self || !!told} thin={thin} camera={camera} onSpread={mode === "rub" ? setSkin : undefined} onNoCamera={() => (setCamera(false), setNoCamera(true))}>
            {mode === "idle" && <span className="until" style={{ top: `${(spread(partOf(shown)).end[1] + BRUSH) / H * 100}%` }}>{received ? `받은 ${received}mm` : log?.length ? `지난번 ${log.at(-1)!.mm}mm` : "절반이 짠 1cm"} <b>여기까지</b></span>}
          </Face>
        )}
      </div>
      <div className="hands">
        <p className="said" role="status">
          {sent ? sent : mode === "rub" ? rubbed : mode === "done" ? <><span className="sr">SPF {range}. </span>{result}{filled && mine > 0 && ` 기록은 ${mine}mm입니다.`}{!small && !filled && !received && mine > 0 && <> 기록했습니다. {tube ? <a href="#week">7일 기록 보기</a> : <a href="#alarm">내일 아침 알림 받기</a>}</>}</> : running ? "" : received ? `실선 고리가 받은 ${received}mm입니다. 내 것도 평소만큼 짜 보세요.` : <Before mine={log?.at(-1)} intro={intro} pick={pick} week={week} />}
        </p>
        {mode === "done" && !small ? (
          <button key="face" type="button" className="main wide" autoFocus onClick={() => face()}>
            얼굴에 발라 보기
          </button>
        ) : told ? (
          <button key="told" type="button" className="main wide" autoFocus onClick={() => (ais[turn + 1] ? listen(turn + 1) : again())}>
            {ais[turn + 1] ? `다음 AI, ${ais[turn + 1].ai}` : "이제 내가 짜 보기"}
          </button>
        ) : mode === "rub" ? (
          skin.over && whole ? (
            <a key="alarm" className="main wide" href="#alarm">내일 아침 알림 받기</a>
          ) : (
            <button key="rub" type="button" className="main wide" disabled={self && !skin.over} onClick={() => (setSent(""), thin ? fill() : skin.over ? setThin(true) : setSelf(true))}>
              {thin ? "동전만큼 더 짜서 바르기" : skin.over ? "얼굴 전체에 얇게 펴 보기" : "저절로 바르기"}
            </button>
          )
        ) : (
        <button
          key="press"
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
          {mode === "auto" ? "500원만큼 짜는 중" : mode === "hold" ? "평소만큼 나왔으면 떼세요" : part >= MAX ? "다 짰습니다" : part && !filled ? "누르면 더 나옵니다" : "누르고 있으면 나옵니다"}
        </button>
        )}
        <div className="next">
          {told ? (
            <>
              <button type="button" className="text" onClick={again}>
                내가 짜기
              </button>
              <a className="text" href="#faces">{ais.length}곳 함께 보기</a>
            </>
          ) : mode === "rub" ? (
            <>
              <button type="button" className="text" onClick={() => face(!camera)}>
                {camera ? "그림 얼굴에 바르기" : "내 얼굴에 바르기"}
              </button>
              <button type="button" className="text" onClick={again}>
                다시 짜기
              </button>
              {!filled && (
                <button type="button" className="text" onClick={send}>
                  {received ? "답장 보내기" : "내 양 보내기"}
                </button>
              )}
            </>
          ) : mode === "done" ? (
            <>
              {!enough && (
                <button type="button" className="text" onClick={auto}>
                  동전만큼 채우기
                </button>
              )}
              <button type="button" className="text" onClick={again}>
                다시 짜기
              </button>
              {!small && !filled && (
                <button type="button" className="text" onClick={send}>
                  {received ? "답장 보내기" : "내 양 보내기"}
                </button>
              )}
            </>
          ) : (
            <>
              <Photo spf={spf} onDone={measured} />
              {ais.length > 0 && !running && (
                <button type="button" className="text" onClick={() => listen(0)}>
                  AI 말대로 바르기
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
