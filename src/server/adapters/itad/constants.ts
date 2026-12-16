// IsThereAnyDeal API 상수(https://docs.isthereanydeal.com, API 2.11.0).
//
// 왜 이 소스인가(2026-12-16): 우리 가격 기록은 2026-09 부터라 같은 세일을 한 번밖에 못 봤다.
// ITAD 는 한국(KR, 원화) 스팀 가격 변경 기록을 2024-12 부터 준다(실측: Palworld 33건, 2024-12-07 ~ 2026-12-03).
// 콘솔 스토어(PlayStation, Xbox, Nintendo)는 ITAD 가 다루지 않는다 — 한국 상점 목록에 스팀, 에픽, GOG, Microsoft Store 뿐이다.
// 에픽은 서비스하지 않는다(lib/platform HIDDEN_PLATFORMS). 그래서 스팀만 받는다.
//
// 이용 약관: 공개 서비스의 상업적 이용 허용, IsThereAnyDeal 을 밝히거나 링크를 다는 것이 권장이다(SHOULD).
// 제휴처럼 보이게 하면 안 된다(MUST NOT). 화면의 출처 한 줄이 그 몫이다(lib/games/detail-messages 의 forecastCredit).

export const ITAD_API_BASE = "https://api.isthereanydeal.com";
export const ITAD_SITE_URL = "https://isthereanydeal.com";
/** 키는 앱 설정 화면(isthereanydeal.com/apps/my)에서 받는다. 이름은 사용자 계정의 앱 "gamearound" */
export const ITAD_API_KEY_ENV = "ITAD_API_KEY";

/** 한국 값만 받는다. 기록의 통화가 이 나라 통화로 온다 */
export const ITAD_COUNTRY = "KR";
/** ITAD 의 스팀 상점 번호(/service/shops/v1 실측) */
export const ITAD_STEAM_SHOP_ID = 61;
/** 스팀 앱 번호를 ITAD 게임 번호로 바꾸는 묶음 한도. 문서의 POST 본문 상한이 200개다 */
export const ITAD_LOOKUP_BATCH = 200;
/**
 * 기록을 어디부터 받을지. 기본값은 최근 3개월뿐이라(문서) 꼭 넘긴다.
 * 한국 기록이 2024-12 부터라 그 앞을 물어도 빈 값이지만, 나중에 더 오래 쌓이면 따라오도록 넉넉히 잡는다
 */
export const ITAD_HISTORY_SINCE = "2020-01-01T00:00:00Z";
/**
 * 요청 사이 간격. 한도는 5분에 100건이다(앱 화면 실측, 이메일을 확인하면 5분에 1,000건 — 문서).
 * 100건 / 300초 = 3초. 조금 띄워 3.1초로 둔다. 한도가 오르면 백필 스크립트의 --gap 으로 줄인다
 */
export const ITAD_REQUEST_GAP_MS = 3_100;
/** 429 를 받으면 한도 창(5분)이 지나도록 쉰다 */
export const ITAD_RATE_WINDOW_MS = 5 * 60 * 1000;
