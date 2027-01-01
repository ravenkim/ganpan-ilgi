import assert from "node:assert/strict";
import { test } from "node:test";
import { partOf } from "./dose.ts";
import { TOTAL, bareOf, cellsOf, percentOf, spread, touch } from "./face.ts";

const count = (done: Uint8Array) => done.reduce((a, n) => a + n, 0);

test("1cm는 이마를 벗어나지 못하고, 500원어치는 얼굴을 다 덮는다", () => {
  const one = spread(partOf(10));
  assert.equal(percentOf(partOf(10)), 14);
  assert.equal(count(one.done), cellsOf(partOf(10)));
  assert.ok(one.end[1] < 282); // 이마의 아래 끝
  assert.deepEqual(bareOf(one.done), ["눈가", "코", "볼", "턱"]);
  const full = spread(1);
  assert.ok(count(full.done) > TOTAL * 0.995, `${count(full.done)} / ${TOTAL}`);
  assert.deepEqual(bareOf(full.done), []);
});

test("크림이 떨어지면 더 문질러도 덮이지 않는다", () => {
  const done = new Uint8Array(spread(0).done.length);
  assert.equal(touch(done, 310, 200, 5), 5);
  assert.equal(touch(done, 310, 200, 0), 0);
  assert.equal(count(done), 5);
});
