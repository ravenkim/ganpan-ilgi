import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { SignKind } from "@/lib/sign";

export const size = { width: 1200, height: 630 };
const asset = (name: string) => readFile(join(process.cwd(), "src/assets", name));

/** 공유 그림: 이름이 적힌 불 켜진 간판 */
export async function signImage(name: string, sign: SignKind, under: string) {
  const green = sign === "named" || sign === "titled";
  const [font, wall] = await Promise.all([asset("Pretendard-ExtraBold.otf"), asset(green ? "og-green.jpg" : "og-white.jpg")]);
  const at = sign === "named" ? name.indexOf("피부과") : -1;
  const parts = at < 0 ? [name] : [name.slice(0, at), "피부과", name.slice(at + 3)];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundImage: `url(data:image/jpeg;base64,${wall.toString("base64")})`, color: green ? "#fff" : "#0a1220", fontFamily: "P" }}>
        <div style={{ display: "flex", whiteSpace: "pre", letterSpacing: "-0.04em", fontSize: Math.min(140, 900 / Math.max(name.length, 1)) }}>
          {parts.map((t, i) => (
            <span key={i} style={{ color: i === 1 ? "#ffd21f" : undefined }}>
              {t}
            </span>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: 10, fontSize: 34, letterSpacing: "-0.02em" }}>{under}</div>
      </div>
    ),
    { ...size, fonts: [{ name: "P", data: font, weight: 800 }] },
  );
}
