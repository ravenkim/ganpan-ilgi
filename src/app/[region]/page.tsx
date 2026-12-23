import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { GenRankError, asVisitor, questionResults } from "@/lib/genrank";
import { AS_OF, LEAF, REGIONS, labelOf } from "@/lib/regions";
import { readAnswers, regionWords } from "@/lib/sign";
import { Lights } from "../Lights";
import { Reader } from "../Reader";
import { Rules } from "../Rules";

type Props = { params: Promise<{ region: string }> };
const find = async (params: Props["params"]) => {
  const { region } = await params;
  return REGIONS.find((r) => r.slug === region) ?? notFound();
};

const MODELS: Record<string, string> = {
  "anthropic/claude-haiku-5.5": "Claude",
  "google/gemini-3.5-flash-lite": "Gemini",
  "openai/gpt-6-luna": "ChatGPT",
  "serpapi/google-ai-overview": "Google AI 개요",
  "serpapi/naver-ai-mode": "네이버 AI탭",
  "serpapi/naver-ai-overview": "네이버 AI 브리핑",
};

const PROBLEM: Record<GenRankError["kind"], string> = {
  rate: "지금 요청이 몰렸습니다. 1분쯤 뒤에 다시 열어 주세요.",
  quota: "오늘 받을 수 있는 AI 답을 다 받았습니다. 밤 12시가 지나면 다시 열립니다.",
  cap: "오늘 새로 열 수 있는 지역을 다 열었습니다. 밤 12시가 지나면 다시 열립니다.",
  visitor: "한 시간에 새로 열 수 있는 지역 수를 넘었습니다. 잠시 뒤에 다시 열어 주세요.",
  unavailable: "GenRank.com이 지금 응답하지 않습니다. 잠시 뒤에 다시 열어 주세요.",
  auth: "서버의 GenRank.com API 키를 확인해야 합니다.",
  "no-key": "서버에 GenRank.com API 키가 없어 AI가 부른 이름을 불러오지 못했습니다.",
  "not-found": "이번 주에는 이 지역의 AI 답이 없습니다.",
  "bad-request": "이번 주에는 이 지역의 AI 답이 없습니다.",
};

/** '2026-12-20' → '2026년 12월 20일~26일' */
function weekLabel(week: string) {
  const from = new Date(`${week}T00:00:00Z`), to = new Date(from.getTime() + 6 * 86_400_000);
  const month = to.getUTCMonth() === from.getUTCMonth() ? "" : `${to.getUTCMonth() + 1}월 `;
  return `${from.getUTCFullYear()}년 ${from.getUTCMonth() + 1}월 ${from.getUTCDate()}일~${month}${to.getUTCDate()}일`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const label = labelOf(await find(params));
  const title = `${label} 피부과, 전화하기 전에 간판 읽기`;
  const description = `AI가 ${label} 피부과로 부른 이름을 골라 피부과 전문의가 연 곳인지 읽고, 전화해서 물어볼 말을 정합니다.`;
  return { title, description, openGraph: { title, description, images: ["/og.png"] } };
}

export default async function RegionPage({ params }: Props) {
  const region = await find(params);
  const label = labelOf(region);
  // 새 지역을 받는 호출은 방문자별로 센다. 주소는 호스팅이 붙여 주는 헤더에서 읽는다.
  const from = await headers();
  const who = from.get("x-real-ip") ?? from.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const slug = `${LEAF}--${region.slug}`;
  const got = await asVisitor(who, () => questionResults(slug, region.id)).catch((error) => {
    if (error instanceof GenRankError) return error;
    throw error;
  });

  if (got instanceof GenRankError) {
    return (
      <>
        <header className="field night town">
          <h1>{label} 피부과 간판 읽기</h1>
          <p className="side" role="status">
            {PROBLEM[got.kind]} 간판 읽는 법과 물어볼 말은 그대로 쓸 수 있습니다.
          </p>
        </header>
        <Reader asOf={AS_OF} />
        <Rules />
      </>
    );
  }

  const read = readAnswers(got.responses, region.clinics, regionWords(region.name, region.sido));
  const known = read.names.filter((n) => n.record);
  const none = known.filter((n) => n.record!.specialists === 0).length;
  const link = `https://www.genrank.com/ko-kr/q/${got.question.slug}`;

  return (
    <>
      <header className="field night town">
        <h1>{label} 피부과 간판 읽기</h1>
        <p className="side">
        {known.length > 0
          ? none > 0
            ? `AI가 부른 이름 가운데 신고 자료와 이어진 ${known.length}곳을 보니, ${none}곳은 피부과 전문의가 자료에 없습니다.`
            : `AI가 부른 이름 가운데 신고 자료와 이어진 ${known.length}곳에는 모두 피부과 전문의가 있습니다.`
          : "AI가 부른 이름 가운데 신고 자료와 이어진 곳이 없습니다. 간판 모양으로 읽어 보세요."}
        </p>
      </header>
      <Reader key={region.slug} names={read.names} region={label} asOf={AS_OF} models={MODELS} />

      <section className="field paper week">
        <h2>AI는 전문의를 이렇게 말했습니다</h2>
        <p className="side">
          “{got.question.text}”에 답한 {read.answers}편입니다. 답이 부른 병의원 이름은 {read.names.length}개이고, {read.names.length - known.length}개는 신고 자료와 하나로 이어지지 않아 ‘모름’으로 두었습니다. 측정 주 {weekLabel(got.week_start)}.{" "}
          <a href={link} target="_blank" rel="noreferrer">
            GenRank.com에서 이 질문의 답 보기
          </a>
        </p>
        <dl>
          {(
            [
              ["전문의라는 말을 쓴 답", read.saySpecialist],
              ["전문의인지 직접 확인하라고 한 답", read.sayCheck],
              ["간판 이름으로 가리는 법까지 말한 답", read.saySign],
            ] as const
          ).map(([what, count]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd>
                <b>
                  {read.answers}편 중 {count}편
                </b>
                <Lights total={read.answers} lit={count} label={`${read.answers}편 중 ${count}편`} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <Rules />
    </>
  );
}
