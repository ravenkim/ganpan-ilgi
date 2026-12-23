import Link from "next/link";
import { AS_OF, FACTS, REGIONS, sidoOf, townOf, type Region } from "@/lib/regions";
import { Lights } from "./Lights";
import { Reader } from "./Reader";
import { Rules } from "./Rules";

const ORDER = ["서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
const byName = (a: Region, b: Region) => Number(!!a.sido) - Number(!!b.sido) || townOf(a).localeCompare(townOf(b), "ko"); // 시·도 전체를 맨 앞에
const groups = ORDER.map((sido) => [sido, REGIONS.filter((r) => sidoOf(r) === sido).sort(byName)] as [string, Region[]]).filter(([, list]) => list.length);

// 2026-12-20 주, 14개 지역의 답을 이 앱의 코드로 센 값. 서로 다른 병의원 기준이다.
const SURVEY = { answers: 84, matched: 265, none: 127, check: 44, sign: 7 };

const n = (value: number) => value.toLocaleString("ko-KR");

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="stage">
          <picture>
            <source media="(max-width: 599px)" srcSet="/art/hero-tall-off.webp" />
            <img src="/art/hero-wide-off.webp" alt="" />
          </picture>
          <picture className="lit">
            <source media="(max-width: 599px)" srcSet="/art/hero-tall.webp" />
            <img src="/art/hero-wide.webp" alt="밤에 불이 켜진 초록 간판과 흰 간판" fetchPriority="high" />
          </picture>
          <h1>
            <span className="upper">‘피부과의원’과</span> <span className="lower">‘의원’은 다릅니다</span>
          </h1>
          <p className="count upper">
            {n(FACTS.named.total)}곳 중 <b>{n(FACTS.named.withSpecialist)}곳</b>에 <br />
            피부과 전문의가 있습니다
          </p>
          <p className="count lower">
            {n(FACTS.unnamed.total)}곳 중 <b>{n(FACTS.unnamed.withSpecialist)}곳</b>에 <br />
            피부과 전문의가 있습니다
          </p>
        </div>
        <div className="hero-foot">
          <p>‘피부과’는 피부과 전문의가 문을 연 의원만 이름에 넣을 수 있습니다. AI가 알려 준 곳에 전화하기 전에 간판부터 읽어 보세요.</p>
          <a className="btn sun" href="#regions">
            우리 동네 고르기
          </a>
        </div>
      </section>

      <Reader asOf={AS_OF} />

      <section className="field yellow regions" id="regions">
        <h2>우리 동네에서 AI가 부른 이름</h2>
        <p className="side">동네를 고르면 이번 주 AI 답에 나온 병의원 이름이 간판으로 걸립니다.</p>
        <dl>
          {groups.map(([sido, list]) => (
            <div key={sido}>
              <dt>{sido}</dt>
              <dd>
                {list.map((r) => (
                  <Link key={r.slug} href={`/${r.slug}`} prefetch={false}>
                    {townOf(r)}
                  </Link>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="field night proof">
        <h2>
          간판 얘기를 꺼낸 답은
          <br />
          {SURVEY.answers}편 중 {SURVEY.sign}편
        </h2>
        <p className="side">
          2026년 12월 20일 주에 14개 지역 피부과를 물은 AI 답입니다. 전문의인지 확인하라고 한 답은 {SURVEY.check}편이었지만, 이름으로 가리는 법까지 말한 답은 {SURVEY.sign}편이었습니다.
        </p>
        <Lights total={SURVEY.answers} lit={SURVEY.sign} label={`AI 답 ${SURVEY.answers}편 가운데 ${SURVEY.sign}편이 간판 이름으로 가리는 법을 말함`} />
        <p className="big">
          {SURVEY.matched}곳 중 {SURVEY.none}곳
        </p>
        <p className="side">
          AI가 부르고 신고 자료와 이어진 병의원 가운데 피부과 전문의가 자료에 없는 곳입니다. {SURVEY.none}곳 모두 이름에 ‘피부과’가 없었습니다.
        </p>
      </section>
      <Rules />
    </>
  );
}
