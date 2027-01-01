import type { MetadataRoute } from "next";

/** 홈 화면에 추가하면 주소창 없이 열린다. 아침마다 거울 앞에서 바로 짜 보라고. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "오백원어치",
    short_name: "오백원어치",
    description: "선크림을 화면에 실물 크기로 짜서 얼굴에 바르고, 어디에서 끝나는지 봅니다.",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#ffd400",
    theme_color: "#f2c400",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/apple-icon", sizes: "180x180", type: "image/png" }],
  };
}
