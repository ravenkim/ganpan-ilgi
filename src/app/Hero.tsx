"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Hit } from "@/lib/clinics";
import { readSign } from "@/lib/sign";
import { SignName, colorOf } from "./Sign";

type Fact = { total: number; withSpecialist: number };
const n = (value: number) => value.toLocaleString("ko-KR");

/** 첫 화면. 들은 이름을 적으면 그 이름이 맞는 간판에 걸리고 다른 간판은 꺼진다. */
export function Hero({ named, unnamed }: { named: Fact; unnamed: Fact }) {
  const [typed, setTyped] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const name = typed.trim().replace(/\s+/g, " ");
  const on = name.length >= 2;
  const sign = readSign(name);
  const up = sign === "named" || sign === "titled"; // 위 초록 간판에 걸리는 이름

  useEffect(() => {
    setHits(null);
    if (!on) return;
    const stop = new AbortController();
    const wait = setTimeout(
      () =>
        fetch(`/api/find?q=${encodeURIComponent(name)}`, { signal: stop.signal })
          .then((r) => r.json())
          .then(setHits, () => {}), // 찾지 못해도 간판 읽기는 그대로 된다
      180,
    );
    return () => {
      clearTimeout(wait);
      stop.abort();
    };
  }, [name, on]);

  return (
    <section className="hero">
      <div className={`stage${on ? (up ? " up" : " down") : ""}`}>
        <picture>
          <source media="(max-width: 599px)" srcSet="/art/hero-tall-off.webp" />
          <img src="/art/hero-wide-off.webp" alt="" />
        </picture>
        <picture className="lit" key={on ? (up ? "up" : "down") : "both"}>
          <source media="(max-width: 599px)" srcSet="/art/hero-tall.webp" />
          <img src="/art/hero-wide.webp" alt="밤에 불이 켜진 초록 간판과 흰 간판" fetchPriority="high" />
        </picture>
        <h1>
          <span className="upper">‘피부과의원’과</span> <span className="lower">‘의원’은 다릅니다</span>
        </h1>
        {on && (
          <p className={`typed ${up ? "upper" : "lower"}`} style={{ "--len": Math.max([...name].length, 7) } as React.CSSProperties}>
            <SignName name={name} sign={sign} />
          </p>
        )}
        <p className="count upper">
          {n(named.total)}곳 중 <b>{n(named.withSpecialist)}곳</b>에 <br />
          피부과 전문의가 있습니다
        </p>
        <p className="count lower">
          {on && sign === "hospital" ? (
            "병원은 이름으로 과를 알 수 없습니다"
          ) : (
            <>
              {n(unnamed.total)}곳 중 <b>{n(unnamed.withSpecialist)}곳</b>에 <br />
              피부과 전문의가 있습니다
            </>
          )}
        </p>
      </div>
      <form
        className="hero-foot"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          e.currentTarget.querySelector<HTMLAnchorElement>(".hits a")?.click();
        }}
      >
        <label className="say">
          <span>AI가 알려 준 병원 이름을 적어 보세요</span>
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={30} placeholder="○○피부과의원" autoComplete="off" enterKeyHint="search" />
        </label>
        <div className="hits" aria-live="polite">
          {!on ? (
            <>
              <p>‘피부과’는 피부과 전문의가 문을 연 의원만 이름에 넣을 수 있습니다. 전화하기 전에 간판부터 읽어 보세요.</p>
              <a className="btn sun" href="#regions">
                동네로 찾기
              </a>
            </>
          ) : hits?.length ? (
            <ul>
              {hits.map((h) => (
                <li key={h.path}>
                  <Link className={colorOf(h.sign)} href={h.path} prefetch={false}>
                    <b>{h.name}</b> <span>{h.where}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            hits && (
              <p>
                신고 자료에는 이 이름이 없습니다. 이름이 맞다면 {up ? "피부과 전문의가 연 곳이지만" : "전문의가 있는지는 알 수 없으니"} 전화해서 확인하세요. <a href="#signs">물을 말 보기</a>
              </p>
            )
          )}
        </div>
      </form>
    </section>
  );
}
