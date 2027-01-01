import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { partOf, spfLeft } from "@/lib/dose";
import { CELL, COLS, H, W, percentOf, spread } from "@/lib/face";

export const size = { width: 1200, height: 630 };
const asset = (name: string) => readFile(join(process.cwd(), "src/assets", name));

/** 공유 그림: 왼쪽은 튜브에 적힌 말, 오른쪽은 짠 만큼만 선크림이 발린 얼굴 */
export async function creamImage(line: string, mm = 10, spf = 50) {
  const [font, face] = await Promise.all([asset("Pretendard-ExtraBold.otf"), asset("face.jpg")]);
  const part = partOf(mm), cells = [...spread(part).done].flatMap((on, i) => (on ? `M${(i % COLS) * CELL} ${Math.floor(i / COLS) * CELL}h5.5v5.5h-5.5z` : [])).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><filter id="b"><feGaussianBlur stdDeviation="3.5"/></filter><path d="${cells}" fill="#fffcf6" fill-opacity=".8" filter="url(#b)"/></svg>`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffd400", color: "#17140d", fontFamily: "P", letterSpacing: "-0.03em" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 680, padding: "56px 40px 52px 60px" }}>
          <div style={{ display: "flex", fontSize: line.length > 34 ? 42 : 52, lineHeight: 1.22, wordBreak: "keep-all" }}>{line}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34 }}>{part < 0.95 ? `얼굴의 ${percentOf(part)}%에서 끝. 다 펴 바르면` : "얼굴 전체에 발리고, 통에 적힌 대로"}</div>
            <div style={{ display: "flex", fontSize: 124, lineHeight: 1.1, whiteSpace: "nowrap", letterSpacing: "-0.05em" }}>{`SPF ${spfLeft(spf, part)}`}</div>
          </div>
        </div>
        <div style={{ display: "flex", position: "relative", width: 520, height: 630, overflow: "hidden", background: "#6fc5f0" }}>
          <img src={`data:image/jpeg;base64,${face.toString("base64")}`} width={W * 0.8} height={H * 0.8} style={{ position: "absolute", left: 12, top: 630 - H * 0.8 }} />
          <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={W * 0.8} height={H * 0.8} style={{ position: "absolute", left: 12, top: 630 - H * 0.8 }} />
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "P", data: font, weight: 800 }] },
  );
}
