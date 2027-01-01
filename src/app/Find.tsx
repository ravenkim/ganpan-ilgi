"use client";
import { type ReactNode, useId, useRef, useState } from "react";
import Link from "next/link";

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, "");

/** 아래에 놓인 제품 목록에서 이름으로 찾는다. 목록은 서버가 만든 그대로 두고 맞지 않는 줄만 감춘다. */
export function Find({ children }: { children: ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [left, setLeft] = useState(0);
  function find(next: string) {
    setText(next);
    let n = 0;
    box.current!.querySelectorAll("li").forEach((li) => {
      li.hidden = !plain(li.querySelector("a")!.textContent!).includes(plain(next));
      if (!li.hidden) n++;
    });
    setLeft(n);
  }
  return (
    <>
      <div className="find">
        <label htmlFor={id}>쓰는 선크림 찾기</label>
        <input id={id} type="search" enterKeyHint="search" placeholder="예: 닥터지" value={text} onChange={(e) => find(e.target.value)} />
        <p role="status">
          {!plain(text) ? "" : left ? `${left}개 찾았습니다.` : <>‘{text.trim()}’ 선크림은 이번 주 AI 답에 없습니다. <Link href="/" prefetch={false}>목록에 없어도 SPF 50으로 짜 보기</Link></>}
        </p>
      </div>
      <div ref={box} className={plain(text) ? "found-in on" : "found-in"}>{children}</div>
    </>
  );
}
