import Link from "next/link";
import { AS_OF, REGIONS, sidoOf, townOf, type Region } from "@/lib/regions";
import { Reader } from "./Reader";
import { Rules } from "./Rules";

const ORDER = ["서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
const byName = (a: Region, b: Region) => Number(!!a.sido) - Number(!!b.sido) || townOf(a).localeCompare(townOf(b), "ko"); // 시·도 전체를 맨 앞에
const groups = ORDER.map((sido) => [sido, REGIONS.filter((r) => sidoOf(r) === sido).sort(byName)] as [string, Region[]]).filter(([, list]) => list.length);

// 2026-12-20 주, 14개 지역의 답을 이 앱의 코드로 센 값. 서로 다른 병의원 기준이다.
const SURVEY = { matched: 265, none: 127, check: 44, sign: 7 };

export default function Home() {
  return (
    <>
      <h1>이름에 ‘피부과’가 있나요?</h1>
      <p className="lead">AI가 알려 준 피부과에 전화하기 전, 간판을 먼저 읽어 보세요.</p>
      <Reader asOf={AS_OF} />

      <section className="regions" id="regions">
        <h2>우리 동네에서 AI가 부른 이름으로 읽기</h2>
        <p>
          2026년 12월 20일 주에 14개 지역의 AI 답 84편이 부른 곳을 신고 자료와 맞춰 보니, 이어진 {SURVEY.matched}곳 가운데 {SURVEY.none}곳은 피부과 전문의가 자료에 없었습니다. 전문의인지 확인하라고 한 답은 {SURVEY.check}편, 간판 이름으로 가리는 법까지 말한 답은 {SURVEY.sign}편이었습니다.
        </p>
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
      <Rules />
    </>
  );
}
