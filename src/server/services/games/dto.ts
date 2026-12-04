// 공개 DTO — route, 컴포넌트가 받는 모양. 모두 JSON 직렬화 가능(Date → ISO 문자열).
// DB 행 타입을 그대로 노출하지 않는 이유: 스키마가 바뀌어도 화면 계약은 유지돼야 한다.
import type { StoreSaving } from "@/lib/games/saving";
import type { CompanyRole, ContentType, Currency, DeckCompat, OsFamily, Platform, Region, RequirementTier, SyncStatus, UpgradeKind, UserScoreKind } from "@/server/db/schema";

/**
 * 스토어 이용자가 매긴 점수. 평론가 점수와 축이 다르다.
 * value 는 0~100 정수이고 무슨 뜻인지는 kind 가 말한다 — 화면은 kind 를 보고 문구를 고른다(lib/user-score).
 */
export type UserScoreDto = { value: number; kind: UserScoreKind; count: number };

export type PlatformDto = {
  platform: Platform;
  /**
   * 이 가격을 파는 나라. 같은 기기라도 나라가 다르면 다른 행이라 화면에서 구분해 줘야 한다 —
   * 한국 계정으로 못 사는 가격을 아무 표시 없이 나란히 두면 최저가를 잘못 읽는다.
   */
  region: Region;
  storeUrl: string | null;
  releaseDate: string | null;
  currentVersion: string | null;
  listPrice: number | null;
  currentPrice: number | null;
  /** 위 두 가격의 통화. 가격은 최소 단위 정수라 화면은 이 값 없이 포맷할 수 없다 */
  currency: Currency;
  discountPct: number | null;
  /** 할인 기간, 행사명 (소스가 주는 만큼만. steam=종료+행사명, xbox=시작, 종료) */
  discountStartsAt: string | null;
  discountEndsAt: string | null;
  discountName: string | null;
  /** 지금 값이 역대 최저가인가(할인 중일 때만 참, lib/games/historic-low). 상세 가격 칸의 배지 */
  historicLow: boolean;
  metacriticScore: number | null;
  opencriticScore: number | null;
  /** IGN 점수 0~100(schema 의 ign_score). 화면은 10 으로 나눠 IGN 척도로 적는다 */
  ignScore: number | null;
  /** 메타크리틱 유저 점수. value 는 0~100(8.4 -> 84), count 는 매긴 사람 수. 스토어와 상관없는 값이라 기기 행마다 같다 */
  metacriticUser: { value: number; count: number } | null;
  /** 이 스토어 이용자들의 점수. 주지 않는 스토어(PlayStation, 닌텐도, Epic)는 null */
  userScore: UserScoreDto | null;
  lastSyncedAt: string | null;
  syncStatus: SyncStatus | null;
  /** 이 스토어가 "추가 콘텐츠 있음"이라고 알려준 값. DLC 목록을 못 가져오는 플랫폼에서도 유무는 말할 수 있다 */
  hasAddOns: boolean | null;
  /** 밸브가 매긴 스팀덱 구동 등급. 스팀 행에만 있고, 밸브가 아직 안 본 게임도 null 이다 */
  deckCompat: DeckCompat | null;
  /** 성능 표지(lib/games/perf 의 PERF_FEATURES 열쇠). Xbox, Steam 행만 채워진다. 옛 캐시에는 이 칸이 없어 화면은 ?? [] 로 읽는다 */
  perfFeatures?: string[];
  /**
   * 이 스토어가 말한 네이티브 구동 OS. 모르는 스토어(콘솔 전체)는 세 값이 다 null 이라
   * 화면이 "미지원" 과 "모름" 을 가를 수 있다 — false 와 null 을 같게 다루면 거짓을 자신 있게 말하게 된다.
   */
  nativeWindows: boolean | null;
  nativeMac: boolean | null;
  nativeLinux: boolean | null;
  /** 이 판의 한국어 지원(화면, 자막) / 한국어 음성. 스토어가 말하지 않았으면 null 이다(false 와 다르다) */
  koText: boolean | null;
  koVoice: boolean | null;
  /**
   * 이 플랫폼에서 이 게임을 포함하는 구독. 게임 단위가 아니라 플랫폼 단위로 매다는 이유:
   * Game Pass 는 Xbox 에서만 유효한데 게임 위에 붙여 두면 PS 탭을 보는 사람에게도
   * "구독으로 할 수 있다" 로 읽힌다. 값이 붙은 스토어 안에서만 말해야 참이다.
   */
  subscriptions: SubscriptionDto[];
};

