import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // 스팀 호스트는 뺐다(2026-12-30) — 스팀 그림은 변환 없이 바로 받는다(lib/cover-src, lib/image-hosts 와 같은 목록).
      // 빼 두면 봇이 옛 변환 주소를 다시 불러도 변환이 일어나지 않는다
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
    ],
  },
  // 크롤러 스크립트(tsx)와 서버 코드가 같은 저장소를 공유하므로 서버 외부 패키지 지정
  serverExternalPackages: ["web-push", "cheerio"],
  // 옮긴 주소(2026-12-03). 플레이테스트가 라운지 메뉴 칸이 되며 /playtests 에서 ROUTES.playtests(/lounge/playtests)로 옮겼다.
  // 공유된 옛 링크와 검색 결과가 끊기지 않게 영구 이동으로 넘긴다. 이 설정 파일은 @/ 별칭 모듈(lib/routes)을 못 읽어 글자로 적는다
  // 인디게임 허브(/indie/hub)와 슈퍼루키(/rookies)는 인디 게임 화면(/indie) 하나로 합쳤다(2026-12-30 메뉴 정리). 같은 이유로 영구 이동이다.
  // /indie/hub 는 /indie/<slug> 보다 먼저 걸린다(redirects 는 파일 경로보다 앞선다) — 인디 글 slug 는 무작위 꼬리가 붙어 "hub" 가 될 수 없다
  async redirects() {
    return [
      { source: "/playtests", destination: "/lounge/playtests", permanent: true },
      { source: "/indie/hub", destination: "/indie", permanent: true },
      { source: "/rookies", destination: "/indie", permanent: true },
    ];
  },
  // 새 버전 안내(app-shell/update-notice)가 견줄 이 번들의 배포 표식. 서버 쪽은 /api/version 이 같은 변수를 실행 때 읽는다(lib/pwa)
  env: { NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "local" },
};

export default nextConfig;
