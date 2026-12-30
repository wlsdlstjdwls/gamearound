// 커버 그림을 스토어 서버에서 바로 받을 때의 주소 규칙(순수 함수). 그리는 쪽은 components/ui/steam-cover-image, game-card 의 CoverImage.
//
// 왜 바로 받나(2026-12-30): 스팀 커버를 next/image 변환(/_next/image)에 태웠더니 Meta 의 수집 봇이 srcset 의 폭 10종을 그림마다 다 받아 가
// 이틀 만에 변환 33,000건이 나갔다(Vercel 무료 한도는 월 5,000건, 넘으면 새 그림이 402 로 막힌다).
// 변환을 거쳐도 원본이 460x215 라 큰 카드에서는 흐렸다. 스팀이 두 배 판을 따로 주므로 그 둘을 브라우저가 고르게 한다 — 한도를 안 쓰고 더 선명하다.
// 대가는 용량이다(460 판 59KB, 920 판 186KB, 변환본은 webp 로 더 작았다). 작은 썸네일도 460 판을 받는다.

/** 스팀 그림 서버. 예전 주소(cdn.*)와 지금 주소(shared.*)가 DB 에 섞여 있다 */
const STEAM_IMAGE_HOSTS = ["shared.akamai.steamstatic.com", "cdn.akamai.steamstatic.com", "cdn.cloudflare.steamstatic.com"];
/** 카드용 가로 배너와 그 두 배 판. 같은 폴더에 파일 이름만 다르다 */
const STEAM_HEADER_FILE = "/header.jpg";
const STEAM_HEADER_2X_FILE = "/header_2x.jpg";
/**
 * 두 배 판이 있는 주소 꼴 — 앱 번호 아래에 해시 폴더가 낀 새 주소(.../apps/2155070/be0b66.../header.jpg).
 * 2026-12-30 실측(화면 네 곳의 커버 93개): 해시 폴더가 있는 81개는 전부 두 배 판이 있었고, 없는 옛 주소 12개는 8개가 404 였다
 * (레드 데드 리뎀션 2, 엘든 링 같은 오래된 인기작이 여기 든다). 옛 주소까지 찔러 보면 목록을 열 때마다 404 가 나서 해시 꼴만 후보로 준다
 */
const STEAM_HASHED_HEADER = /\/apps\/\d+\/[0-9a-f]{20,}\/header\.jpg$/;
/** 두 판의 실제 가로 픽셀 — srcset 의 폭 표기로 쓴다 */
export const STEAM_HEADER_WIDTH = 460;
export const STEAM_HEADER_2X_WIDTH = 920;

const PSSTORE_IMAGE_HOST = "image.api.playstation.com";
/** 수집이 붙여 둔 폭 질의(psstore/constants 의 PSSTORE_COVER_WIDTH 640 은 764x430 으로 온다) */
const PSSTORE_WIDTH_PARAM = "w";
/** 큰 카드용 폭. 1280 을 달라면 1440x810(100KB)이 온다(2026-12-30 실측). 원본은 3840x2160(570KB)이라 쓰지 않는다 */
export const PSSTORE_LARGE_WIDTH = 1280;

function parse(url: string): URL | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

export function isSteamImage(url: string): boolean {
  const u = parse(url);
  return u !== null && STEAM_IMAGE_HOSTS.includes(u.hostname);
}

/**
 * 스팀 커버의 두 배 판 주소. 해시 폴더가 낀 가로 배너가 아니면 null — 옛 주소, 한국어판 배너(header_koreana.jpg), 다른 그림은 원래 그림만 쓴다.
 * 꼴이 맞아도 두 배 판이 없을 수 있다 — 그리는 쪽이 실패하면 원래 그림으로 되돌아간다.
 */
export function steamCover2x(url: string): string | null {
  const u = parse(url);
  if (!u || !STEAM_IMAGE_HOSTS.includes(u.hostname) || !STEAM_HASHED_HEADER.test(u.pathname)) return null;
  u.pathname = u.pathname.slice(0, -STEAM_HEADER_FILE.length) + STEAM_HEADER_2X_FILE;
  return u.toString();
}

/** 브라우저가 화면 폭과 배율에 맞춰 고를 후보 줄 */
export function steamCoverSrcSet(url: string, url2x: string): string {
  return `${url} ${STEAM_HEADER_WIDTH}w, ${url2x} ${STEAM_HEADER_2X_WIDTH}w`;
}

/**
 * 큰 카드에 놓을 커버 주소. PlayStation 그림만 더 큰 폭으로 바꾸고 나머지는 그대로 돌려준다
 * (스팀은 두 배 판을 srcset 이 고르고, 다른 스토어는 폭을 고를 방법을 확인하지 않았다).
 */
export function largeCoverSrc(url: string | null): string | null {
  if (!url) return url;
  const u = parse(url);
  if (!u || u.hostname !== PSSTORE_IMAGE_HOST || !u.searchParams.has(PSSTORE_WIDTH_PARAM)) return url;
  u.searchParams.set(PSSTORE_WIDTH_PARAM, String(PSSTORE_LARGE_WIDTH));
  return u.toString();
}
