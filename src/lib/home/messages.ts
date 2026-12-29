// 홈 문구(2026-10-02 홈 재구성). "-해요"체, 가운뎃점과 화살표 글자를 쓰지 않는다.
//
// 머리 약속 한 줄("같은 게임, 제일 싼 곳을 찾아 드려요")과 숫자 셋, 가격 알림 입구를 같은 날 걷었다(사용자: "이건 빼라").
// 홈은 다시 세일 배너, 할인 격자로 시작한다.
export const HOME_MESSAGES = {
  /** 히어로(기획서 v2.0 S-01, 목업 v66). 둘째 조각만 브랜드색이다 */
  heroLead: "이 게임, 지금 어디서",
  heroAccent: "얼마에?",
  // "한" 과 "화면에서" 는 줄 없는 공백으로 묶는다 — 360~390폭에서 "한" 만 윗줄 끝에 남았다(2026-10-30)
  heroBody: "플랫폼별 가격과 할인 기록, 최신 뉴스를 한\u00a0화면에서 확인해요.",
  heroSearchLabel: "게임 검색",
  // 390폭에서 칸이 글자 열 개 남짓이라 "게임 이름, 장르, 개발사로 찾아보세요" 가 "찾" 에서 잘렸다(2026-10-30). 머리띠 검색과 같은 말로 줄인다
  heroSearchPlaceholder: "게임, 장르, 개발사",
  heroSearchCta: "검색",
  /** 기획서 v2.0 S-01 줄 이름 */
  todayDealsTitle: "오늘의 할인",
  upcomingTitle: "출시 예정",
  upcomingEmpty: "출시일이 잡힌 게임이 아직 없어요.",
  popularGamesTitle: "인기 게임",
  genresTitle: "장르 바로가기",
  discountsTitle: "지금 할인 중",
  storeDealsTitle: "스토어만 바꿔도 더 싸요",
  storeDealsNote: "같은 기기에서 고를 수 있는 스토어끼리 견줬어요",
  popularTitle: "지금 인기 순위",
  popularNote: "스토어 판매 순위 기준",
  budgetTitle: "만 원 이하로 사는 할인",
  endingSoonTitle: "곧 할인 마감",
  endingSoonEmpty: "종료 시각이 공개된 할인이 없어요.",
  newsTitle: "뉴스",
  releasesTitle: "최근 출시",
  seeAll: "전체 보기",
  allGames: "전체 게임 목록",
  railPrev: "이전 게임 보기",
  railNext: "다음 게임 보기",
  discountsEmptyTitle: "지금 할인 중인 게임이 없어요",
  discountsEmptyBody: "할인 중인 게임이 확인되면 이 자리에 표시돼요.",
  discountsEmptyAction: "전체 게임 목록 보기",
  /** 이야기 화면 히어로(2026-12-29 시안 2안, components/home/talk) */
  talkTitle: "인디 게임 이야기",
  talkSeeAll: "전체 보기",
  talkListLabel: "이야기를 볼 게임",
  talkOpinions: "해 본 사람들의 의견",
  talkAsk: (title: string) => `${title}, 해 보셨나요?`,
  talkWrite: "한마디 남기기",
  // 의견이 아직 없는 게임의 빈 대화 자리. 안내 문구라 합니다체로 쓴다
  talkEmpty: "아직 의견이 없습니다.",
  talkEmptyHint: "첫 한마디를 남겨 보세요.",
  /** 버전 고르기 — 비교하는 동안만 두는 임시 단추다(components/home/version-switch) */
  versionLabel: "홈 화면",
  versionNew: "이야기 홈",
  versionOld: "검색 홈",
  /** 개발 환경에서만 보인다(lib/home/db-failure) */
  devDbHint: "DB 에 연결하지 못했어요. .env.local 의 DATABASE_URL 을 확인하고 pnpm db:migrate 를 실행하세요.",
} as const;
