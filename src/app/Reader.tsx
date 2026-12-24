"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { QUESTIONS, type Named, type Purpose, type SignKind } from "@/lib/sign";
import { NoteList } from "./Notes";
import { keep, useNotes } from "./notes";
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

export type Gone = { name: string; sign: SignKind; path?: string };
/** town: 이 동네의 주소, 이름, 답의 주와 GenRank.com 링크. only: 이름 하나만 보는 화면 */
type Town = { slug: string; label: string; week: string; weekText: string; link: string };
type Props = { names?: Named[]; gone?: Gone[] | null; town?: Town; only?: boolean; asOf: string; models?: Record<string, string> };

export function Reader({ names = [], gone, town, only = false, asOf, models = {} }: Props) {
  const [picked, setPicked] = useState<number | null>(only ? 0 : null); // AI가 부른 이름
  const [shape, setShape] = useState(0); // 간판 모양
  const [purpose, setPurpose] = useState<Purpose>("diagnosis");
  const [copied, setCopied] = useState("");
  const [sent, setSent] = useState(false);
  const [notes, save] = useNotes();
  const line = useRef<HTMLParagraphElement>(null);
  const row = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (town) keep("sign-town", { slug: town.slug, label: town.label, week: town.week });
  }, [town?.slug, town?.week]);

  // 좁은 화면에서는 고른 이름 바로 아래에 답이 펼쳐진다. 위쪽 답이 접히며 밀린 자리를 되돌린다
  useEffect(() => {
    if (!only && picked !== null && matchMedia("(max-width: 899px)").matches) row.current?.scrollIntoView({ block: "start" });
  }, [picked, only]);

  const one = picked === null ? null : names[picked];
  const record = one?.record ?? null;
  const sign = one ? one.sign : SHAPES[shape].sign;
  const meaning = MEANING[sign];
  // 이름은 AI가 잘못 적었을 수도 있다. 자료로 확인되지 않으면 단정하지 않는다
  const unsure = one !== null && (sign === "named" || sign === "titled") && !record?.specialists;
  const question = QUESTIONS[sign][purpose];
  const spot = record?.place ?? town?.label ?? "";
  const answered = one && notes.find((n) => n.name === one.name && n.place === spot);

  const source = town && (
    <a href={town.link} target="_blank" rel="noreferrer">
      GenRank.com에서 답 보기(측정 주 {town.weekText})
    </a>
  );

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
    save(answered?.reply === text ? rest : [{ name: one.name, place: spot, reply: text, path: one.path, date: `${today.getMonth() + 1}월 ${today.getDate()}일` }, ...rest].slice(0, 30));
  };

  const send = async () => {
    if (!one?.path) return;
    const url = new URL(one.path, location.href).href;
    if (navigator.share) return navigator.share({ title: `${one.name} 간판 읽기`, url }).catch(() => {}); // 보내지 않고 닫은 경우
    await navigator.clipboard.writeText(url).then(() => setSent(true), () => {});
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
                <dd>
                  “{one.quote.text}” {source}
                </dd>
              </>
            ) : town && (
              <>
                <dt>이 이름을 부른 AI</dt>
                <dd>
                  {one.models.length > 0 ? one.models.map((m) => models[m] ?? m).join(", ") : `이번 주 ${town.label} 피부과를 물은 답에는 없었습니다.`} {source}
                </dd>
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
            {copied === question ? "복사됨" : "문장 복사"}
          </button>
          {record && (
            <a className="btn" href={`https://map.kakao.com/link/search/${encodeURIComponent(`${record.place} ${one!.name}`)}`} target="_blank" rel="noreferrer">
              지도
            </a>
          )}
          {one?.path && (
            <button type="button" className="btn" onClick={send}>
              {sent ? "주소 복사됨" : "이 간판 보내기"}
            </button>
          )}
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

  if (only && one)
    return (
      <div className="only">
        <Board as="h1" name={one.name} sign={sign} small={sign === "plain"} />
        {answer}
      </div>
    );

  return (
    <>
      {names.length > 0 ? (
        <section className="field night directory" id="names">
          <h2>AI가 부른 이름 {names.length}개</h2>
          {town && (
            <p className="from">
              {names.some((n) => n.fresh) && `지난주에 없던 이름 ${names.filter((n) => n.fresh).length}개에 ‘새로 걸림’을 붙였습니다. `}
              {source}
            </p>
          )}
          <ul>
            {names.map((n, i) => (
              <Fragment key={n.name + (n.record?.tel ?? "")}>
                <li ref={picked === i ? row : undefined}>
                  <Bar n={n} open={picked === i} onOpen={() => setPicked(i)} />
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
          {gone && gone.length > 0 && (
            <div className="gone">
              <h3>지난주에는 불렸고 이번 주에는 내려간 이름</h3>
              <ul>
                {gone.map((g) => (
                  <li key={g.name + g.path}>{g.path ? <Link href={g.path} prefetch={false}>{g.name}</Link> : g.name}</li>
                ))}
              </ul>
            </div>
          )}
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

      {names.length > 0 && notes.length > 0 && (
        <section className="field paper notes">
          <h2>내가 물어본 곳</h2>
          <NoteList notes={notes} save={save} />
          <p>이 기기에만 저장됩니다. 첫 화면에서도 이어서 볼 수 있습니다.</p>
        </section>
      )}
    </>
  );
}

/** 목록의 간판 하나. 주소가 있으면 링크라서 새 탭으로 열 수도 있고, 그냥 누르면 그 자리에서 불이 켜진다 */
function Bar({ n, open, onOpen }: { n: Named; open: boolean; onOpen: () => void }) {
  const inside = (
    <>
      <span>
        <SignName name={n.name} sign={n.sign} />
      </span>
      <em>
        {n.fresh && <b>새로 걸림</b>} {n.record?.place}
      </em>
    </>
  );
  const className = `bar-sign ${colorOf(n.sign)}`;
  if (!n.path)
    return (
      <button type="button" className={className} aria-expanded={open} onClick={onOpen}>
        {inside}
      </button>
    );
  return (
    <a
      href={n.path}
      className={className}
      aria-expanded={open}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onOpen();
      }}
    >
      {inside}
    </a>
  );
}
