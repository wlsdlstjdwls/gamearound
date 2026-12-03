import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.akamai.steamstatic.com" },
      { protocol: "https", hostname: "shared.akamai.steamstatic.com" },
      { protocol: "https", hostname: "cdn.cloudflare.steamstatic.com" },
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
    ],
  },
  // 크롤러 스크립트(tsx)와 서버 코드가 같은 저장소를 공유하므로 서버 외부 패키지 지정
  serverExternalPackages: ["web-push", "cheerio"],
  // 옮긴 주소(2026-12-03). 플레이테스트가 라운지 메뉴 칸이 되며 /playtests 에서 ROUTES.playtests(/lounge/playtests)로 옮겼다.
  // 공유된 옛 링크와 검색 결과가 끊기지 않게 영구 이동으로 넘긴다. 이 설정 파일은 @/ 별칭 모듈(lib/routes)을 못 읽어 글자로 적는다
  async redirects() {
    return [{ source: "/playtests", destination: "/lounge/playtests", permanent: true }];
  },
  // 새 버전 안내(app-shell/update-notice)가 견줄 이 번들의 배포 표식. 서버 쪽은 /api/version 이 같은 변수를 실행 때 읽는다(lib/pwa)
  env: { NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "local" },
};

export default nextConfig;
