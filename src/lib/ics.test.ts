import assert from "node:assert/strict";
import { test } from "node:test";
import { entriesOf, icsText } from "./ics.ts";

const q = (s: string) => new URLSearchParams(s);

test("이레 아침 알림과 통이 비는 날을 RFC 5545대로 적는다", () => {
  const name = "가나다 라마, 바사; 아자차카 타파하 선크림 SPF 50+ PA++++";
  const text = icsText(entriesOf(q(`end=2027-03-02&from=2026-12-26&time=07:30&name=${encodeURIComponent(name)}`), "https://a.kr")!, Date.UTC(2026, 11, 25), "x");
  assert.ok(text.endsWith("END:VCALENDAR\r\n") && !/[^\r]\n|\r[^\n]/.test(text)); // 줄 끝은 모두 CRLF
  for (const line of text.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.ok(/\r\n /.test(text) && !text.includes("\ufffd"));
  const lines = text.replaceAll("\r\n ", "").split("\r\n"); // 편 뒤에는 원래 글과 같다
  for (const line of ["DTSTAMP:20261225T000000Z", "DTSTART:20261226T073000", "RRULE:FREQ=DAILY;COUNT=7", "TRIGGER:PT0M", "DTSTART;VALUE=DATE:20270302", `SUMMARY:${name.replace(/[,;]/g, "\\$&")} 다 써야 하는 날`]) assert.ok(lines.includes(line), line);
  // 구성 요소마다 꼭 있어야 하는 줄이 하나씩, 짝이 맞게
  const events = lines.join("\n").match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g)!;
  assert.equal(events.length, 2);
  for (const e of events) for (const key of ["UID:", "DTSTAMP:", "DTSTART", "SUMMARY:"]) assert.equal(e.split("\n").filter((l) => l.startsWith(key)).length, 1, key);
  assert.equal(new Set(text.match(/UID:.*/g)).size, 2);
  assert.equal(text.match(/BEGIN:VALARM/g)?.length, 1);
});

test("잘못된 날짜와 시각은 받지 않고, 줄바꿈으로 다른 항목을 끼워 넣을 수 없다", () => {
  for (const bad of ["", "end=2027-02-30", "end=x", "end=2027-03-02&from=2026-12-26", "end=2027-03-02&from=2026-12-26&time=25:00"]) assert.equal(entriesOf(q(bad), ""), null, bad);
  const text = icsText(entriesOf(q("end=2027-03-02&name=a%0D%0AATTENDEE:b%0Dc"), "")!, 0, "x");
  assert.ok(!/^ATTENDEE/m.test(text));
});
