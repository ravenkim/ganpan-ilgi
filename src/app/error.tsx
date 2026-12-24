"use client";

/** 예상하지 못한 오류. API 한도나 장애처럼 예상한 경우는 각 화면이 직접 안내한다. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="yellow problem" role="alert">
      <h1>화면을 표시하지 못했습니다</h1>
      <p className="lead">다시 시도해도 같으면 처음 화면에서 다시 열어 주세요. 저장한 통은 지워지지 않습니다.</p>
      <button type="button" className="main" onClick={reset}>
        다시 시도
      </button>
      <a className="text" href="/">
        처음 화면
      </a>
    </section>
  );
}
