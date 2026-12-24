import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { inlineCss: true }, // 스타일을 첫 HTML에 담아, 느린 휴대폰에서도 한 번에 그려지게 한다
};

export default config;
