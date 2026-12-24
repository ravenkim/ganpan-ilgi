// GenRank.com API를 부르는 유일한 곳. 서버에서만 실행된다(키는 서버 환경변수, API에는 CORS 헤더가 없다).
// - 받은 응답은 메모리와 디스크에 저장해 두고, 측정 주가 바뀔 때만 다시 받는다.
// - 분당·하루 한도를 넘길 것 같으면 부르지 않고 오류로 알린다.
// - 지역을 새로 여는 호출은 방문자별·하루 상한 안에서만 한다(limits.ts의 Budget).
// - 키가 없으면 부르지 않는다. 간판 읽는 법과 전화할 말은 키 없이도 나온다.
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Budget, Limiter } from "./limits.ts";
import type { QuestionResultsResponse, RunsResponse } from "./types.ts";

const BASE = process.env.GENRANK_API_BASE || "https://www.genrank.com/api/v2";
const KEY = process.env.GENRANK_API_KEY;
const CACHE_DIR = process.env.GENRANK_CACHE_DIR || join(tmpdir(), "genrank-cache");
const RUNS_TTL = 30 * 60_000; // 측정 주가 바뀌었는지는 30분에 한 번만 확인한다 (일요일 하루 100건 한도 안)

export class GenRankError extends Error {
  // visitor·cap은 GenRank.com이 아니라 이 앱이 정한 상한(방문자 한 사람, 하루 전체)에 닿은 경우
  kind: "rate" | "quota" | "unavailable" | "auth" | "not-found" | "bad-request" | "visitor" | "cap" | "no-key";
  retryAfterSec: number;
  constructor(kind: GenRankError["kind"], retryAfterSec = 0) {
    super(`GenRank API: ${kind}`);
    this.kind = kind;
    this.retryAfterSec = retryAfterSec;
  }
}

type Entry = { week: string; savedAt: number; body: unknown };
// 저장소는 서버 인스턴스마다 따로다(메모리 + 임시 폴더). 서버리스에서 인스턴스가 여럿 뜨면 같은 응답을
// 인스턴스 수만큼 받게 되므로, 그 때문에 한도가 모자라면 인스턴스가 함께 쓰는 저장소(KV 등)로 옮긴다.
const memory = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();
const limiter = new Limiter(30); // 공모전 키의 분당 한도. 응답 헤더가 다르게 말하면 그 값으로 바뀐다
const budget = new Budget();
const visitor = new AsyncLocalStorage<string>();
const SHARED = /^\/runs\?/; // 측정 주 확인은 모든 방문자가 함께 쓰므로 방문자 몫으로 세지 않는다

/** work 안에서 나가는 새 지역 호출을 방문자 한 사람(id)의 몫으로 센다. */
export const asVisitor = <T>(id: string, work: () => Promise<T>): Promise<T> => visitor.run(id, work);

const file = (key: string) => join(CACHE_DIR, `${createHash("sha1").update(key).digest("hex")}.json`);

