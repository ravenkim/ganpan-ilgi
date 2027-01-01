import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** 아이폰 홈 화면의 그림: 동전 고리 안에 짠 1cm */
export default function Icon() {
  const disc = { display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 180 } as const;
  return new ImageResponse(
    <div style={{ ...disc, borderRadius: 0, width: 180, height: 180, background: "#ffd400" }}>
      <div style={{ ...disc, width: 132, height: 132, border: "8px dashed #17140d" }}>
        <div style={{ ...disc, width: 56, height: 56, background: "#fff" }} />
      </div>
    </div>,
    size,
  );
}
