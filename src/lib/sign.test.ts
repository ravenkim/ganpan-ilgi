import assert from "node:assert/strict";
import { test } from "node:test";
import { type ClinicRow, areaCode, isClinicName, matchClinic, phone, place, readAnswers, readSign, regionWords, specialistQuote } from "./sign.ts";
import { AS_OF, FACTS, REGIONS } from "./regions.ts";

// 이름은 모두 지어낸 것이다
const CLINICS: ClinicRow[] = [
  ["가나피부과의원", "광주광역시 서구 상무대로 1, 2층 (치평동)", "062-000-0001", 1, 1, "의원"],
  ["다라의원", "광주광역시 서구 죽봉대로 2 (농성동)", "062-000-0002", 6, 0, "의원"],
  ["마바의원 첨단점", "광주광역시 광산구 첨단로 3 (쌍암동)", "062-000-0003", 2, 0, "의원"],
  ["사아의원", "광주광역시 북구 가로 4 (운암동)", "062-000-0004", 1, 0, "의원"],
  ["사아의원", "광주광역시 남구 나로 5 (봉선동)", "062-000-0005", 1, 0, "의원"],
  ["자차대학교병원", "광주광역시 동구 다로 6 (학동)", "062-000-0006", 300, 5, "종합병원"],
];
const words = regionWords("광주광역시", null);
const match = (name: string) => matchClinic(name, CLINICS, words)?.[2].slice(-1) ?? null;

test("간판 읽기: 과목이 이름 안에 있는지, 뒤에 덧붙인 말인지 가른다", () => {
  assert.equal(readSign("가나피부과의원"), "named");
  assert.equal(readSign("가나피부과 수완점"), "named");
  assert.equal(readSign("다라의원"), "plain");
  assert.equal(readSign("다라의원피부과"), "plain"); // 이름은 '다라의원'이다
  assert.equal(readSign("김아무개피부비뇨기과"), "plain");
  assert.equal(readSign("피부과 전문의 다라의원"), "titled");
  assert.equal(readSign("자차대학교병원 피부과"), "hospital");
  assert.equal(isClinicName("네이버 예약"), false);
});

test("이름 잇기: 표기만 다르면 잇고, 하나로 정해지지 않으면 모름으로 둔다", () => {
  assert.equal(match("가나 피부과"), "1");
  assert.equal(match("다라의원 광주점"), "2");
  assert.equal(match("마바의원 광주첨단점"), "3");
  assert.equal(match("자차대학교병원 피부과"), "6");
  assert.equal(match("자차대병원"), "6");
  assert.equal(match("가나피부과의원 치평점"), "1"); // 지점 이름이 주소에 있다
  assert.equal(match("가나피부과의원 수완점"), null); // 다른 지점일 수 있다
  assert.equal(match("가나피부과의원 (수완점)"), null);
  assert.equal(match("사아의원"), null); // 같은 이름이 두 곳
  assert.equal(match("다라피부과의원"), null); // 이름에 과목이 붙은 다른 의원일 수 있다
  assert.equal(match("없는의원"), null);
});

test("AI가 한 말: 그 의원만 나온 문장에서 '전문의'를 찾는다", () => {
  const text = "- **다라의원 광주점**: 피부과 전문의가 진료합니다. [후기](https://a.kr/1)\n- 가나피부과의원과 마바의원에는 전문의가 있습니다.\n| 마바의원 | 전문의 2명 |";
  const names = ["다라의원 광주점", "가나피부과의원", "마바의원"];
  assert.equal(specialistQuote("다라의원 광주점", text, names), "다라의원 광주점: 피부과 전문의가 진료합니다.");
  assert.equal(specialistQuote("가나피부과의원", text, names), null);
  assert.equal(specialistQuote("마바의원", text, names), null); // 표에서 잘린 조각은 쓰지 않는다
});

test("답 여러 편을 이름 하나로 모으고, 순위 없이 가나다순으로 둔다", () => {
  const out = readAnswers(
    [
      { model_id: "a", response_text: "다라의원은 전문의인지 확인하세요.", entities: [{ name: "다라의원" }, { name: "가나피부과" }] },
      { model_id: "b", response_text: "간판에 'OO피부과의원'이라고 적힌 곳이 전문의 병원입니다.", entities: [{ name: "가나피부과의원" }, { name: "모르는의원" }, { name: "네이버 예약" }] },
      { model_id: "c", response_text: null, entities: [] },
    ],
    CLINICS,
    words,
  );
  assert.deepEqual(out.names.map((n) => [n.name, n.models.length, n.record?.specialists ?? null]), [["가나피부과의원", 2, 1], ["다라의원", 1, 0], ["모르는의원", 1, null]]);
  assert.deepEqual([out.answers, out.saySpecialist, out.sayCheck, out.saySign], [2, 2, 1, 1]);
});

test("신고 자료 묶음: 지역 72곳, 화면에 쓰는 이름 규칙 숫자", () => {
  assert.equal(REGIONS.length, 72);
  assert.equal(AS_OF, "2026년 9월");
  assert.ok(REGIONS.every((r) => r.clinics.length > 20));
  assert.ok(FACTS.named.withSpecialist / FACTS.named.total > 0.99); // 이 비율이 무너지면 핵심 문장을 고쳐야 한다
  assert.ok(FACTS.unnamed.withSpecialist / FACTS.unnamed.total < 0.01);
  const gwangju = REGIONS.find((r) => r.slug === "gwangju")!;
  assert.ok(gwangju.clinics.every((c) => /광주/.test(c[1]))); // 전남 의원이 섞이지 않는다
  assert.equal(place("광주광역시 서구 상무대로 1, 2층 (치평동)"), "서구 치평동");
});

test("전화번호: 걸 수 있는 번호만 버튼으로 낸다", () => {
  assert.equal(phone("062-1899-0000", "062"), "1899-0000");
  assert.equal(phone("1833-9179", "051"), "1833-9179");
  assert.equal(phone("375-4550", "062"), "062-375-4550");
  assert.equal(phone("375-4550", ""), "");
  assert.equal(phone("051-342-1652-3", "051"), "051-342-1652");
  assert.equal(phone("051-8047726", "051"), "051-804-7726");
  assert.equal(phone("02-547- 0041", "02"), "02-547-0041");
  for (const none of ["", "-", "2", "-31"]) assert.equal(phone(none, "02"), "");
  const area = (slug: string) => areaCode(REGIONS.find((r) => r.slug === slug)!.clinics);
  assert.deepEqual([area("gwangju"), area("seoul-gangnam"), area("gg-ilsan")], ["062", "02", ""]);
  for (const r of REGIONS) for (const c of r.clinics) assert.match(phone(c[2], areaCode([c])), /^$|^1[5-8]\d\d-\d{4}$|^0\d{1,3}-\d{3,4}-\d{4}$/);
});