async function request(key: string, week: string): Promise<unknown> {
  const who = SHARED.test(key) ? undefined : visitor.getStore(); // 방문자 몫으로 셀 호출이면 그 방문자
  if (who !== undefined) {
    const over = budget.take(who, Date.now());
    if (over) throw new GenRankError(over.kind, Math.ceil(over.waitMs / 1000));
  }
  const wait = limiter.take(Date.now());
  if (wait > 0) {
    if (who !== undefined) budget.refund(who);
    throw new GenRankError(wait > 3_600_000 ? "quota" : "rate", Math.ceil(wait / 1000));
  }
  let res: Response;
  try {
    res = await fetch(BASE + key, {
      // Next의 데이터 캐시는 서버 인스턴스가 함께 쓴다. 주소와 헤더로 응답을 가르므로,
      // 측정 주를 헤더에 넣어 새 주가 되면 지난주 응답이 나오지 않게 한다.
      headers: { Authorization: `Bearer ${KEY}`, "X-Cache-Week": week },
      next: { revalidate: SHARED.test(key) ? RUNS_TTL / 1000 : 8 * 86_400 },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new GenRankError("unavailable");
  }
  // 캐시에서 나온 응답의 한도 헤더는 옛날 값이라 읽지 않는다
  const sentAt = Date.parse(res.headers.get("date") ?? "");
  if (!(Date.now() - sentAt > 60_000)) limiter.note(res.status, res.headers, Date.now());
  if (res.ok) return res.json();
  const code: string = await res.json().then((body) => body.code, () => "");
  const retry = Number(res.headers.get("retry-after")) || 0;
  if (res.status === 429) throw new GenRankError(code === "QUOTA_EXCEEDED" ? "quota" : "rate", retry);
  if (res.status === 401 || res.status === 403) throw new GenRankError("auth");
  if (res.status === 404 || res.status === 410) throw new GenRankError("not-found");
  if (res.status === 400) throw new GenRankError("bad-request");
  throw new GenRankError("unavailable", retry);
}

/** 저장해 둔 응답이 isFresh면 그대로 쓰고, 아니면 새로 받아 week 표시와 함께 저장한다. */
async function get<T>(path: string, params: Record<string, string | undefined>, week: string, isFresh: (e: Entry) => boolean): Promise<T> {
  const query = new URLSearchParams({ language: "ko" });
  for (const [name, value] of Object.entries(params)) if (value) query.set(name, value);
  query.sort();

  if (!KEY) throw new GenRankError("no-key");
  const key = `${path}?${query}`;
  const saved = memory.get(key) ?? (await readFile(file(key), "utf8").then((text) => JSON.parse(text) as Entry, () => undefined));
  if (saved && isFresh(saved)) {
    memory.set(key, saved);
    return saved.body as T;
  }

  // 같은 요청이 동시에 들어오면 한 번만 부른다
  let pending = inflight.get(key);
  if (!pending) {
    pending = request(key, week)
      .then(async (body) => {
        const entry: Entry = { week, savedAt: Date.now(), body };
        memory.set(key, entry);
        await mkdir(CACHE_DIR, { recursive: true })
          .then(() => writeFile(file(key), JSON.stringify(entry)))
          .catch(() => {}); // 디스크에 못 써도 메모리 캐시로 동작한다
        return body;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  try {
    return (await pending) as T;
  } catch (error) {
    // 새로 받지 못하면 지난번 응답을 쓴다. 화면의 측정 주는 응답 안의 값이라 지난 주 데이터임이 드러난다.
    if (saved && error instanceof GenRankError && error.kind !== "auth") return saved.body as T;
    throw error;
  }
}

/** 숫자가 확정된(completed) 가장 최근 지역 지수의 주 */
export async function currentWeek(): Promise<string> {
  const { runs } = await get<RunsResponse>("/runs", { scope: "regional", weeks: "4" }, "", (e) => Date.now() - e.savedAt < RUNS_TTL);
  const weeks = runs.filter((r) => r.status === "completed").map((r) => r.week_start).sort();
  if (!weeks.length) throw new GenRankError("unavailable");
  return weeks[weeks.length - 1];
}

/** 질문 하나의 AI 답 원문과 거기 나온 이름. 일주일에 한 번 바뀌므로 측정 주가 바뀔 때까지 저장해 둔 것을 쓴다. */
export async function questionResults(slug: string, regionId: string): Promise<QuestionResultsResponse> {
  const week = await currentWeek();
  return get(`/questions/${encodeURIComponent(slug)}/results`, { region_id: regionId }, week, (e) => e.week === week);
}

/** 한 주 전의 같은 질문. 지난 주의 답은 바뀌지 않으므로 한 번만 받는다. 없거나 못 받으면 null이고 화면에서는 견주지 않는다. */
export async function lastWeekResults(slug: string, regionId: string, week: string): Promise<QuestionResultsResponse | null> {
  const before = new Date(Date.parse(`${week}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  return get<QuestionResultsResponse>(`/questions/${encodeURIComponent(slug)}/results`, { region_id: regionId, week: before }, before, (e) => e.week === before).then(
    (body) => (body.week_start === before ? body : null),
    () => null,
  );
}
