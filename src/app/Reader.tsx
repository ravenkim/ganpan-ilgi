"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { QUESTIONS, type Named, type Purpose, type SignKind } from "@/lib/sign";
import { Board, SignName, colorOf } from "./Sign";

const SHAPES: { sign: SignKind; name: string; small: boolean }[] = [
  { sign: "named", name: "○○피부과의원", small: false },
  { sign: "plain", name: "○○의원", small: true },
  { sign: "titled", name: "피부과 전문의 ○○의원", small: false },
];

const MEANING: Record<SignKind, { says: string; note: string }> = {
  named: { says: "문을 연 의사가 피부과 전문의입니다.", note: "전문의가 연 곳만 과목을 이름 안에 넣을 수 있습니다. 오늘 진료하는 의사는 다를 수 있으니 그것만 물어보세요." },
  plain: { says: "이름만으로는 전문의가 있는지 알 수 없습니다.", note: "‘진료과목 피부과’는 피부과를 본다는 뜻입니다. 전문의가 아닌 의사도 피부를 진료할 수 있습니다." },
  titled: { says: "문을 연 의사가 피부과 전문의라고 적은 간판입니다.", note: "전문의가 연 곳은 이름 앞에 ‘피부과 전문의’를 붙일 수도 있습니다." },
  hospital: { says: "병원급은 이름으로 과를 알 수 없습니다.", note: "여러 과가 함께 있어 피부과가 있는지부터 물어보는 편이 빠릅니다." },
};

const REPLIES = ["전문의가 본다", "다른 의사가 본다", "확답이 없었다"] as const;
type Note = { name: string; place: string; reply: string; date: string };
const STORE = "sign-notes";

type Props = { names?: Named[]; region?: string; asOf: string; models?: Record<string, string> };

