// 인디 홍보 축의 수치와 고정 목록 한 곳 — AGENTS §2. 화면, 검증, 서비스가 같은 값을 본다.

/**
 * 개발 단계 순서. 거르기 칩과 폼 라디오가 이 순서로 선다 — 아직 먼 것부터 나온 것 순.
 * 앞서 해보기(early_access)는 2026-12-03 걷었다(사용자 "앞서 해보기 없애기로 했었음"). 이미 그 단계였던 글은 0122 가 옮겼고 DB enum 에서도 뺐다
 */
/** 내 게임 관리 "다음에 할 일" 의 스크린샷 할 일 기준 — 이보다 적을 때만 할 일을 세운다(문구 "스크린샷 3장 이상 올리기") */
export const NEXT_ACTION_IMAGES_MIN = 3;

export const INDIE_STAGES = ["in_development", "demo", "released"] as const;

/**
 * 가격 방식(선택 칸, 2026-12-15 사용자 "인디게임 등록할 때 무료인지 체험판인지 등 입력 받으면 안되나, 선택사항으로").
 * 금액은 유료 계열에서만, 선택으로 받는다(2026-12-31 사용자 "인디라고 다 무료는 아닐 거 아냐, 금액 입력이 없나", indie_posts.price_amount).
 * 처음에는 받지 않았다 — 스토어마다, 할인마다 달라 적어 둔 값이 곧 틀린 값이 된다는 이유였다. 그래서 정가 하나만 받고 할인은 받지 않는다.
 * DB 는 글자 열(indie_posts.price_model)이고 null 이면 "적지 않음" 이다 — 화면은 그때 아무것도 세우지 않는다
 */
// demo_only: 아직 체험판만 나온 게임(2026-12-15 사용자 "아직 체험판만 있을 수도 있는 거고") — 본편 값이 정해지지 않았다
export const INDIE_PRICE_MODELS = ["free", "free_iap", "paid", "paid_demo", "demo_only"] as const;
export type IndiePriceModel = (typeof INDIE_PRICE_MODELS)[number];

/** 돈을 내는 방식 — 금액 칸은 이 둘에서만 선다 */
const PAID_MODELS: readonly IndiePriceModel[] = ["paid", "paid_demo"];
export function isPaidPriceModel(v: IndiePriceModel | "" | null | undefined): boolean {
  return Boolean(v) && PAID_MODELS.includes(v as IndiePriceModel);
}
/** 금액 상한(원). 콘솔 한정판도 20만 원 안쪽이라 100만 원이면 넉넉하고, 0 을 더 붙인 오타는 걸린다 */
export const INDIE_PRICE_AMOUNT_MAX = 1_000_000;
/**
 * 저장할 금액. 유료 계열이 아니면 버린다 — 유료로 금액을 적었다가 무료로 바꾼 글에 옛 금액이 남지 않게.
 * 0 이하도 버린다: 0원은 "무료" 방식이 말할 일이다
 */
export function indiePriceAmountFor(model: IndiePriceModel | null, amount: number | null): number | null {
  return isPaidPriceModel(model) && amount !== null && amount > 0 ? amount : null;
}

/** DB 글자 열을 가격 방식으로 읽는다. 모르는 값(지운 방식 등)은 적지 않은 것으로 접는다 */
export function asIndiePriceModel(v: string | null): IndiePriceModel | null {
  return v && (INDIE_PRICE_MODELS as readonly string[]).includes(v) ? (v as IndiePriceModel) : null;
}

/**
 * 플랫폼 키. games 의 platformEnum 을 안 쓰는 이유: 저쪽은 우리가 수집하는 스토어 축이라
 * 모바일, 웹이 없다. 인디 게임은 그 둘에서 나오는 일이 흔하다.
 */
export const INDIE_PLATFORMS = ["pc", "playstation", "xbox", "switch", "mobile", "web"] as const;
export type IndiePlatform = (typeof INDIE_PLATFORMS)[number];

/**
 * 장르 키(기획서 S-23 "장르 필수, 복수 선택"). 카탈로그 게임의 장르(lib/genres)를 그대로 안 쓰는 이유: 저쪽은 스토어가 주는
 * 낱말을 모은 긴 목록(무료 플레이, 대규모 멀티플레이어, 유틸리티 등)이라 등록 폼에서 고르기엔 섞인 것이 많다.
 * 처음에는 목업의 여덟 갈래와 레이싱 아홉이었는데, 2026-12-03 사용자 "장르는 왜케 적은거야" 로 넓혔다:
 *   카탈로그에 많은 장르 중 고를 만한 것(전략, 캐주얼, 슈팅, 스포츠, 격투, 아케이드, 보드, 음악, 파티) — 이름표를 카탈로그 이름과
 *   글자 그대로 맞춰 스토어 불러오기가 저절로 고른다(lib/indie/genre-match), 그리고 인디에 흔하지만 스토어 장르 축에 없는 것
 *   (로그라이크, 호러, 비주얼 노벨)을 더했다. 순서는 카탈로그에 흔한 것부터, 기타는 맨 끝.
 * 저장은 text[] 라 키를 더해도 DB 는 그대로다. 키를 빼면 그 키로 저장된 글의 장르가 화면에서 사라진다(genreLabels 가 버린다).
 */
