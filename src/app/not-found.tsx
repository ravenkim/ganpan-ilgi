import Link from "next/link";

export default function NotFound() {
  return (
    <section className="field paper problem">
      <h1>없는 지역입니다</h1>
      <p>AI 답을 재는 72개 지역만 열 수 있습니다.</p>
      <Link className="btn main" href="/#regions">
        지역 고르기
      </Link>
    </section>
  );
}
