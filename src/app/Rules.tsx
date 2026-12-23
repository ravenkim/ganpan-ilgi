import { AS_OF, FACTS } from "@/lib/regions";
import { Sign } from "./Sign";

const n = (value: number) => value.toLocaleString("ko-KR");

/** 간판에 무엇을 적을 수 있는지. 조문은 2026-12-23에 국가법령정보센터에서 읽었다(2026-12-10 시행본). */
export function Rules() {
  return (
    <section className="rules" id="rules">
      <h2>간판에는 이렇게만 적을 수 있습니다</h2>
      <dl>
        <div>
          <dt>
            <Sign name="○○피부과의원" sign="named" mini />
          </dt>
          <dd>문을 연 의사가 전문의일 때만 고유 이름과 ‘의원’ 사이에 과목을 넣습니다. (제40조 제4호)</dd>
        </div>
        <div>
          <dt>
            <Sign name="○○의원" sign="plain" small mini />
          </dt>
          <dd>진료하는 과목은 ‘진료과목’이라는 글자와 함께, 이름 글자 크기의 절반 이내로 적습니다. (제41조 제4항, 제42조)</dd>
        </div>
      </dl>
      <p>
        {AS_OF} 신고 자료로 세어 보면, 피부과를 보는 의원 가운데 이름에 ‘피부과’가 있는 {n(FACTS.named.total)}곳 중 {n(FACTS.named.withSpecialist)}곳에 피부과 전문의가 있습니다. 이름에 없는 {n(FACTS.unnamed.total)}곳 중에는 {n(FACTS.unnamed.withSpecialist)}곳뿐입니다. 넣을 수 있다는 규칙이지 넣어야 한다는 규칙은 아니어서, 이름에 없어도 전문의가 있는 곳이 있습니다.
      </p>
      <p>
        근거:{" "}
        <a href="https://www.law.go.kr/법령/의료법시행규칙/제40조" target="_blank" rel="noreferrer">
          의료법 시행규칙 제40조~제42조
        </a>{" "}
        (2026년 12월 10일 시행)
      </p>
    </section>
  );
}