export const INDIE_GENRES = [
  "action",
  "adventure",
  "rpg",
  "simulation",
  "strategy",
  "casual",
  "puzzle",
  "shooting",
  "platformer",
  "roguelike",
  "horror",
  "visual_novel",
  "card",
  "board",
  "sports",
  "racing",
  "fighting",
  "arcade",
  "music",
  "party",
  "other",
] as const;
export type IndieGenre = (typeof INDIE_GENRES)[number];
// 고를 수 있는 장르 수에 상한을 두지 않는다(2026-10-26). 예전에는 셋까지였지만 기획서 S-23 은 "필수, 복수 선택" 만 말하고,
// 카드의 장르 알약은 줄을 넘기면 다음 줄로 접혀(indie-card 의 IndieTagPills) 셋을 넘어도 화면이 깨지지 않는다.

/**
 * 플랫폼별 스토어 링크(기획서 S-23 "선택한 플랫폼마다 스토어 링크 입력란이 생김", S-19 "플랫폼별 구매하러 가기").
 * 따로 칸을 만들지 않고 links 에 종류 "store:<플랫폼>" 으로 싣는다 — 링크 묶음은 이미 jsonb 라 마이그레이션이 필요 없다.
 */
export const STORE_LINK_PREFIX = "store:";
export function storeLinkKind(p: IndiePlatform): string {
  return `${STORE_LINK_PREFIX}${p}`;
}
/** "store:pc" 면 pc, 아니면 null */
export function storeLinkPlatform(kind: string): IndiePlatform | null {
  if (!kind.startsWith(STORE_LINK_PREFIX)) return null;
  const p = kind.slice(STORE_LINK_PREFIX.length);
  return (INDIE_PLATFORMS as readonly string[]).includes(p) ? (p as IndiePlatform) : null;
}

/** 바깥 링크 종류. 스토어 하나로 묶은 이유: 스팀, itch.io, 구글 플레이를 칸마다 나누면 빈칸만 는다 */
export const INDIE_LINK_KINDS = ["store", "demo", "site", "community", "funding"] as const;
export type IndieLinkKind = (typeof INDIE_LINK_KINDS)[number];

/** 글자 수 상한. 카드 한 줄 소개는 좁은 화면에서 두 줄 안에 끝나야 한다 */
export const INDIE_TITLE_MAX = 60;
export const INDIE_TAGLINE_MAX = 80;
/** 본문. 스팀 상점 "이 게임에 대하여" 짧은 판이 1,500자 안팎이다 — 그 두 배면 하고 싶은 말은 다 들어간다 */
export const INDIE_BODY_MIN = 20;
export const INDIE_BODY_MAX = 3000;
export const INDIE_DEVELOPER_MAX = 40;
export const INDIE_RELEASE_NOTE_MAX = 30;
export const INDIE_LINK_MAX = 5;
export const INDIE_URL_MAX = 300;
export const INDIE_REPORT_REASON_MAX = 300;
export const INDIE_HIDE_REASON_MAX = 300;

/**
 * 한 사람이 동시에 살려 둘 수 있는 글 수. 승인 없이 바로 서는 대신 거는 첫 번째 상한이다.
 * 혼자 만드는 사람은 한두 개, 작은 팀도 대여섯이면 충분하다 — 그 이상은 광고 계정의 모양이다.
 */
export const INDIE_POSTS_PER_USER_MAX = 5;

/**
 * 새 글을 하루에 쓸 수 있는 수(레이트리밋). 상한(위)은 지우고 다시 쓰면 우회되니 시간으로 한 번 더 막는다.
 */
export const INDIE_CREATE_RATE = { limit: 3, windowSec: 86_400 } as const;

/**
 * 이만큼의 서로 다른 사람이 신고하면 관리자를 기다리지 않고 내려간다.
 * 하나면 경쟁작 한 사람이 남의 글을 내릴 수 있다. 셋으로 시작했다가 2026-10-27 사용자 지정으로 다섯으로 올렸다 —
 * 가입자가 적은 동안에는 잘 안 닿지만, 몇 사람이 짜고 남의 게임을 내리는 쪽이 더 큰 일이다.
 */
export const INDIE_REPORT_HIDE_THRESHOLD = 5;

/**
 * 글 하나에 붙는 그림 수. 첫 장이 커버이고 나머지가 스크린샷이다.
 * 스팀 상점은 스크린샷 다섯 장 이상을 권한다 — 커버 하나 더해 여섯.
 */
export const INDIE_IMAGE_MAX = 6;

/** 공개 목록 한 쪽(기획서 v2.0 4.3: 내가 만든 게임 12개) */
export const INDIE_PAGE_SIZE = 12;

/**
 * 카드 하트가 한 번에 묻는 인디 slug 수 상한(server/services/indie/wishes). 한 화면의 인디 카드(목록 12장 + 주목할 게임 + 홈 줄 12장)를
 * 넉넉히 넘는다 — 아무 배열이나 받지 않으려는 문턱이다(스토어 게임 하트의 WISHED_SLUGS_MAX 와 같은 값, 같은 이유)
 */
export const INDIE_WISHED_SLUGS_MAX = 120;

/** 홈 줄에 세우는 수. 이보다 적으면 줄을 안 세운다(INDIE_HOME_MIN) */
export const INDIE_HOME_LIMIT = 12;
/**
 * 홈 줄을 세우는 최소 수. 카드 한두 장짜리 줄은 넓은 화면에서 빈 줄처럼 보인다 —
 * 줄 하나가 홈 첫 화면 높이를 먹는데 거기 두 장이면 "아무도 안 쓰는 곳" 으로 읽힌다.
 */
export const INDIE_HOME_MIN = 4;

/** 슬러그 꼬리 길이. 같은 제목 두 글이 부딪히지 않게 붙이는 무작위 글자 수 */
export const INDIE_SLUG_SUFFIX_LENGTH = 6;
