import assert from "node:assert/strict";
import { test } from "node:test";
import { daysOf, fullGram, gramPerUse, mmOf, partOf, spfAt, spfLeft, spfText } from "./dose.ts";

test("500원 동전만큼이면 적힌 SPF 그대로, 더 짜도 넘지 않는다", () => {
  assert.equal(partOf(26.5), 1);
  assert.deepEqual(spfAt(50, 1), { low: 50, high: 50 });
  assert.deepEqual(spfAt(50, 3), { low: 50, high: 50 });
  assert.equal(spfText(spfAt(30, 1)), "30");
  assert.deepEqual([spfLeft(50, 0.96), spfLeft(30, 1.2), spfLeft(50, partOf(10))], ["50+", "30", "2~8"]);
});

test("지름 1cm면 7분의 1이고 SPF 50은 2~8이 된다", () => {
  assert.equal((1 / partOf(10)).toFixed(1), "7.0");
  assert.equal(spfText(spfAt(50, partOf(10))), "2~8");
  assert.equal(spfText(spfAt(50, 0)), "1");
});

test("논문에 실린 값과 맞는다", () => {
  // Faurschou 2007: 1mg이면 제곱근, 0.5mg이면 네제곱근
  assert.equal(spfAt(16, 0.5).low, 4);
  assert.equal(spfAt(16, 0.25).low, 2);
  // Ou-Yang 2012: SPF 70과 100을 0.5mg 발랐을 때 19와 27
  assert.ok(Math.abs(spfAt(70, 0.25).high - 19) <= 1);
  assert.ok(Math.abs(spfAt(100, 0.25).high - 27) <= 1);
});

test("한 통으로 며칠인지와 쓰던 통으로 거꾸로 재기가 서로 맞는다", () => {
  assert.equal(fullGram("여성").toFixed(2), "0.74");
  assert.equal(daysOf(50, fullGram("여성")), 67);
  const gram = gramPerUse(50, 0.5, 100, 1); // 50ml의 절반을 100일 동안
  assert.equal(gram, 0.25);
  assert.equal(mmOf(gram / fullGram("여성")).toFixed(0), "15");
  assert.equal(gramPerUse(50, 0.5, 0, 1), 25); // 오늘 뜯은 통도 0으로 나누지 않는다
});
