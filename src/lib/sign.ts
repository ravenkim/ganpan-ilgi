// 간판 읽기의 규칙. 네트워크도 파일도 쓰지 않아서 sign.test.ts에서 그대로 확인한다.

/** 이름, 주소, 전화, 의사 수, 피부과 전문의 수, 종별 (tools/build-clinics.py가 만드는 순서) */
export type ClinicRow = [name: string, address: string, tel: string, doctors: number, specialists: number, kind: string];
export type Answer = { model_id: string; response_text: string | null; entities: { name: string }[] };

// named: 이름 안에 '피부과' / plain: 이름에 없음 / titled: '피부과 전문의'라고 적힘 / hospital: 병원급
export type SignKind = "named" | "plain" | "titled" | "hospital";

/** 의료법 시행규칙 제40조 제4호의 두 형태를 이름에서 읽는다. '○○의원 피부과'는 이름 뒤에 과를 덧붙인 말이라 named가 아니다. */
export function readSign(name: string): SignKind {
  if (/피부과\s*전문의/.test(name)) return "titled";
  if (/피부과/.test(name) && !/(의원|병원)\s*피부과/.test(name)) return "named";
  return /병원/.test(name) ? "hospital" : "plain";
}

/** AI 답에 업체로 잡힌 이름 가운데 시술 이름, 예약 서비스처럼 병의원이 아닌 것을 뺀다. */
export const isClinicName = (name: string) => /의원|병원|피부과|비뇨기과|클리닉/.test(name);

const squeeze = (s: string) => s.replace(/\(.*?\)/g, "").replace(/[^\p{L}\p{N}]/gu, "").replace(/(?<=..)대병원/, "대학교병원").toLowerCase();
const bare = (s: string) => squeeze(s).replace(/(병원)피부과$/, "$1").replace(/의원|병원/g, "").replace(/(본점|점|역)$/, "");

/** '광주광역시' → 광주, '성남시 분당구' → 성남·분당. 이름에 덧붙는 지역 말을 떼는 데 쓴다. */
export const regionWords = (...names: (string | null)[]) =>
  names.flatMap((n) => (n ?? "").split(" ")).map((w) => w.replace(/(특별자치시|특별자치도|특별시|광역시)$/, "").replace(/(?<=..)[시군구도]$/, "")).filter((w) => w.length >= 2);

/**
 * AI가 부른 이름을 신고 자료의 의원 하나와 잇는다. 하나로 정해지지 않으면 null이고 화면에서는 '모름'이다.
 * 틀리게 잇는 것이 못 잇는 것보다 나쁘므로, 지점 이름이 자료로 확인되지 않으면 잇지 않는다.
 */
export function matchClinic(name: string, clinics: ClinicRow[], words: string[]): ClinicRow | null {
  const strip = (s: string) => words.reduce((t, w) => t.replaceAll(w, ""), s);
  const at = (c: ClinicRow, where: string) => squeeze(c[1].replace(/[()]/g, " ")).includes(where);
  // 괄호 속 '화명점', '센텀'은 지점 이름이다. 주소에 없으면 같은 이름의 다른 의원일 수 있다
  const hint = strip(squeeze(name.match(/\((.*?)\)/)?.[1] ?? "").replace(/(본점|점|역)$/, ""));
  const only = (found: ClinicRow[]) => (found.length === 1 && (hint.length < 2 || at(found[0], hint)) ? found[0] : null);

  // 1) 띄어쓰기, 괄호, '의원', '점'만 다른 이름
  const full = bare(name);
  const same = clinics.filter((c) => bare(c[0]) === full);
  if (same.length) return only(same);

  // 2) 지역 말까지 떼면 같은 이름. 남는 글자가 하나뿐이면 다른 곳일 수 있어 잇지 않는다
  const core = strip(full);
  if (core.replace("피부과", "").length < 2) return null;
  const alike = clinics.filter((c) => strip(bare(c[0])) === core);
  if (alike.length) return only(alike);

  // 3) '○○의원 △△점'인데 자료에는 '○○의원'만 있는 경우: △△이 그 의원의 주소에 있을 때만
  const parts = squeeze(name).match(/^(.+?)(피부과의원|피부과|의원)(.+)$/);
  if (!parts) return null;
  const head = parts[1] + (parts[2].startsWith("피부과") ? "피부과" : "");
  const branch = strip(parts[3].replace(/(본점|점|역)$/, ""));
  if (branch.length < 2) return null;
  return only(clinics.filter((c) => bare(c[0]) === head && at(c, branch)));
}

