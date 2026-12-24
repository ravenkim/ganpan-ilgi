import assert from "node:assert/strict";
import { test } from "node:test";
import { icsText } from "./ics.ts";

test("이레 아침 알림과 하루 일정을 한 파일에 적는다", () => {
  const text = icsText([{ day: "2026-12-26", time: "07:30", times: 7, title: "500원어치, 아침", note: "a\nb" }, { day: "2027-03-02", title: "다 쓰는 날", note: "" }], Date.UTC(2026, 11, 25));
  for (const line of ["DTSTAMP:20261225T000000Z", "DTSTART:20261226T073000", "RRULE:FREQ=DAILY;COUNT=7", "SUMMARY:500원어치\\, 아침", "DESCRIPTION:a\\nb", "DTSTART;VALUE=DATE:20270302"]) assert.ok(text.split("\r\n").includes(line), line);
  assert.equal(text.match(/BEGIN:VALARM/g)?.length, 1);
  assert.equal(new Set(text.match(/UID:.*/g)).size, 2);
});
