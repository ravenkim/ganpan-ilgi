import assert from "node:assert/strict";
import { test } from "node:test";
import { COIN_MM } from "./dose.ts";
import { pxPerMm } from "./screen.ts";

// 이름, CSS 폭, 배율, 화면 폭(mm) = 짧은 변 픽셀 ÷ ppi × 25.4. 아이폰은 애플 제원, 갤럭시는 해상도와 대각선으로 센 ppi
const PHONES: [string, number, number, number][] = [
  ["iPhone SE(3세대)", 375, 2, (750 / 326) * 25.4],
  ["iPhone 11", 414, 2, (828 / 326) * 25.4],
  ["iPhone 11 Pro", 375, 3, (1125 / 458) * 25.4],
  ["iPhone 13 mini", 375, 3, (1080 / 476) * 25.4],
  ["iPhone 14", 390, 3, (1170 / 460) * 25.4],
  ["iPhone 16", 393, 3, (1179 / 460) * 25.4],
  ["iPhone 17", 402, 3, (1206 / 460) * 25.4],
  ["iPhone Air", 420, 3, (1260 / 460) * 25.4],
  ["iPhone 15 Pro Max", 430, 3, (1290 / 460) * 25.4],
  ["iPhone 16 Pro Max", 440, 3, (1320 / 460) * 25.4],
  ["Galaxy S24, S25", 360, 3, (1080 / 416) * 25.4],
  ["Galaxy Z Flip6", 360, 3, (1080 / 425) * 25.4],
  ["Galaxy A16", 360, 3, (1080 / 385) * 25.4],
  ["Galaxy S25 Ultra", 384, 3.75, (1440 / 498) * 25.4],
];

test("주요 휴대폰에서 맞추기 전의 동전이 실제 26.5mm와 9% 안에서 같다", () => {
  for (const [name, width, dpr, real] of PHONES) {
    const shown = (px: number) => (px * COIN_MM * real) / width;
    const mm = shown(pxPerMm({ ua: name, width, dpr, coarse: true })), old = shown(width / 65);
    const off = mm / COIN_MM - 1;
    if (process.env.TABLE) console.log(`| ${name} | ${real.toFixed(1)} | ${old.toFixed(1)}mm (${((old / COIN_MM - 1) * 100).toFixed(0)}%) | ${mm.toFixed(1)}mm (${(off * 100).toFixed(0)}%) |`);
    assert.ok(Math.abs(off) < (name.startsWith("iPhone") ? 0.05 : 0.09), `${name} ${mm}`);
  }
  assert.equal(pxPerMm({ ua: "Windows", width: 1920, dpr: 1, coarse: false }).toFixed(2), "3.78");
});
