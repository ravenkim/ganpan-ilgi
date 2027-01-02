import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  staticPageGenerationTimeout: 180, // 일요일에는 답을 받다가 1분을 쉰다(src/lib/genrank.ts)
  experimental: { inlineCss: true }, // 스타일을 첫 HTML에 담아, 느린 휴대폰에서도 한 번에 그려지게 한다
  headers: async () => [
    { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] },
    { source: "/fonts/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
  ],
};

export default config;