export type NewsDto = {
  id: string;
  title: string;
  /** 제목 기계 번역(주간 맞춤 소식에 실린 영문 기사만, schema 의 news.titleKo). 있으면 목록이 이걸 제목으로 세우고 원문을 밑에 둔다 */
  titleKo?: string | null;
  url: string;
  sourceName: string;
  thumbnailUrl: string | null;
  /** 피드 소개글 한 줄(schema 의 news.summary). 없으면 줄을 세우지 않는다 */
  summary: string | null;
  publishedAt: string;
  /**
   * 홈 뉴스 목록에서 연결 게임 표시용.
   * coverUrl 은 기사 썸네일을 못 쓸 때 대신 그리는 그 게임의 대표 이미지다(components/news-list).
   * 2026-12-04: 루리웹은 이미지 서버가 우리 쪽 연결을 받지 않고 핫링크도 막아서 썸네일을 그릴 수 없다
   */
  game?: { slug: string; title: string; coverUrl?: string | null } | null;
};

/** 패치 기록 한 건. 본문은 담지 않는다 — 이유는 schema 의 patch_notes 주석(§10 저작권) */
export type PatchNoteDto = {
  id: string;
  /** 제목에서 읽어낸 버전. 버전을 안 적는 게시물이 흔해 null 이 기본이다 */
  version: string | null;
  title: string;
  /**
   * 우리가 쓴 한글 제목과 한글 요약. 스토어가 한국어 패치 노트를 주지 않아 채워 넣는 값이다.
   * 아직 안 채운 기록은 null 이고 화면은 원문 제목으로 폴백한다 — 채우는 일이 밀려도 목록은 선다.
   */
  titleKo: string | null;
  summaryKo: string | null;
  /**
   * 본문 원문(다듬은 단순 글)과 한글 전문(2026-11-18, sync/patch-translate). 줄 꼴은 `## 제목`, `- 목록`, 보통 줄뿐이다(lib/patch/body-blocks).
   * 아직 안 옮겼으면 bodyKo 가 null 이고 화면은 원문을, 원문도 없으면 요약이나 링크만 보인다.
   * 스토어가 처음부터 한국어로 준 공지는 둘이 같은 값이다.
   */
  bodyEn: string | null;
  bodyKo: string | null;
  /** 본문이 있는 스토어 페이지. 글 단위 주소를 주지 않는 소스는 null 이고 화면은 링크 없이 보여 준다 */
  url: string | null;
  publishedAt: string;
};

/**
 * 한 플랫폼의 패치 기록 묶음. "플랫폼별 패치 속도 비교"가 쓰는 모양이다.
 *
 * 속도 값은 전부 **우리가 모은 범위 안에서만** 참이다. 스토어가 돌려주는 최근 몇십 건만 받고
 * 수집을 시작하기 전의 패치는 아예 모른다 — 화면이 그 사실을 함께 말해야 한다.
 */
export type PlatformPatchesDto = {
  platform: Platform;
  region: Region;
  notes: PatchNoteDto[];
  /** 기록된 패치 사이 평균 간격(일). 기록이 2건 미만이면 계산할 수 없어 null */
  averageIntervalDays: number | null;
  /** 가장 최근 패치 시각 */
  latestAt: string | null;
  count: number;
};

