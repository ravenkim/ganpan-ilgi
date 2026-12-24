import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { COIN_MM, partOf, spfAt, spfText } from "@/lib/dose";

export const size = { width: 1200, height: 630 };
const asset = (name: string) => readFile(join(process.cwd(), "src/assets", name));

/** 공유 그림: 왼쪽은 튜브에 적힌 말, 오른쪽은 손바닥에 짠 크림과 500원 동전 고리 */
export async function creamImage(line: string, mm = 10, spf = 50) {
  const [font, hand] = await Promise.all([asset("Pretendard-ExtraBold.otf"), asset("hand.jpg")]);
  const px = 4.2, d = mm * px, coin = COIN_MM * px, x = 290, y = 335; // 크림의 가운데
  const round = (w: number, more: object) => ({ position: "absolute" as const, left: x - w / 2, top: y - w / 2, width: w, height: w, borderRadius: w, ...more });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffd400", color: "#17140d", fontFamily: "P", letterSpacing: "-0.03em" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 640, padding: "56px 40px 52px 60px" }}>
          <div style={{ display: "flex", fontSize: line.length > 34 ? 42 : 52, lineHeight: 1.22, wordBreak: "keep-all" }}>{line}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34 }}>통에는 {spf >= 50 ? "50+" : spf}, 이만큼 짜면</div>
            <div style={{ display: "flex", fontSize: 124, lineHeight: 1.1, whiteSpace: "nowrap", letterSpacing: "-0.05em" }}>{`SPF ${spfText(spfAt(spf, partOf(mm)))}`}</div>
          </div>
        </div>
        <div style={{ display: "flex", position: "relative", width: 560, height: 630, overflow: "hidden", background: "#6fc5f0" }}>
          <img src={`data:image/jpeg;base64,${hand.toString("base64")}`} width={427} height={972} style={{ position: "absolute", left: x - 172, top: y - 532 }} />
          <div style={round(coin, { border: "4px dashed #17140d" })} />
          <div style={round(d + 8, { background: "#c9a68e" })} />
          <div style={round(d, { background: "#fffdf9" })} />
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "P", data: font, weight: 800 }] },
  );
}