const plain = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\S+/g, "").replace(/\[\d+\]|_[\w-]{12,}/g, "").replace(/[*#`>|]/g, " ").replace(/\s+/g, " ").replace(/ (?=[:,.])/g, "").replace(/^\s*(?:[-•]|\d+[.)])\s*/, "").trim();

/** 이 이름과 '전문의'가 한 문장에 있는 대목. 다른 의원 이름이 섞인 문장은 누구 이야기인지 알 수 없어 쓰지 않는다. */
export function specialistQuote(name: string, text: string, others: string[]): string | null {
  const key = squeeze(name);
  for (const line of text.split("\n")) {
    for (const part of plain(line).split(/(?<=[다요]\.)\s/)) {
      const s = squeeze(part);
      if (part.length <= 140 && /[다요]\.$/.test(part) && part.includes("전문의") && s.includes(key) && !others.some((o) => o !== name && !key.includes(squeeze(o)) && s.includes(squeeze(o)))) return part;
    }
  }
  return null;
}

export type Named = {
  name: string; // AI가 적은 이름, 자료와 이어졌으면 신고된 이름
  sign: SignKind;
  models: string[];
  record: { tel: string; place: string; doctors: number; specialists: number } | null;
  key: string; // 같은 병의원인지 가리는 값: 신고된 이름과 주소, 이어지지 않으면 AI가 적은 이름
  path?: string; // 이 이름의 주소
  fresh?: boolean; // 지난주 답에는 없던 이름
  quote: { text: string; model: string } | null;
};

/** 한 지역의 답 여섯 편을 '이름 → 간판'으로 바꾼다. 순위가 아니라 가나다순이다. */
export function readAnswers(answers: Answer[], clinics: ClinicRow[], words: string[]) {
  const all = [...new Set(answers.flatMap((a) => a.entities.map((e) => e.name)))].filter(isClinicName);
  const found = new Map<string, Named>();
  const area = areaCode(clinics);
  for (const ai of all) {
    const row = matchClinic(ai, clinics, words);
    const key = row ? row[0] + row[1] : ai;
    const said = answers.filter((a) => a.entities.some((e) => e.name === ai));
    const entry: Named = found.get(key) ?? {
      name: row ? row[0] : ai,
      sign: readSign(row ? row[0] : ai),
      models: [],
      key,
      record: row && { tel: phone(row[2], area), place: place(row[1]), doctors: row[3], specialists: row[4] },
      quote: null,
    };
    for (const a of said) {
      if (!entry.models.includes(a.model_id)) entry.models.push(a.model_id);
      const text = entry.quote ? null : specialistQuote(ai, a.response_text ?? "", all);
      if (text) entry.quote = { text, model: a.model_id };
    }
    found.set(key, entry);
  }
  const texts = answers.map((a) => a.response_text ?? "").filter(Boolean);
  return {
    names: [...found.values()].sort((a, b) => a.name.localeCompare(b.name, "ko")),
    answers: texts.length,
    saySpecialist: texts.filter((t) => t.includes("전문의")).length,
    saySign: texts.filter((t) => /(OO|○○|◯◯|00|XX)\s*피부과\s*의원/i.test(t)).length, // 간판 이름으로 가리는 법을 말한 답
    sayCheck: texts.filter((t) => /전문의[^.\n]{0,25}(확인|여부|인지)/.test(t)).length,
  };
}

/** 그 지역 의원이 쓰는 지역번호. 두 가지가 섞여 쓰이는 곳(고양, 하남)은 빈 값 */
export function areaCode(clinics: ClinicRow[]): string {
  const codes = clinics.flatMap((c) => c[2].match(/^(0(?:2|[3-6]\d))-(?!1[5-8]\d\d-)/)?.[1] ?? []);
  const count = (code: string) => codes.filter((c) => c === code).length;
  const top = [...new Set(codes)].sort((a, b) => count(b) - count(a))[0];
  return top && count(top) / codes.length > 0.95 ? top : "";
}

/** 신고된 전화번호를 걸 수 있는 번호로. '062-1899-0000' → '1899-0000', '375-4550' → '062-375-4550'. 확실하지 않으면 빈 값 */
export function phone(raw: string, area: string): string {
  const tel = raw.replace(/\s/g, "");
  const nationwide = tel.match(/^(?:0\d{1,2}-)?(1[5-8]\d\d-\d{4})/)?.[1];
  if (nationwide) return nationwide;
  const [, code, front, back] = tel.match(/^(0\d{1,3})-(\d{3,4})-?(\d{4})/) ?? [];
  if (code) return `${code}-${front}-${back}`;
  return area && /^[2-9]\d{2,3}-\d{4}$/.test(tel) ? `${area}-${tel}` : "";
}

/** '광주광역시 서구 상무대로 773, 4층 (치평동)' → '서구 치평동' */
export function place(address: string): string {
  const dong = address.match(/\(([^,)]*[동가리])[,)]/)?.[1];
  const gu = address.split(" ").slice(1).filter((w) => /[시군구]$/.test(w)).slice(0, 2).join(" ");
  return [gu, dong].filter(Boolean).join(" ") || address;
}

export type Purpose = "diagnosis" | "procedure";
/** 전화할 때 물을 말. 이름으로 알 수 있는 것은 묻지 않고, 이름으로 모르는 것만 묻는다. */
export const QUESTIONS: Record<SignKind, Record<Purpose, string>> = {
  named: {
    diagnosis: "처음 가는데요. 오늘 대표원장님이 직접 진료하시나요?",
    procedure: "시술도 대표원장님이 직접 하시나요, 다른 선생님이 하시나요?",
  },
  titled: {
    diagnosis: "처음 가는데요. 간판에 적힌 피부과 전문의 선생님께 오늘 진료받을 수 있나요?",
    procedure: "시술도 간판에 적힌 피부과 전문의 선생님이 직접 하시나요?",
  },
  plain: {
    diagnosis: "처음 가는데요. 피부과 전문의 선생님이 계신가요? 오늘 그분께 진료받을 수 있나요?",
    procedure: "시술은 어느 선생님이 하시나요? 그분이 피부과 전문의이신가요?",
  },
  hospital: {
    diagnosis: "처음 가는데요. 피부과 진료가 있나요? 진료 의뢰서가 필요한가요?",
    procedure: "이 시술을 피부과에서 하나요? 어느 선생님이 하시나요?",
  },
};
