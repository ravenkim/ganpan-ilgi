"use client";

/** 예상하지 못한 오류. API 한도나 장애처럼 예상한 경우는 지역 화면이 직접 안내한다. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="field paper problem" role="alert">
      <h1>화면을 표시하지 못했습니다</h1>
      <p>다시 시도해도 같으면 처음 화면에서 지역을 다시 골라 주세요.</p>
      <button type="button" className="btn main" onClick={reset}>
        다시 시도
      </button>
      <a className="btn" href="/">
        처음 화면
      </a>
    </section>
  );
}