export type PlaytimeDto = {
  mainStoryHours: string | null;
  mainExtraHours: string | null;
  completionistHours: string | null;
  lastSyncedAt: string | null;
};

export type SourceRefDto = {
  source: string;
  externalId: string;
  url: string | null;
};

/** 게임에 붙는 회사 요약. 상세 화면의 칩과 회사 화면 링크가 이 모양을 쓴다 */
export type GameCompanyDto = {
  slug: string;
  /** 화면에 그대로 쓸 이름. 한국어명이 있으면 한국어, 없으면 영문 */
  name: string;
  countryNameKo: string | null;
  /** ISO 3166-1 alpha-2. 국기를 그리는 열쇠다 — 나라 이름만으로는 어느 도형인지 못 고른다 */
  countryCode: string | null;
  role: CompanyRole;
};

/** 회사 화면의 헤더 */
export type CompanyDetail = {
  slug: string;
  name: string;
  nameEn: string;
  nameKo: string | null;
  countryCode: string | null;
  countryNameKo: string | null;
  /** 설립 연도만 쓴다 — 일 단위는 화면에서 의미가 없고 위키데이터 정밀도도 들쭉날쭉하다 */
  foundedYear: number | null;
  hqNameKo: string | null;
  websiteUrl: string | null;
  description: string | null;
  /** IGDB 로고(위키데이터에 없는 회사만 채운다, sync/company-igdb) */
  logoUrl: string | null;
  lastSyncedAt: string | null;
  gameCount: number;
  onSaleCount: number;
};

/** 회사 목록의 한 줄 */
export type CompanySummary = {
  slug: string;
  name: string;
  countryNameKo: string | null;
  gameCount: number;
};

/** 본편에 딸린 DLC 한 건. 가격은 본편과 같은 플랫폼 계약(PlatformDto)을 쓴다 */
export type DlcDto = {
  slug: string;
  title: string;
  platforms: PlatformDto[];
  /**
   * 행은 있지만 스토어 링크가 없어 값을 못 보여 주는 기기(2026-09-15 psprices 병합분). 그 기기의 추가 콘텐츠 목록 맨 아래에
   * "가격 확인 전" 으로 세운다 — 무엇이 있는지는 알리되, 확인 못 한 값은 보이지 않는다. 그 기기에 보이는 행이 있으면 넣지 않는다
   */
  uncheckedPlatforms: Platform[];
};

/** 지금 이 플랫폼을 구독으로 즐길 수 있는지 */
/** 구독 포함 배지 1개. 기기는 담지 않는다 — 한 구독이 여러 기기에 걸치고(PS Plus), 화면도 쓰지 않는다 */
export type SubscriptionDto = {
  key: string;
  label: string;
};

/**
 * 사양 한 칸(한 OS, 한 등급). 원문 HTML 은 담지 않는다 — 화면이 쓰지 않고,
 * 게임마다 6KB 씩 캐시에 실려 다닐 이유가 없다(재파싱용이라 DB 에만 있으면 된다).
 */
export type RequirementDto = {
  tier: RequirementTier;
  osText: string | null;
  cpuText: string | null;
  gpuText: string | null;
  directxText: string | null;
  noteText: string | null;
  /** MB. 스토어가 단위를 안 적었으면 null 이다 — 화면은 그 줄을 그리지 않는다 */
  ramMb: number | null;
  vramMb: number | null;
  storageMb: number | null;
  /**
   * 판정이 쓰는 부품 후보의 티어. 값이 여럿인 이유는 "A 또는 B" 라서다 —
   * 하나만 넘으면 충족이므로 실제 요구선은 이 중 가장 낮은 값이다(lib/hardware/verdict).
   * null 은 사전에서 못 찾은 후보다. 화면은 그 사실을 "일부 확인 불가" 로 말한다.
   */
  cpuTiers: Array<number | null>;
  gpuTiers: Array<number | null>;
};

