// AI 답 원문에서 이 서비스에 필요한 것만 읽는다: 얼굴에 얼마나 바르라고 했는지, 제품에 적힌 SPF와 용량.
import type { AiAnswer } from "./types.ts";

export const MODELS: Record<string, string> = {
  "anthropic/claude-haiku-5.5": "Claude",
  "google/gemini-3.5-flash-lite": "Gemini",
  "google/gemini-3.6-flash": "Gemini",
  "openai/gpt-6-luna": "ChatGPT",
  "serpapi/google-ai-overview": "Google AI 개요",
  "serpapi/google-ai-mode": "Google AI 모드",
  "serpapi/bing-copilot": "Copilot",
  "serpapi/naver-ai-mode": "네이버 AI탭",
  "serpapi/naver-ai-overview": "네이버 AI 브리핑",
};
export const aiName = (id: string) => MODELS[id] ?? id.split("/").pop()!;

/** 링크 주소와 마크다운 기호를 뺀 글 */
export const plain = (text: string) =>
  text
    .replace(/\]\((?:[^()]|\([^)]*\))*\)/g, "]")
    .replace(/https?:\S+/g, "")
    .replace(/\\([~+\-_*[\]()])/g, "$1")
    .replace(/[*_`#>]/g, "")
    .replace(/\[(\d+)\]/g, "");

// 얼굴에 바를 양을 눈에 보이는 크기나 무게로 말한 것. 앞의 것이 먼저 잡힌다.
// '16,500원' 같은 가격, '조금씩', '충분히'처럼 크기가 없는 말은 세지 않는다.
const SIZES: [RegExp, string][] = [
  [/(?<![\d,.])500원(?:짜리)? ?(?:동전)? ?크기/, "500원 동전"],
  [/(?<![\d,.])50원(?:짜리)? ?(?:동전)? ?크기/, "50원 동전"],
  [/동전 ?크기/, "동전"],
  [/(?:검지와 중지|두) ?(?:두 )?손가락 ?길이/, "손가락 두 개 길이"],
  [/손가락 ?(?:한두|1~2) ?마디/, "손가락 한두 마디"],
  [/(?:손가락|검지) ?(?:두|2) ?마디/, "손가락 두 마디"],
  [/(?:손가락|검지) ?(?:한|1) ?마디/, "손가락 한 마디"],
  [/반 ?스푼/, "반 스푼"],
  [/1 ?(?:cm²|㎠|cm2)당 ?2 ?(?:mg|㎎)/, "1㎠에 2mg"],
];

export type Dose = { size: string; quote: string };

/** 답 한 편이 말한 양. 말하지 않았으면 null. */
export function doseIn(text: string): Dose | null {
  const paragraphs = plain(text).split("\n").map((p) => p.split(/(?<=[.!?。])\s+/));
  const lines = paragraphs.flat();
  for (const [pattern, size] of SIZES) {
    const line = lines.find((l) => pattern.test(l));
    // '한 번에 바르면 백탁이 생기기 쉽습니다'로 끊으면 말리는 말로 읽히므로 이어지는 문장까지 옮긴다
    const from = paragraphs.find((p) => p.includes(line!)) ?? [];
    const next = /쉽습니다/.test(line ?? "") ? from[from.indexOf(line!) + 1] : "";
    if (line) return { size, quote: clean(next ? `${line} ${next}` : line) };
  }
  return null;
}

// '충분히 바르세요', '충분한 양을 바르세요'라고 이른 말. 얼마가 충분한지는 doseIn이 따로 본다.
// 흡수시키라는 말, 백탁을 보려고 턱선에 발라 보라는 말, 제형과 선스틱 이야기는 세지 않는다.
const ENOUGH = /충분히 (?:펴 ?|고르게 |꼼꼼히 )?(?:바르|발라|바른|도포)|충분한 양/;
const NOT_ENOUGH = /스틱|흡수|백탁|턱선|조절|왕복|편하게|바르려/;

/** 충분히 바르라고 이른 첫 문장. 없으면 null. */
export function enoughIn(text: string): string | null {
  const line = lines(text).find((l) => ENOUGH.test(l) && !NOT_ENOUGH.test(l));
  return line ? clean(line) : null;
}

/** 답에 SPF를 적었는지. 링크 주소에 우연히 든 SPF는 세지 않는다. */
export const saysSpf = (text: string) => /SPF/i.test(plain(text));

/** 통에 적힌 SPF가 바르는 양에 달렸다고 조금이라도 이른 문장. 없으면 null. */
export function labelIn(text: string): string | null {
  const line = lines(text).find((l) => /(?:표시|표기)된|지수|(?:SPF|PA)[가는이] ?높/.test(l) && /양|적게|동전/.test(l) && /발라|바르/.test(l));
  return line ? clean(line) : null;
}

/** 덜 바르면 SPF가 몇으로 떨어지는지 숫자로 이른 문장. 없으면 null. */
export function lessIn(text: string): string | null {
  const line = lines(text).find((l) => /(?:적게|덜|절반|반만|얇게).{0,60}SPF ?\d+.{0,20}(?:떨어|낮아|줄|밖에|불과|수준|됩니다|돼요)/.test(l));
  return line ? clean(line) : null;
}

const lines = (text: string) => plain(text).split(/\n|(?<=[.!?。])\s+/);
const clean = (line: string) => line.replace(/^[\s\-•·|]+/, "").replace(/\s\d+(?: ?\.)?$/, "").replace(/\s+/g, " ").trim();
const bare = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}+]/gu, "");

export type Product = {
  slug: string;
  name: string;
  ais: string[]; // 말한 AI
  asked: string[]; // 나온 질문
  spf: number | null; // 답에 적힌 값. 답에 없으면 null
  ml: number | null;
  form: "cream" | "stick" | "other"; // 짜는 것, 문지르는 선스틱, 뿌리거나 찍는 것
};

/** 글에 적힌 SPF 하나. 한국에서는 50보다 높으면 50+로만 적으므로 50으로 센다. */
const spfIn = (text: string) => (text.match(/SPF ?(\d{2,3})/i)?.slice(1) ?? []).map((n) => Math.min(50, Number(n)));

const top = (list: number[]) => {
  const count = new Map<number, number>();
  for (const n of list) count.set(n, (count.get(n) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? null;
};

/** 답에 나온 제품을 모은다. SPF와 용량은 그 이름이 적힌 줄(표의 한 줄 포함)에서만 읽는다. */
export function productsIn(answers: { slug: string; responses: AiAnswer[] }[]): Product[] {
  const found = new Map<string, { name: string; ais: Set<string>; asked: Set<string>; spf: number[]; ml: number[] }>();
  for (const { slug, responses } of answers)
    for (const { model_id, response_text, entities } of responses) {
      const lines = plain(response_text ?? "").split("\n").map((l) => [l, bare(l)] as const);
      for (const { slug: id, name } of entities) {
        const key = bare(name);
        if (!/선|썬|sun|uv|spf|자외선/i.test(name)) continue; // 브랜드 이름만 나온 것은 제품이 아니다
        const p = found.get(id) ?? { name, ais: new Set(), asked: new Set(), spf: spfIn(name), ml: [] };
        found.set(id, p);
        p.ais.add(aiName(model_id));
        p.asked.add(slug);
        for (const [line, text] of lines) {
          if (!text.includes(key)) continue;
          const ml = line.match(/(?<![\d.])(\d{2,3}) ?(?:ml|㎖|g|그램|밀리)(?![a-z])/i);
          p.spf.push(...spfIn(line));
          if (ml) p.ml.push(Number(ml[1]));
        }
      }
    }
  return [...found].map(([slug, p]) => ({ slug, name: p.name, ais: [...p.ais], asked: [...p.asked], spf: top(p.spf), ml: top(p.ml), form: /스프레이|미스트|쿠션|파우더|spray|mist|cushion|powder/i.test(p.name) ? "other" : /스틱|stick/i.test(p.name) ? "stick" : "cream" }));
}

/** 답 원문마다 SPF, 바를 양, 충분히 바르라는 말이 있는지 */
export const saidIn = (answers: { slug: string; responses: AiAnswer[] }[]) =>
  answers.flatMap(({ slug, responses }) =>
    responses.flatMap(({ model_id, response_text: text, entities }) => (text ? [{ slug, ai: aiName(model_id), spf: saysSpf(text), dose: doseIn(text), enough: enoughIn(text), label: labelIn(text), less: lessIn(text), names: entities }] : [])),
  );

/** 그 제품이 나온 답이 몇 편이고, 그 가운데 얼굴에 바를 양을 말한 답이 몇 편인지 */
export function toldOf(slug: string, said: ReturnType<typeof saidIn>) {
  const mine = said.filter((s) => s.names.some((n) => n.slug === slug));
  return { told: mine.length, dosed: mine.filter((s) => s.dose).length };
}
