// 짠 양을 SPF로 바꾸는 계산. 근거는 src/lib/sources.ts와 README의 '계산하는 법'.
export const COIN_MM = 26.5; // 500원 동전 지름. 한국 피부과에서 얼굴에 바르라고 가르치는 크기
/** AI가 답에서 말하는 동전들의 지름(mm). 한국은행 발행 주화 */
export const COINS: Record<string, number> = { "500원 동전": COIN_MM, "100원 동전": 24, "50원 동전": 21.6 };
export const TEST_MG = 2; // SPF를 시험할 때 피부 1㎠에 바르는 양(mg)
export const FACE_CM2 = { 여성: 371, 남성: 419 } as const; // 식약청이 잰 성인 얼굴 면적의 평균
export type Face = keyof typeof FACE_CM2;

/** 얼굴에 한 번 바를 때 SPF 시험과 같은 두께가 되는 양(g) */
export const fullGram = (face: Face) => (FACE_CM2[face] * TEST_MG) / 1000;

/** 화면에 짠 크림의 지름(mm)이 필요한 양의 몇 배인지. 같은 두께로 짰다고 보고 넓이로 견준다. */
export const partOf = (mm: number) => (mm / COIN_MM) ** 2;
/** AI가 말한 크기가 정량의 몇 배인지. 손가락 마디처럼 사람마다 다른 말은 셈하지 않는다(0) */
export const partSaid = (size: string) => (size === "1㎠에 2mg" ? 1 : COINS[size] ? partOf(COINS[size]) : 0);
export const mmOf = (part: number) => COIN_MM * Math.sqrt(part);

/** 지름 mm로 몇 번 짜야 동전 하나 넓이가 되는지 */
export const timesOf = (mm: number) => Math.max(1, Math.round(1 / partOf(mm)));

export type Range = { low: number; high: number };

/**
 * 적힌 SPF를 part(필요한 양의 몇 배)만큼만 발랐을 때 남는 SPF.
 * 실험마다 줄어드는 모양이 달라서 하나로 말하지 않는다.
 * low는 지수로 줄 때(Faurschou 2007, 한국인 피부로 잰 Kim 2010), high는 직선으로 줄 때(Ou-Yang 2012).
 */
export function spfAt(label: number, part: number): Range {
  const p = Math.min(1, Math.max(0, part));
  return { low: Math.round(label ** p), high: Math.round(1 + (label - 1) * p) };
}

export const spfText = ({ low, high }: Range) => (low === high ? `${low}` : `${low}~${high}`);

export const spfLabel = (spf: number) => (spf >= 50 ? "50+" : String(spf));
/** 동전만큼(0.95배부터) 짰으면 통에 적힌 대로, 그보다 적으면 범위로 */
export const spfLeft = (label: number, part: number) => (part >= 0.95 ? spfLabel(label) : spfText(spfAt(label, part)));

/** 한 통으로 며칠 바르는지. 크림 1ml를 1g으로 본다. */
export const daysOf = (ml: number, gram: number, perDay = 1) => Math.floor(ml / (gram * perDay));

/** 쓰던 통으로 거꾸로 재기: 줄어든 양과 지난 날로 한 번에 바른 양(g)을 구한다. */
export const gramPerUse = (ml: number, left: number, days: number, perDay: number) => (ml * (1 - left)) / (Math.max(1, days) * perDay);