/**
 * 한 OS 의 사양 묶음. 최소와 권장을 나란히 두는 이유: 사용자가 묻는 것은 "돌아가나" 와
 * "쾌적한가" 둘이고, 두 값은 나란히 봐야 뜻이 산다. 권장은 없는 게임이 흔하다(60건 중 11건이 없었다).
 */
export type RequirementGroupDto = {
  osFamily: OsFamily;
  /** 어느 스토어가 알려 준 값인가. 같은 게임의 사양을 스토어마다 다르게 적는 일이 있다 */
  platform: Platform;
  minimum: RequirementDto | null;
  recommended: RequirementDto | null;
};

/** 세대 간 업그레이드 안내 */
export type UpgradeDto = {
  fromPlatform: Platform;
  toPlatform: Platform;
  kind: UpgradeKind;
  price: number | null;
  storeUrl: string | null;
  note: string | null;
};

export type GameDetail = {
  id: string;
  slug: string;
  /**
   * 이 행이 본편인지 DLC, 에디션, 번들, 체험판인지. 화면이 제목 옆에 그대로 적는다 —
   * DLC 도 자기 상세를 갖는데, 종류를 안 적으면 "왜 이 게임은 값이 1,900원이지" 로 읽힌다.
   */
  contentType: ContentType;
  /**
   * 본편. DLC, 에디션에만 있고 본편 자신은 null 이다.
   * 스토어가 부모를 안 알려 준 자식도 많아(부모 없는 DLC 18,642건) null 이 흔하다 — 링크는 있을 때만 건다.
   */
  parent: { slug: string; title: string } | null;
  titleKo: string | null;
  titleEn: string;
  description: string | null;
  coverUrl: string | null;
  /** 세로 아트(600×900). 없는 게임은 null → UI 가 coverUrl(가로 배너)로 폴백 */
  portraitUrl: string | null;
  developer: string | null;
  publisher: string | null;
  localMaxPlayers: number | null;
  onlineMaxPlayers: number | null;
  supportsSolo: boolean;
  supportsCoop: boolean;
  supportsPvp: boolean;
  isRetro: boolean;
  /**
   * 게임이 아는 가장 이른 출시일. 플랫폼 행 전체에서 고른 값이라 어느 탭을 보든 같다.
   *
   * 왜 게임 단위로 한 칸을 더 두나: 출시일은 플랫폼마다 따로 오는데 PlayStation 은 그 값을
   * 아예 주지 않는다(2026-09-16 실측). PS 탭만 열어 본 사람에게는 출시일이 없는 게임이 되는데,
   * 같은 게임의 스팀 행은 날짜를 알고 있다 — 스토어끼리 빈칸을 메우게 한다.
   * 날짜를 아무도 모르면 null 이고, 그때는 화면이 그 줄을 그리지 않는다.
   */
  releaseDate: string | null;
  updatedAt: string;
  /** 장르. 판매 형태(무료 플레이, 앞서 해보기)는 빠져 tags 로 간다(lib/genres 의 GENRE_TAG_NAMES) */
  genres: string[];
  /** 판매 형태 꼬리표 — 장르 칸에 섞여 오지만 장르가 아니다 */
  tags: string[];
  platforms: PlatformDto[];
  playtime: PlaytimeDto | null;
  news: NewsDto[];
  sourceRefs: SourceRefDto[];
  /** 회사 엔티티로 승격된 것만. 매칭 전이면 빈 배열이고 화면은 developer/publisher 문자열로 폴백한다 */
  companies: GameCompanyDto[];
  dlcs: DlcDto[];
  /**
   * 에디션, 기종 변형("PS4 & PS5 버전", "디지털 디럭스 에디션").
   * DLC 와 나눠 두는 이유: 둘 다 본편의 자식이지만 사용자에게는 다른 질문이다 —
   * DLC 는 "더 살 것이 있나", 에디션은 "어느 판을 살까". 한 칸에 섞으면 둘 다 안 읽힌다.
   */
  editions: DlcDto[];
  /** 지금 구독으로 즐길 수 있는 플랫폼들 */
  subscriptions: SubscriptionDto[];
  upgrades: UpgradeDto[];
  /**
   * 구동 사양. PC 스토어(steam)만 주는 값이라 콘솔 전용 게임은 빈 배열이다 —
   * 화면은 그때 사양 칸 자체를 세우지 않는다(설계 §7 "콘솔 전용 게임에는 자리 자체가 없다").
   */
  requirements: RequirementGroupDto[];
};

