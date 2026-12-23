import assert from "node:assert/strict";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mock, test } from "node:test";
import { Budget, Limiter, NEW_CALLS_PER_DAY, NEW_CALLS_PER_SUNDAY, VISITOR_CALLS_PER_HOUR, isSundayKST, msToKstMidnight } from "./limits.ts";

test("분당 한도: 넘기 전에 멈추고, 일요일(KST)에는 10건으로 줄인다", () => {
  const monday = Date.parse("2026-12-21T03:00:00Z"); // 월요일 12:00 KST
  const sunday = Date.parse("2026-12-19T15:30:00Z"); // 일요일 00:30 KST
  assert.equal(isSundayKST(monday), false);
  assert.equal(isSundayKST(sunday), true);
  assert.equal(msToKstMidnight(sunday), 23.5 * 3_600_000);

  const headers = (h: Record<string, string>) => ({ get: (name: string) => h[name] ?? null });
  const limiter = new Limiter();
  limiter.note(200, headers({ "x-ratelimit-limit": "20", "x-ratelimit-remaining": "19" }), monday);
  for (let i = 0; i < 20; i++) assert.equal(limiter.take(monday + i), 0);
  assert.equal(limiter.take(monday + 1000), 59_000); // 21번째는 첫 호출이 1분 지나야
  assert.equal(limiter.take(monday + 60_000), 0);

  const onSunday = new Limiter(20);
  for (let i = 0; i < 10; i++) assert.equal(onSunday.take(sunday), 0);
  assert.ok(onSunday.take(sunday) > 0);

  const refused = new Limiter();
  refused.note(429, headers({ "retry-after": "30" }), monday);
  assert.equal(refused.take(monday + 10_000), 20_000);
  assert.equal(refused.take(monday + 30_000), 0);

  const spent = new Limiter();
  spent.note(200, headers({ "x-quota-remaining": "0" }), monday);
  assert.equal(spent.take(monday), msToKstMidnight(monday)); // 하루 한도를 다 쓰면 KST 자정까지
});

test("새 지역 호출의 상한: 한 사람은 한 시간에, 모두 합쳐 하루에", () => {
  const monday = Date.parse("2026-12-21T03:00:00Z"); // 월요일 12:00 KST
  const sunday = Date.parse("2026-12-19T15:30:00Z"); // 일요일 00:30 KST
  const budget = new Budget();
  for (let i = 0; i < VISITOR_CALLS_PER_HOUR; i++) assert.equal(budget.take("a", monday + i), null);
  assert.deepEqual(budget.take("a", monday + 60_000), { kind: "visitor", waitMs: 3_540_000 }); // 첫 호출이 한 시간 지나야
  assert.equal(budget.take("b", monday + 60_000), null); // 다른 방문자는 계속 쓸 수 있다
  assert.equal(budget.take("a", monday + 3_600_000), null);
  budget.refund("b"); // 나가지 않은 호출은 되돌린다
  for (let i = 0; i < VISITOR_CALLS_PER_HOUR; i++) assert.equal(budget.take("b", monday + 60_000), null);
  assert.equal(budget.take("b", monday + 60_000)?.kind, "visitor");

  const busy = new Budget();
  for (let i = 0; i < NEW_CALLS_PER_DAY; i++) assert.equal(busy.take(`v${i}`, monday), null);
  assert.deepEqual(busy.take("late", monday), { kind: "cap", waitMs: msToKstMidnight(monday) });
  assert.equal(busy.take("late", monday + msToKstMidnight(monday)), null); // KST 자정에 다시 채워진다

  const onSunday = new Budget();
  for (let i = 0; i < NEW_CALLS_PER_SUNDAY; i++) assert.equal(onSunday.take(`v${i}`, sunday), null);
  assert.equal(onSunday.take("late", sunday)?.kind, "cap");
});

test("API 호출: 저장해 둔 응답을 쓰고, 측정 주가 바뀌면 다시 받고, 한도에 걸리면 부르지 않는다", async () => {
  // 실제 API는 부르지 않는다. fetch를 바꿔 끼워 요청을 기록한다.
  const cacheDir = await mkdtemp(join(tmpdir(), "genrank-check-"));
  process.env.GENRANK_API_KEY = "grk_check";
  process.env.GENRANK_CACHE_DIR = cacheDir;
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-21T03:00:00Z") });

  const calls: string[] = [];
  let week = "2026-12-13";
  let refuse = false;
  mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const path = url.pathname.replace("/api/v2", "");
    calls.push(path);
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer grk_check");
    if (refuse) return Response.json({ code: "RATE_LIMITED" }, { status: 429, headers: { "retry-after": "30" } });
    const body = path === "/runs" ? { runs: [{ week_start: "2026-12-27", status: "running" }, { week_start: week, status: "completed" }] } : { week_start: week, responses: [] };
    return Response.json(body, { headers: { "x-ratelimit-limit": "20", "x-ratelimit-remaining": "19" } });
  });

  const api = await import("./genrank.ts");
  const open = (slug: string) => api.questionResults(slug, "r1");
  const kind = (k: string) => (e: unknown) => e instanceof api.GenRankError && e.kind === k;

  const [first, again] = await Promise.all([open("a"), open("a")]); // 동시에 와도 한 번만 부른다
  assert.equal(first, again);
  assert.equal(first.week_start, "2026-12-13"); // 측정 중인 주는 쓰지 않는다
  await open("a");
  assert.deepEqual(calls, ["/runs", "/questions/a/results"]);
  assert.equal((await readdir(cacheDir)).length, 2); // 디스크에도 남는다

  mock.timers.tick(31 * 60_000); // 같은 주: 측정 주만 다시 확인한다
  await open("a");
  assert.deepEqual(calls.slice(2), ["/runs"]);

  mock.timers.tick(31 * 60_000); // 새 주가 확정되면 다시 받는다
  week = "2026-12-20";
  assert.equal((await open("a")).week_start, "2026-12-20");
  assert.deepEqual(calls.slice(3), ["/runs", "/questions/a/results"]);

  mock.timers.tick(31 * 60_000); // 429: 저장해 둔 지역은 그대로 열리고, 새 지역은 부르지 않고 알린다
  refuse = true;
  assert.equal((await open("a")).week_start, "2026-12-20");
  assert.equal(calls.length, 6);
  await assert.rejects(open("b"), kind("rate"));
  assert.equal(calls.length, 6);

  mock.timers.tick(31_000); // Retry-After가 지나면 다시 부른다
  refuse = false;
  await open("b");
  assert.deepEqual(calls.slice(6), ["/runs", "/questions/b/results"]);

  // 방문자 몫: 새 지역만 세고, 저장해 둔 지역은 세지 않는다
  const before = calls.length;
  await api.asVisitor("203.0.113.7", async () => {
    await open("a");
    for (let i = 0; i < VISITOR_CALLS_PER_HOUR; i++) {
      mock.timers.tick(4_000); // 분당 한도에 걸리지 않게 띄운다
      await open(`new-${i}`);
    }
    await open("new-0");
    await assert.rejects(open("one-more"), kind("visitor"));
  });
  assert.equal(calls.length - before, VISITOR_CALLS_PER_HOUR);
  mock.reset();
});
