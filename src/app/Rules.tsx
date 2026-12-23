import { AS_OF, FACTS } from "@/lib/regions";

/** 간판에 무엇을 적을 수 있는지. 조문은 2026-12-23에 국가법령정보센터에서 읽었다(2026-12-10 시행본). */
export function Rules() {
  return (
    <section className="field green rules" id="rules">
      <h2>
        이름 칸은
        <br />
        법으로 정해져 있습니다
      </h2>
      <div className="rule">
        <p className="spec" data-ui>
          ○○<b>피부과</b>의원
        </p>
        <p>문을 연 의사가 전문의일 때만 고유 이름과 ‘의원’ 사이에 과목을 넣습니다. (제40조 제4호)</p>
      </div>
      <div className="rule">
        <p className="spec" data-ui>
          ○○의원 <small>진료과목 피부과</small>
        </p>
        <p>진료하는 과목은 ‘진료과목’이라는 글자와 함께, 이름 글자 크기의 절반 이내로 적습니다. (제41조 제4항, 제42조)</p>
      </div>
      <p className="side">
        넣을 수 있다는 규칙이지 넣어야 한다는 규칙은 아닙니다. 이름에 없어도 피부과 전문의가 있는 의원이 {FACTS.unnamed.withSpecialist}곳 있습니다. 곳 수는 피부과를 보는 의원을 {AS_OF} 신고 자료로 센 값입니다.
      </p>
      <p>
        <a href="https://www.law.go.kr/법령/의료법시행규칙/제40조" target="_blank" rel="noreferrer">
          의료법 시행규칙 제40조~제42조 보기 (2026년 12월 10일 시행)
        </a>
      </p>
    </section>
  );
}
