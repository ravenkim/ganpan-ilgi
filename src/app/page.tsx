import Link from "next/link";
import { linkOf, readRegion, weekLabel } from "@/lib/answers";
import { GenRankError } from "@/lib/genrank";
import { AS_OF, FACTS, REGIONS, labelOf, sidoOf, townOf, type Region } from "@/lib/regions";
import type { Named } from "@/lib/sign";
import { Hero } from "./Hero";
import { Lights } from "./Lights";
import { Again } from "./Notes";
import { Reader } from "./Reader";
import { Rules } from "./Rules";
import { SignName, colorOf } from "./Sign";

const ORDER = ["서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
const byName = (a: Region, b: Region) => Number(!!a.sido) - Number(!!b.sido) || townOf(a).localeCompare(townOf(b), "ko"); // 시·도 전체를 맨 앞에
const groups = ORDER.map((sido) => [sido, REGIONS.filter((r) => sidoOf(r) === sido).sort(byName)] as [string, Region[]]).filter(([, list]) => list.length);

// 답을 세는 14개 지역
const SAMPLE = ["gwangju", "daejeon", "daegu", "busan", "incheon", "ulsan", "sejong", "jeju", "asan", "busan-haeundae", "busan-seomyeon", "changwon", "cheonan", "cheongju"].map(at);
const WALL = ["seoul-gangnam", "busan-seomyeon", "gwangju"].map(at);
// 배포할 때 GenRank.com에서 답을 받지 못하면 쓰는 값. 2026-12-20 주의 답을 아래 count와 같은 코드로 셌다
const SAVED = { week: "2026-12-20", answers: 84, matched: 265, none: 127, noneNamed: 0, check: 44, sign: 7 };

export const revalidate = 3600; // 새 측정 주가 확정되면 한 시간 안에 바뀐다

function at(slug: string) {
  return REGIONS.find((r) => r.slug === slug)!;
}

/** 첫 화면에 걸 여섯 이름: 자료와 이어진 이름을 가나다순으로, 초록과 흰 간판이 섞이게 */
function show(names: Named[]) {
  const linked = names.filter((n) => n.path), green = linked.filter((n) => n.sign === "named").slice(0, 3);
  return [...green, ...linked.filter((n) => n.sign !== "named").slice(0, 6 - green.length)].sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

async function thisWeek() {
  try {
    const wall = await Promise.all(WALL.map((r) => readRegion(r)));
    const all = await Promise.all(SAMPLE.map((r) => readRegion(r, false)));
    const seen = new Map(all.flatMap((r) => r.names).filter((n) => n.record).map((n) => [n.key, n])); // 서로 다른 병의원
    const none = [...seen.values()].filter((n) => !n.record!.specialists);
    const sum = (pick: (r: (typeof all)[number]) => number) => all.reduce((t, r) => t + pick(r), 0);
    return {
      wall,
      count: { week: all[0].week, answers: sum((r) => r.answers), matched: seen.size, none: none.length, noneNamed: none.filter((n) => n.name.includes("피부과")).length, check: sum((r) => r.sayCheck), sign: sum((r) => r.saySign) },
    };
  } catch (error) {
    // 배포한 뒤에 못 받으면 오류를 내서 Next가 지난번에 만든 화면을 그대로 두게 한다
    if (!(error instanceof GenRankError) || (error.kind !== "no-key" && process.env.NEXT_PHASE !== "phase-production-build")) throw error;
    return { wall: [], count: SAVED };
  }
}

export default async function Home() {
  const { wall, count } = await thisWeek();
  const before = wall.reduce((t, r) => t + r.lastWeek, 0), gone = wall.reduce((t, r) => t + (r.gone?.length ?? 0), 0);
  return (
    <>
      <Hero named={FACTS.named} unnamed={FACTS.unnamed} />
      <Again week={count.week} />

      {wall.length > 0 && (
        <section className="field night wall" id="wall">
          <h2>이번 주 AI가 부른 이름</h2>
          <p className="side">
            {weekLabel(count.week)}에 잰 답입니다.{" "}
            {before > 0 && (
              <b>
                지난주에 부른 {before}곳 가운데 {gone}곳은 이번 주에 부르지 않았습니다.
              </b>
            )}{" "}
            다음 주에 또 바뀝니다.
          </p>
          <div className="streets">
            {wall.map((r, i) => (
              <div key={WALL[i].slug}>
                <h3>
                  <Link href={`/${WALL[i].slug}`}>{labelOf(WALL[i])}</Link>
                </h3>
                <p>
                  {r.names.length}개
                  {r.gone && ` · 새로 걸림 ${r.names.filter((n) => n.fresh).length}, 내려감 ${r.gone.length}`} ·{" "}
                  <a href={r.link} target="_blank" rel="noreferrer">
                    GenRank.com 답
                  </a>
                </p>
                <ul>
                  {show(r.names).map((n) => (
                    <li key={n.key}>
                      <Link className={`bar-sign ${colorOf(n.sign)}`} href={n.path!} prefetch={false}>
                        <span>
                          <SignName name={n.name} sign={n.sign} />
                        </span>
                        {n.fresh && <em>새로 걸림</em>}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link className="btn" href={`/${WALL[i].slug}`}>
                  {r.names.length}개 모두 보기
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="field yellow regions" id="regions">
        <h2>우리 동네 고르기</h2>
        <p className="side">{REGIONS.length}곳에서 이번 주 AI 답에 나온 병의원 이름을 간판으로 읽습니다.</p>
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
          {count.answers}편 중 {count.sign}편
        </h2>
        <p className="side">
          {weekLabel(count.week)}에 {SAMPLE.length}개 지역 피부과를 물은 AI 답입니다. 전문의인지 확인하라고 한 답은 {count.check}편이었지만, 이름으로 가리는 법까지 말한 답은 {count.sign}편이었습니다.
        </p>
        <Lights total={count.answers} lit={count.sign} label={`AI 답 ${count.answers}편 가운데 ${count.sign}편이 간판 이름으로 가리는 법을 말함`} />
        <p className="big">
          {count.matched}곳 중 {count.none}곳
        </p>
        <p className="side">
          AI가 부르고 신고 자료와 이어진 병의원 가운데 피부과 전문의가 자료에 없는 곳입니다. {count.noneNamed === 0 ? `${count.none}곳 모두` : `그중 ${count.none - count.noneNamed}곳은`} 이름에 ‘피부과’가 없었습니다.
        </p>
        <p className="from">
          센 답(GenRank.com):{" "}
          {SAMPLE.map((r) => (
            <a key={r.slug} href={linkOf(r)} target="_blank" rel="noreferrer">
              {labelOf(r)}
            </a>
          ))}
        </p>
      </section>

      <Reader asOf={AS_OF} />
      <Rules />
    </>
  );
}