export function Reader({ names = [], region = "", asOf, models = {} }: Props) {
  const [picked, setPicked] = useState<number | null>(null); // AI가 부른 이름
  const [shape, setShape] = useState(0); // 간판 모양
  const [purpose, setPurpose] = useState<Purpose>("diagnosis");
  const [copied, setCopied] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const line = useRef<HTMLParagraphElement>(null);
  const row = useRef<HTMLLIElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]");
      if (Array.isArray(saved)) setNotes(saved);
    } catch {} // 저장소를 막아 둔 브라우저에서는 기록 없이 쓴다
  }, []);

  // 좁은 화면에서는 고른 이름 바로 아래에 답이 펼쳐진다. 위쪽 답이 접히며 밀린 자리를 되돌린다
  useEffect(() => {
    if (picked !== null && matchMedia("(max-width: 899px)").matches) row.current?.scrollIntoView({ block: "start" });
  }, [picked]);

  const save = (next: Note[]) => {
    setNotes(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {}
  };

  const one = picked === null ? null : names[picked];
  const record = one?.record ?? null;
  const sign = one ? one.sign : SHAPES[shape].sign;
  const meaning = MEANING[sign];
  // 이름은 AI가 잘못 적었을 수도 있다. 자료로 확인되지 않으면 단정하지 않는다
  const unsure = one !== null && (sign === "named" || sign === "titled") && !record?.specialists;
  const question = QUESTIONS[sign][purpose];
  const spot = record?.place ?? region;
  const answered = one && notes.find((n) => n.name === one.name && n.place === spot);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(question);
      setCopied(question);
    } catch {
      if (line.current) getSelection()?.selectAllChildren(line.current); // 복사가 막히면 문장을 골라 둔다
    }
  };

  const reply = (text: string) => {
    if (!one) return;
    const rest = notes.filter((n) => !(n.name === one.name && n.place === spot));
    const today = new Date();
    save(answered?.reply === text ? rest : [{ name: one.name, place: spot, reply: text, date: `${today.getMonth() + 1}월 ${today.getDate()}일` }, ...rest].slice(0, 30));
  };

  const answer = (
    <div className="answer">
      <div className="verdict" aria-live="polite">
        <h3>{unsure ? `이름대로라면 ${meaning.says}` : meaning.says}</h3>
        <p>{meaning.note}</p>
        {one && (
          <dl className="record">
            <dt>{asOf} 신고 자료</dt>
            {record === null ? (
              <dd>
                <strong>모름.</strong> 이 이름과 하나로 이어지는 곳을 찾지 못했습니다.
              </dd>
            ) : record.specialists > 0 ? (
              <dd>
                의사 {record.doctors}명 가운데 <strong>피부과 전문의 {record.specialists}명</strong>
              </dd>
            ) : (
              <dd>
                의사 {record.doctors}명. <strong>피부과 전문의는 자료에 없음.</strong> 그 뒤에 바뀌었을 수 있습니다.
              </dd>
            )}
            {one.quote ? (
              <>
                <dt>{models[one.quote.model] ?? "AI"}의 답</dt>
                <dd>“{one.quote.text}”</dd>
              </>
            ) : (
              <>
                <dt>이 이름을 부른 AI</dt>
                <dd>{one.models.map((m) => models[m] ?? m).join(", ")}</dd>
              </>
            )}
          </dl>
        )}
      </div>

      <div className="ask">
        <fieldset className="purpose">
          <legend>전화해서 물을 말</legend>
          {(["diagnosis", "procedure"] as const).map((p) => (
            <label key={p}>
              <input type="radio" name="purpose" checked={purpose === p} onChange={() => setPurpose(p)} />
              {p === "diagnosis" ? "진료 받으려고" : "시술 받으려고"}
            </label>
          ))}
        </fieldset>
        <p className="line" ref={line} aria-live="polite">
          {question}
        </p>
        <div className="actions">
          {record?.tel && (
            <a className="btn main" href={`tel:${record.tel}`}>
              {record.tel} 전화
            </a>
          )}
          <button type="button" className={record?.tel ? "btn" : "btn main"} onClick={copy}>
            {copied === question ? "복사했습니다" : "문장 복사"}
          </button>
        </div>
        {one && (
          <div className="reply" role="group" aria-label="전화해 보니">
            <span>전화해 보니</span>
            {REPLIES.map((r) => (
              <button key={r} type="button" aria-pressed={answered?.reply === r} onClick={() => reply(r)}>
                {r}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {names.length > 0 ? (
        <section className="field night directory" id="names">
          <h2>AI가 부른 이름 {names.length}개</h2>
          <ul>
            {names.map((n, i) => (
              <Fragment key={n.name + (n.record?.tel ?? "")}>
                <li ref={picked === i ? row : undefined}>
                  <label className={`bar-sign ${colorOf(n.sign)}`}>
                    <input type="radio" name="clinic" checked={picked === i} onChange={() => setPicked(i)} />
                    <span>
                      <SignName name={n.name} sign={n.sign} />
                    </span>
                    {n.record && <em>{n.record.place}</em>}
                  </label>
                </li>
                {picked === i && one && (
                  <li className="opened">
                    <div>
                      <Board name={one.name} sign={sign} small={sign === "plain" && record !== null} />
                      {answer}
                    </div>
                  </li>
                )}
              </Fragment>
            ))}
            {!one && (
              <li className="opened waiting">
                <div>
                  <Board name="들은 이름을 고르세요" sign="plain" />
                  <p>초록 간판은 이름 안에 ‘피부과’가 있는 곳입니다. 이름을 고르면 신고된 전문의 수와 전화해서 물을 말이 나옵니다.</p>
                  <p>
                    목록에 없는 곳이라면 <Link href="/#signs">간판 모양으로 읽기</Link>
                  </p>
                </div>
              </li>
            )}
          </ul>
        </section>
      ) : (
        <section className="field paper" id="signs">
          <h2>어떤 간판을 보셨나요?</h2>
          <p className="side">병원 이름을 몰라도 됩니다. 본 간판과 같은 모양을 고르면 뜻과 전화해서 물을 말이 나옵니다.</p>
          <div className="kinds" role="radiogroup" aria-label="간판 모양">
            {SHAPES.map((s, i) => (
              <div key={s.sign} className={`kind ${colorOf(s.sign)}${shape === i ? " open" : ""}`}>
                <label className="spine">
                  <input type="radio" name="shape" checked={shape === i} onChange={() => setShape(i)} />
                  <span>
                    <SignName name={s.name} sign={s.sign} small={s.small} />
                  </span>
                </label>
                {shape === i && (
                  <div className="inside">
                    <Board name={s.name} sign={s.sign} small={s.small} />
                    {answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {notes.length > 0 && (
        <section className="field paper notes">
          <h2>내가 물어본 곳</h2>
          <ul>
            {notes.map((n) => (
              <li key={n.name + n.place}>
                <strong>{n.name}</strong>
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
          <p>이 기기에만 저장됩니다.</p>
        </section>
      )}
    </>
  );
}
