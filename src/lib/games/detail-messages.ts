// 게임 상세 화면(기획서 v2.0 S-05) 개편 문구. 목업의 마디 이름을 그대로 쓴다 — 기획서, 목업, 화면이 같은 말을 해야
// 기획 쪽과 이야기할 때 "그 칸" 이 하나로 가리켜진다. 오래된 상세 문구는 lib/games/messages 의 GAME_MESSAGES 에 그대로 있다.

export const DETAIL_MESSAGES = {
  /** 평점 칸 이름표. 목업은 영문 "CRITIC SCORES" 인데 유저 점수까지 같은 줄에 서서 "평점" 으로 묶었다 */
  /** 점수 줄 이름표(피드백 v11 목업 "CRITIC SCORES") */
  scoresLabel: "평론가 점수",
  /** 제목 위 플랫폼 배지 묶음의 낭독기 이름 */
  platformsLabel: "지원 플랫폼",
  /** 출시일 띠의 남은 날(game-detail/hero 의 ReleaseBanner) */
  releaseDday: (days: number) => `D-${days}`,
  /** 히어로 오른쪽 정보 판(hero 의 InfoCard) 출시일 줄 머리 */
  releaseRowLabel: "출시",
  /** 정보 판 출시일 줄의 남은 날 칸 — 남은 날이 0 인 날 */
  releaseToday: "오늘",
  /** 출시 전 게임의 평점 자리(기획서 v2.0 S-05: 평점은 출시작만) */
  scoresAfterRelease: "출시 후 평점이 표시돼요",
  scoresPending: "평점을 아직 모으는 중이에요.",
  scoreLabel: { metacritic: "METACRITIC", opencritic: "OPENCRITIC", ign: "IGN" },
  /** 셋 중 이 매체만 점수가 없을 때(game-detail/scores) */
  scoreNone: "점수 없음",
  /** 히어로 버튼(목업 "가격 알림"). 팝업 안 저장 버튼까지 같은 팝업이라 긴 말(가격 알림 받기)은 할인 예측 판이 아니라 여기서 줄인다 */
  heroAlert: "가격 알림",
  /** 상세 머리의 공유 단추(game-detail/share-button). 휴대폰은 기기 공유 창, 그 밖은 링크 복사 */
  share: "공유",
  shareCopied: "링크를 복사했어요",
  shareCopyFailed: "링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요",
  playtimeTitle: "플레이타임",
  /** "메인 + 추가" 에서 "메인 + 서브" 로(2026-11-11 사용자 지정). 옛 카드(playtime-card)와 같은 말이 됐다 */
  playtimeItems: { mainStoryHours: "메인 스토리", mainExtraHours: "메인 + 서브", completionistHours: "완전 정복" },
  playtimeUnit: "시간",
  /** 습니다체(2026-11-23 사용자 지정) — 할인 예측의 빈 문구와 같은 결이다 */
  playtimeEmpty: "플레이타임 정보를 아직 모으는 중입니다.",
  priceHeading: "플랫폼별 가격 비교",
  upcomingHeading: "출시 정보",
  releaseRow: "출시일",
  metacriticRow: "메타크리틱",
  hardwareRow: "지원",
  versionRow: "버전",
  userScoreRow: "유저 점수",
  listPriceRow: "정가",
  currentPriceRow: "현재 가격",
  /** 플랫폼 카드의 구독 줄(게임패스, PS Plus 등). 사용자는 "지원하는 게임패스" 라 불렀다(2026-11-16) — 스토어마다 구독 이름이 달라 묶음 이름으로 쓴다 */
  subscriptionRow: "구독",
  /** 구독이 없을 때 — 다른 빈 줄과 같은 "-"(2026-11-23 사용자) */
  subscriptionNone: "-",
  /** 고른 플랫폼 카드에 패치 기록이 없을 때(game-detail/patch-notes-panel). 2026-11-23 사용자 지정 문구 — 전에는 기록 있는 스토어 카드를 고르라고 했다 */
  patchesNoneForPick: "업데이트 내역을 확인 중입니다.",
  upcomingTag: "출시 예정",
  releaseAlert: "출시 알림 받기",
  releaseUnknown: "미정",
  chartHeading: "가격 변동 추이",
  chartMore: "자세히 보기",
  chartEmpty: "가격이 바뀌면 기록이 쌓이고, 그때부터 그래프가 그려져요.",
  chartShort: (since: string) => `가격 기록은 ${since}부터 모으고 있어요. 날이 지날수록 그래프가 채워져요.`,
  forecastTitle: "할인 예측",
  forecastAlert: "알림 설정하기",
  // 할인 예측 판(components/discount-forecast, 2026-12-16 사용자 확정 시안).
  // 이전 기록으로 본 사실과 예상 값만 말한다 — 사라, 기다려라, 아낄 수 있다는 권유는 쓰지 않는다(사용자 "그런 멘트는 싹다 바꿔야").
  // "근거", "지난", "기록이 쌓이면" 꼴은 쓰지 않는다(같은 날 사용자). 습니다체, 마침표
  forecastNext: "다음 세일",
  /** 다음 세일 날이 공지된 것인지 셈한 것인지 */
  forecastSure: { confirmed: "확정", estimated: "예상", cycle: "예상" } as const,
  forecastStarts: (month: number, day: number) => `${month}월 ${day}일 시작`,
  forecastDaysUntil: (n: number) => `${n}일 뒤`,
  forecastWhenUnknown: "시기는 아직 알 수 없습니다",
  forecastExpectedLabel: "예상가",
  forecastExpectedUnknown: "예상가는 아직 알 수 없습니다.",
  /** 다음 세일 칸 밑 한 줄 — 날짜와 예상가를 무엇으로 셈했는지 */
  forecastWhenSource: { confirmed: "스토어가 공지한 일정입니다.", estimated: "예년 세일 시기로 예상했습니다." } as const,
  forecastCycleSource: (days: number) => `이전 세일 간격(약 ${days}일)으로 예상했습니다.`,
  forecastSameSaleSource: (name: string, pct: number) => `작년 ${name} 할인율(-${pct}%)로 예상했습니다.`,
  forecastRecentSource: (pct: number) => `최근 세일 할인율(-${pct}%)로 예상했습니다.`,
  forecastPeersSource: (count: number, pct: number) => `비슷한 가격대 스팀 게임 ${count.toLocaleString("ko-KR")}개의 첫 할인율(-${pct}%)로 예상했습니다.`,
  /** 비슷한 게임이 첫 할인까지 걸린 날. 이 게임이 언제 할인한다는 말이 아니라 그 게임들에 있었던 일이다 */
  forecastPeersWhen: (days: number) => `비슷한 게임은 출시 약 ${days}일 뒤에 처음 할인했습니다.`,
  /** 예상가가 여럿일 때 둘째부터 붙는 이름(2026-12-16 사용자 "예측이 여러 개 나와도 됨") */
  forecastEstimateLabel: {
    "same-sale": (name: string) => `작년 ${name} 기준`,
    recent: "최근 세일 기준",
    peers: "비슷한 게임 기준",
  } as const,
  /** 바깥 기록 출처(IsThereAnyDeal 이용 약관: 밝히거나 링크를 단다). 제휴처럼 읽히지 않게 "가져왔다" 로만 쓴다 */
  forecastCredit: { before: "이전 가격 기록 일부는 ", link: "IsThereAnyDeal", after: "에서 가져왔습니다." },
  forecastNewWindow: "(새 창에서 열림)",
  forecastNow: "지금 가격",
  forecastRunning: (name: string | null, daysLeft: number | null) => `${name ?? "할인"} 중${daysLeft !== null ? `, ${daysLeft}일 남음` : ""}`,
  /** 이전 세일 최저가 칸 이름(2026-12-16 사용자 "2025년 설 세일 (최저가) 이렇게") — 스팀 세일 기간이 아니면 달로 부른다 */
  forecastLowest: (year: string, sale: string | null, month: number) => `${year}년 ${sale ?? `${month}월 할인`} (최저가)`,
  forecastNoSaleLabel: "이전 세일",
  forecastNoSale: "할인한 적 없음",
  /** 할인 중일 때 이전 최저가 칸 오른쪽 — 지금 값과의 사이를 사실로만 */
  forecastVsNow: (diff: number, amount: string) => (diff > 0 ? `지금보다 ${amount} 낮음` : diff === 0 ? "지금 가격과 같음" : `지금이 ${amount} 더 낮음`),
  /** 예측도 값도 없는 판. 두 줄이다 */
  forecastEmpty: ["아직 할인 예측이 없습니다.", "세일 소식이 나오면 바로 알려 드립니다."] as const,
  /** 히어로의 게시판 링크(game-detail/posts-link) */
  postsLink: (n: number) => `이 게임 리뷰와 공략 ${n.toLocaleString("ko-KR")}개 보기`,
  postsFirst: "이 게임 첫 리뷰 쓰기",
  /** 좁은 화면 바닥 구매 띠(game-detail/buy-bar) */
  buyBarBest: (name: string) => `최저가 | ${name}`,
  buyBarCta: "구매하기",
  buyBarFree: "무료로 받기",
  /** 스토어 주소가 없는 띠 — 가격 비교 마디로 내려간다 */
  buyBarCompare: "가격 비교",
  /** 스크롤 머리바의 단추(game-headbar) */
  /** 피드백 v11 #8 로 "가격 알림 관리" 로 바꿨다가 2026-11-16 사용자 지시로 "가격 알림" 으로 되돌렸다. 긴 말은 히어로 단추 칸에서 종 아이콘을 눌러 작게 만들었다 */
  headbarAlert: "가격 알림",
  /** 할인 예측 아래 고지. 안내가 아니라 고지라 격식체다(2026-11-11 사용자). 2026-12-16 한 문장으로 줄였다 */
  forecastDisclaimer: "실제 세일 일정과 가격은 달라질 수 있습니다.",
  /** 2026-11-23 사용자 "최신 관련 뉴스 -> 최신 뉴스" */
  newsHeading: "최신 뉴스",
  newsMore: "더보기",
  newsEmpty: "관련 뉴스가 아직 없습니다.",
  /** 패치 기록도 사양도 없을 때 한 줄로 접은 마디(game-detail/updates) */
  // -습니다체다(2026-11-20 사용자 지정 "없어요 -> 없습니다")
  updatesEmpty: "업데이트 노트와 성능 정보가 아직 없습니다.",
  updatesEmptyUpcoming: "출시 뒤 업데이트 노트와 성능 정보가 채워져요.",
  tabPatches: "업데이트 노트",
  /** 업데이트 노트 접기(2026-11-11 사용자 "접었다 펼칠 수 있게"). 접힌 동안 단추가 몇 건이 더 있는지 말한다 */
  /** 업데이트 노트 마디 오른쪽 위 단추와 그 팝업 제목(2026-11-23, 아래로 펴던 "N건 모두 보기" 를 걷었다) */
  patchesAll: "전체 보기",
  patchesAllTitle: (platform: string, n: number) => `${platform} 업데이트 노트 ${n.toLocaleString("ko-KR")}건`,
  patchesPlatformLabel: "업데이트 노트 플랫폼",
  tabPerf: "성능 정보",
  tabsLabel: "업데이트와 성능",
  perfNone: "사양 정보가 아직 없어요. PC 스토어가 알려 준 사양만 보여 드려요.",
  perfUpcoming: "출시 전이라 성능 정보가 아직 없어요.",
  /** 성능 정보 탭 아래 플랫폼별 한 줄(game-detail/perf-row) */
  perfRowTitle: "플랫폼별 성능",
  /** 칸 안 줄 이름 — 성능 표지 밖의 스토어 사실(game-detail/perf-row). 표지 줄 이름은 lib/games/perf 의 perfLines */
  perfLineModel: "기종",
  perfLineDeck: "스팀덱",
  perfLineUpgrade: "업그레이드",
  moreHeading: "더 알아보기",
  sourcesHeading: "정보 출처",
} as const;
