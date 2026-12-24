/** 제품과 질문 화면을 처음 여는 동안 보인다(각 폴더의 loading.tsx). 첫 화면은 미리 만들어 두므로 쓰지 않는다. */
export default function Reading() {
  return (
    <section className="yellow problem" role="status">
      <p className="answer">이번 주 AI 답을 읽는 중입니다</p>
      <p className="lead">처음 여는 제품은 몇 초 걸립니다. 15초가 넘으면 이유를 알려 드립니다.</p>
    </section>
  );
}
