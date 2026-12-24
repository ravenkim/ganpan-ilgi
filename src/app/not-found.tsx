import Link from "next/link";

export default function NotFound() {
  return (
    <section className="yellow problem">
      <h1>여기에는 짠 것이 없습니다</h1>
      <p className="lead">이번 주 AI 답에서 빠진 제품이거나 잘못된 주소입니다. 제품 목록은 매주 일요일에 바뀝니다.</p>
      <Link className="main" href="/#products" prefetch={false}>
        이번 주 제품 보기
      </Link>
    </section>
  );
}
