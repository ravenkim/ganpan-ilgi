import assert from "node:assert/strict";
import { test } from "node:test";
import { dayText, daysBetween, pastText, today } from "../app/store.ts";

test("해와 달이 바뀌어도 날 수를 맞게 센다", () => {
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
  assert.equal(daysBetween("2028-02-28", "2028-03-01"), 2); // 윤년
  assert.equal(daysBetween(today(-7), today()), 7);
});

test("하루 전은 어제, 더 지난 날은 날짜, 열 달 넘게 먼 날은 해까지 적는다", () => {
  assert.equal(pastText(today(-1)), "어제");
  assert.equal(pastText(today(-3)), dayText(today(-3)));
  assert.equal(dayText("2027-03-09", "2027-01-01"), "3월\u00a09일");
  assert.equal(dayText("2028-04-18", "2027-01-01"), "2028년\u00a04월\u00a018일");
});
