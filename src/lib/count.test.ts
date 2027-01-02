import assert from "node:assert/strict";
import { test } from "node:test";
import { countAll, rowOf } from "./count.ts";
import { saidIn } from "./read.ts";

const row = rowOf("2099-01-04", saidIn([
  { slug: "a", responses: [
    { model_id: "openai/gpt-6-luna", response_text: "SPF50 제품을 500원 동전 크기로 충분히 바르세요.", entities: [] },
    { model_id: "openai/gpt-6-luna", response_text: "충분히 바르세요.", entities: [] },
    { model_id: "anthropic/claude-haiku-5.5", response_text: null, entities: [] },
  ] },
]));

test("얼마인지 말한 답은 충분히라고만 한 답으로 세지 않는다", () => {
  assert.deepEqual([row.spf, row.ais, row.doses.length, row.vague.length], [1, { ChatGPT: 2 }, 1, 1]);
});

test("새 주는 한 번만 더하고, AI마다 센 수의 합이 전체와 같다", () => {
  const old = countAll(), now = countAll([row, row].slice(0, 1));
  assert.deepEqual([now.weeks - old.weeks, now.answers - old.answers, now.doses.length - old.doses.length], [1, 2, 1]);
  assert.equal(now.ais.reduce((t, a) => t + a.doses, 0), now.doses.length);
  assert.equal(countAll([{ ...row, week: old.to }]).answers, old.answers);
});

test("AI가 말한 만큼: 가장 최근에 말한 크기를 고르고, 말한 적이 없으면 비운다", () => {
  const who = (rows: Parameters<typeof countAll>[0]) => Object.fromEntries(countAll(rows).ais.map((a) => [a.ai, a.last?.size]));
  assert.equal(who([]).ChatGPT, undefined);
  assert.equal(who([row]).ChatGPT, "500원 동전");
  assert.equal(who([{ ...row, doses: [{ ...row.doses[0], size: "손가락 한 마디" }] }]).ChatGPT, undefined);
});
