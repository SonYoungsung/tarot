import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 상위 폴더의 다른 lockfile을 워크스페이스 루트로 잘못 추론하는 것 방지
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
