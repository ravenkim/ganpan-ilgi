import Link from "next/link";

/** 다른 화면과 아래 내용으로 가는 줄. 넓은 화면은 맨 위, 휴대폰은 짜기 바로 아래, 그리고 어디서나 맨 끝에 있다. */
export function Links({ className }: { className?: string }) {
  return (
    <nav className={className} aria-label="바로 가기">
      <Link href="/ai" prefetch={false}>AI 답</Link>
      <Link href="/#tube" prefetch={false}>쓰던 통</Link>
      <Link href="/p" prefetch={false}>제품</Link>
      <Link href="/#questions" prefetch={false}>질문</Link>
      <Link href="/#how" prefetch={false}>계산법</Link>
    </nav>
  );
}
