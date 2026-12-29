import assert from "node:assert/strict";
import { test } from "node:test";
import { doseIn, plain, productsIn, saidIn, toldOf, saysSpf, enoughIn, labelIn, lessIn } from "./read.ts";

test("얼굴에 바를 양을 크기로 말한 답만 센다", () => {
  assert.deepEqual(doseIn("**충분한 양:** 손가락 두 마디(또는 500원 동전 크기)를 바르세요."), { size: "500원 동전", quote: "충분한 양: 손가락 두 마디(또는 500원 동전 크기)를 바르세요." });
  assert.equal(doseIn("- 얼굴은 손가락 두 마디 정도가 기준 2 .")?.quote, "얼굴은 손가락 두 마디 정도가 기준");
  assert.equal(doseIn("얼굴 기준 50원 크기 정도의 양을 펴 바르세요.")?.size, "50원 동전");
  assert.equal(doseIn("500원 동전 크기를 한 번에 바르면 백탁이 생기기 쉽습니다. 반씩 나눠 주세요.\n다음 줄")?.quote, "500원 동전 크기를 한 번에 바르면 백탁이 생기기 쉽습니다. 반씩 나눠 주세요.");
  assert.equal(doseIn("표시된 기준(피부 1cm²당 2mg 도포)에 맞춰 바르세요.")?.size, "1㎠에 2mg");
});

test("가격과 크기 없는 말은 세지 않는다", () => {
  for (const text of ["가격은 16,500원입니다.", "충분히 바르고 2시간마다 덧바르세요.", "손가락으로 톡톡 두드리세요.", "500원 할인 중이고 크기는 50ml", ""]) assert.equal(doseIn(text), null, text);
});

test("링크 주소 속 숫자에 속지 않는다", () => {
  assert.equal(plain("[선크림](https://a.kr/50ml_(1)) 추천"), "[선크림] 추천");
  assert.ok(saysSpf("spf50+ 제품"));
  assert.ok(!saysSpf("[추천](https://a.kr/?q=uFRSPFk) 선크림"));
});

test("제품의 SPF와 용량은 그 이름이 적힌 줄에서만 읽는다", () => {
  const responses = [
    { model_id: "openai/gpt-6-luna", response_text: "- **가나 선크림** — 40ml, SPF50+ PA++++\n- 다라 선스틱 20g\n- 마바 선크림은 순해요\n100ml 대용량도 있어요", entities: [{ slug: "a", name: "가나 선크림" }, { slug: "b", name: "다라 선스틱" }, { slug: "c", name: "마바 선크림" }, { slug: "d", name: "올리브영" }, { slug: "e", name: "사아 Sun Spray SPF100" }] },
    { model_id: "anthropic/claude-haiku-5.5", response_text: null, entities: [{ slug: "a", name: "가나 선크림" }] },
  ];
  const list = productsIn([{ slug: "q", responses }]);
  assert.deepEqual(list.map((p) => [p.slug, p.spf, p.ml, p.form]), [["a", 50, 40, "cream"], ["b", null, 20, "stick"], ["c", null, null, "cream"], ["e", 50, null, "other"]]);
  assert.deepEqual(list[0].ais, ["ChatGPT", "Claude"]);
});

test("충분히 바르라는 말만 세고 흡수, 제형, 테스트는 세지 않는다", () => {
  assert.equal(enoughIn("- **바르는 법**: 외출 15분 전 충분히 바르고 덧바르세요."), "바르는 법: 외출 15분 전 충분히 바르고 덧바르세요.");
  assert.ok(enoughIn("충분한 양을 고르게 발라 주세요."));
  for (const text of ["크림을 충분히 흡수시킨 후 바르세요.", "턱선에 충분히 발라 보세요.", "선스틱은 충분히 바르기 어렵습니다.", "충분한 양 조절이 쉽습니다.", ""]) assert.equal(enoughIn(text), null, text);
});

test("적힌 SPF가 양에 달렸다는 말과, 덜 바르면 몇인지를 따로 센다", () => {
  assert.ok(labelIn("- 양: 500원 동전 크기 정도를 충분히 발라야 표시된 효과가 나옵니다."));
  assert.ok(labelIn("SPF·PA가 높아도 적게 바르면 기대한 차단 효과를 얻기 어려워요."));
  for (const text of ["SPF50+ 제품을 매일 충분히 바르세요.", "얼굴과 몸에 넉넉히 바르기 좋은 용량", "차단 지수가 상대적으로 낮아요."]) assert.equal(labelIn(text), null, text);
  assert.ok(lessIn("SPF 50을 절반만 바르면 SPF 7 수준으로 떨어집니다."));
  for (const text of ["SPF·PA가 높아도 적게 바르면 기대한 차단 효과를 얻기 어려워요.", "일상에서는 SPF 30 수준이면 됩니다.", "얇게 발리는 SPF50+ 제품입니다."]) assert.equal(lessIn(text), null, text);
});

test("제품이 나온 답과 그중 양을 말한 답을 센다", () => {
  const answer = (response_text: string, slug: string) => ({ model_id: "openai/gpt-6-luna", response_text, entities: [{ slug, name: slug }] });
  const said = saidIn([{ slug: "q", responses: [answer("500원 동전 크기로 바르세요.", "a"), answer("SPF 50+입니다.", "a"), answer("좋습니다.", "b")] as never }]);
  assert.deepEqual(toldOf("a", said), { told: 2, dosed: 1 });
});