/** 카드/목록용 요약. `best`는 대표 플랫폼(할인 최대 또는 최저가) */
export type GameSummary = {
  slug: string;
  titleKo: string | null;
  titleEn: string;
  coverUrl: string | null;
  best: {
    platform: Platform;
    listPrice: number | null;
    currentPrice: number | null;
    currency: Currency;
    discountPct: number | null;
    discountEndsAt: string | null;
    discountName: string | null;
    releaseDate: string | null;
    /** 대표 값이 역대 최저가인가. 카드의 배지. 선택인 이유: 캐시에 담긴 옛 요약에는 이 칸이 없다 */
    historicLow?: boolean;
  } | null;
  /**
   * 이 게임이 붙어 있는 플랫폼 전부(나라 구분 없이 기기 단위, PLATFORM_ORDER 순).
   * 카드가 배지로 그대로 펴서 보여 준다 — "외 2개" 는 무엇이 있는지 말해 주지 않아 다시 눌러 봐야 했다.
   */
  platforms: Platform[];
  /**
   * 카드에 띄울 장르(가나다순, CARD_GENRE_MAX 개까지). 목록에서 나오는 두 번째 질문이
   * "무슨 장르냐" 라서 카드를 열지 않고 답이 나야 한다 — 플랫폼 배지와 같은 이유다.
   * 상세의 genres 와 달리 잘린 목록이다. 전부 보려면 상세로 간다.
   * 판매 형태(무료 플레이, 앞서 해보기)는 여기 없다 — tags 로 간다.
   */
  genres: string[];
  /** 판매 형태 꼬리표(lib/genres 의 GENRE_TAG_NAMES). 선택인 이유는 saving 과 같다 — 채우는 건 applyGenres 다 */
  tags?: string[];
  /**
   * 같은 기기에서 스토어만 바꿔 아끼는 값(lib/games/saving). 없으면 null — 카드는 판정 줄을 안 세운다.
   * 선택 속성인 이유: 채우는 건 fillPlatforms 다. 그걸 안 거치는 요약은 판정이 없다
   */
  saving?: StoreSaving | null;
};

export type HomeData = {
  discounts: GameSummary[];
  /**
   * 곧 끝나는 할인. **discounts 와 겹치지 않는다**(2026-09-22, 사용자 지정) —
   * 전에는 화면이 discounts 에서 걸러 만들었고, 그 배열이 12칸뿐이라 두 마디가 같은 게임을 두 번 세웠다.
   */
  endingSoon: GameSummary[];
  recentReleases: GameSummary[];
  latestNews: NewsDto[];
  /** 같은 기기에서 스토어만 바꿔도 더 싼 게임(lib/games/saving). 위 할인 줄과 겹치지 않는다 */
  storeDeals: GameSummary[];
  /** 스토어 순번이 있는 지금 인기 게임 순위. 다른 줄과 겹쳐도 둔다 — 순위는 순서 자체가 정보다 */
  popular: GameSummary[];
  /** 만 원 이하 할인. 위 할인 줄과 겹치지 않는다 */
  budget: GameSummary[];
};

/** 공개 API(/api/v1) 용 DTO — 내부 id 제외 */
export type PublicGameDto = Omit<GameDetail, "id" | "news"> & {
  news: Array<Omit<NewsDto, "id" | "game">>;
};
