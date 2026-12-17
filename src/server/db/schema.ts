// gamearound DB 스키마 — 설계서 §3.2 그대로. 확장1 테이블은 미정의(§3.3 컬럼만 문서화).
import {
  pgTable, uuid, text, integer, numeric, boolean,
  timestamp, date, jsonb, primaryKey, index, uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
// 발견 요약의 형태는 sync/discover 가 정한다. 타입만 가져오므로 런타임 의존은 생기지 않는다 —
// 여기서 모양을 한 번 더 적으면 두 곳이 말없이 어긋난다
import type { DiscoveryLog } from "@/server/sync/discover";
import type { SyncLogItem } from "@/server/sync/touched";
import { auditColumns } from "./audit";
// 열거형은 잎 파일에 있다(schema-enums.ts 머리 주석: 순환 때문에 갈랐다). 여기서 재수출한다.
import {
  companyRoleEnum,
  contentTypeEnum,
  currencyEnum,
  dealStyleEnum,
  deckCompatEnum,
  gameOriginEnum,
  gameVisibilityEnum,
  osFamilyEnum,
  partKindEnum,
  platformEnum,
  alertChannelEnum,
  playTimeStyleEnum,
  regionEnum,
  requirementTierEnum,
  roleEnum,
  sourceEnum,
  syncStatusEnum,
  upgradeKindEnum,
  userScoreKindEnum,
} from "./schema-enums";
export * from "./schema-enums";

// 매장 도메인은 파일을 갈라 둔다(schema-shops.ts). 여기서 재수출하므로 호출부 import 경로는 그대로다 —
// `@/server/db/schema` 하나만 보면 된다.
export * from "./schema-shops";
// 상품, 재고도 같은 이유로 갈라 뒀다(schema-products.ts).
export * from "./schema-products";
// 인디 홍보 글도 사람이 쓰는 세계라 갈라 뒀다(schema-indie.ts). 크롤러가 건드리지 않는다.
export * from "./schema-indie";
// 게시판(게임 게시판, 개발자 라운지)도 사람이 쓰는 세계라 갈라 뒀다(schema-community.ts, 2026-10-26).
export * from "./schema-community";
// 인디 홍보 기본기(클릭, 하루 조회, 인디 댓글, 개발자 소식 받기, 2026-10-27). 인디 글과 게시판 둘 다를 가리켜 둘 뒤에 둔다.
export * from "./schema-indie-promo";
// 유료 노출 자리(2026-10-27). 대상이 인디 글, 게시판 글 두 표에 걸쳐 따로 둔다.
export * from "./schema-promotions";
// 메이커 멤버십(2026-10-27, 월 정기결제). 결제 줄이 가리켜 결제 앞에 둔다.
export * from "./schema-memberships";
// 결제(2026-10-27, 토스페이먼츠). 부스트 줄을 가리켜 유료 노출 뒤에 둔다.
export * from "./schema-payments";
// 알림함(헤더 종 아이콘, 2026-10-26).
export * from "./schema-notifications";
// 예약 특전(schema-preorder.ts). 스토어가 아니라 퍼블리셔 공지에서 뽑은 사실이라 가격 축과 섞지 않는다.
export * from "./schema-preorder";
// 게임 이벤트, 소식 링크(schema-game-events.ts, 2026-11-12). 공유 태그와 원문 링크만 담는다.
export * from "./schema-game-events";
// 가입 동의 기록(schema-consents.ts, 2026-10-26). users 행을 넓히지 않으려고 갈라 뒀다(그 파일 머리 주석).
export * from "./schema-consents";
// 회사 페이지 관리 신청(schema-company-claims.ts, 2026-11-03). 사람이 쓰는 세계라 갈라 뒀다.
export * from "./schema-company-claims";
// 회원의 최근 본 게임(schema-recent-views.ts, 2026-12-17). 게임, 인디 글을 한 줄로 섞는 목록이라 따로 뒀다.
export * from "./schema-recent-views";


/** 화면과 수집의 기준 지역. 이 값이 아닌 행은 "참고 가격" 으로만 보여 준다 */
export const HOME_REGION = "KR" as const;


export type Platform = (typeof platformEnum.enumValues)[number];
export type SourceName = (typeof sourceEnum.enumValues)[number];
export type Role = (typeof roleEnum.enumValues)[number];
export type SyncStatus = (typeof syncStatusEnum.enumValues)[number];
export type UserScoreKind = (typeof userScoreKindEnum.enumValues)[number];
export type DeckCompat = (typeof deckCompatEnum.enumValues)[number];
export type OsFamily = (typeof osFamilyEnum.enumValues)[number];
export type RequirementTier = (typeof requirementTierEnum.enumValues)[number];
export type PartKind = (typeof partKindEnum.enumValues)[number];
export type Currency = (typeof currencyEnum.enumValues)[number];
export type Region = (typeof regionEnum.enumValues)[number];
export type ContentType = (typeof contentTypeEnum.enumValues)[number];
export type GameOrigin = (typeof gameOriginEnum.enumValues)[number];
export type GameVisibility = (typeof gameVisibilityEnum.enumValues)[number];
export type CompanyRole = (typeof companyRoleEnum.enumValues)[number];
export type UpgradeKind = (typeof upgradeKindEnum.enumValues)[number];
export type DealStyle = (typeof dealStyleEnum.enumValues)[number];
export type PlayTimeStyle = (typeof playTimeStyleEnum.enumValues)[number];

export const games = pgTable("games", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  titleKo: text("title_ko"),
  titleEn: text("title_en").notNull(),
  description: text("description"),
  // 가로 배너(460×215, Steam header.jpg) — 카드, 목록용
  coverUrl: text("cover_url"),
  // 세로 아트(600×900, Steam library_capsule) — 상세 헤더의 세로 슬롯용. 없으면 coverUrl 로 폴백
  portraitUrl: text("portrait_url"),
  developer: text("developer"),
  publisher: text("publisher"),
  // 멀티플레이 정보 — 기획서 3-6
  localMaxPlayers: integer("local_max_players"),
  onlineMaxPlayers: integer("online_max_players"),
  supportsSolo: boolean("supports_solo").default(true),
  supportsCoop: boolean("supports_coop").default(false),
  supportsPvp: boolean("supports_pvp").default(false),
  isRetro: boolean("is_retro").default(false),
  /** 본편인지 DLC 인지. 목록, 검색, 홈은 game 만 본다(lib/games-query.ts 한 곳에서 거른다) */
  contentType: contentTypeEnum("content_type").default("game").notNull(),
  /**
   * DLC 가 가리키는 본편. contentType 이 game 이면 null.
   *
   * **cascade 가 아니다.** 부모가 지워지면 자식은 부모를 잃을 뿐 같이 죽지 않는다.
   * 중복 정리로 본편 껍데기를 지울 때 그 밑의 DLC 가 소리 없이 따라 사라지는 일이 실제로 가능했다
   * (2026-09-18 실측: 접을 수 있는 묶음 밑에만 자식 83건, 한 묶음에서만 39건). 부모 없는 DLC 는
   * 목록에 안 뜰 뿐 되살릴 수 있지만, 지워진 행은 되돌릴 데가 없다.
   */
  parentGameId: uuid("parent_game_id").references((): AnyPgColumn => games.id, { onDelete: "set null" }),
  /** 이 행을 누가 만들었나(매장 설계서 §6). 기존 행은 전부 크롤러가 만든 것이라 기본값이 곧 백필이다 */
  origin: gameOriginEnum("origin").default("crawler").notNull(),
  /** 전체 목록, 검색, 홈에 나오나(§7). 거르는 자리는 services/games/filters 의 mainGamesOnly 한 곳뿐이다 */
  visibility: gameVisibilityEnum("visibility").default("public").notNull(),
  /**
   * 수집 대상에서 뺀다(§6). 레트로와 굿즈가 여기 걸린다 — 온라인 스토어에 없는 물건을
   * 크롤러가 매 실행 찾으러 갔다가 빈손으로 돌아오는 것을 막는다.
   * 보는 자리는 sync/store-targets 의 대상 질의 한 곳이다. 흩으면 한 곳이 빠지고 그 경로만 긁으러 간다.
   */
  crawlExcluded: boolean("crawl_excluded").default(false).notNull(),
  /**
   * 검색용 정규화 제목 — 소문자 + 영숫자, 한글, 가나, 한자 외 전부 제거.
   * "엘든 링" / "ELDEN RING:" 처럼 공백, 구두점만 다른 질의를 흡수한다(§4.2 normalizeTitle 의 DB 판).
   * [:alnum:] 은 C.UTF-8 에서 한글, 가나, 한자를 포함하고 공백, ™, : 는 제외한다(2026-09-14 확인).
   * 한/영을 한 컬럼에 합치지 않는 이유: similarity() 가 긴 문자열에서 희석돼 한글 질의가 임계값 아래로 떨어진다.
   * 생성 컬럼이라 크롤러가 따로 갱신하지 않는다 — title_en/title_ko 만 쓰면 자동으로 따라온다.
   */
  /**
   * HLTB 에 이 게임을 기록해 둔 사람 수(응답의 `count_comp`).
   *
   * **스토어가 아니라 게임에 붙는 유일한 인기 신호다.** 순번은 스토어가 주는 값이라
   * steam 과 psstore 에만 있고(lib/games/popularity), Xbox 는 평가 수로 대신한다.
   * 남는 것이 스위치와 Epic 인데, 두 스토어 다 정렬 입구가 없다는 것을 실측했다
   * (각 어댑터의 listPopularPages 주석). 그 게임들이 인기 축에서 자리를 받을 길은
   * 스토어 밖에 있고, HLTB 는 기기를 가리지 않는다.
   *
   * game_platforms 가 아니라 여기 두는 이유는 두 가지다. HLTB 는 게임 단위라 스토어 행에
   * 나눠 담을 근거가 없고, 목록과 홈의 정렬이 games 를 이미 inner join 하고 있어
   * 조인이 늘지 않는다 — 홈의 집계를 한 번 넓혔다가 0.7초에서 3.5초가 된 적이 있다(home.ts 주석).
   *
   * 왜 count_comp 인가: 게임 페이지의 __NEXT_DATA__ 가 주는 값 중 "몇 명이 이 게임을 거쳤나"에
   * 가장 가깝다(2026-09-21 실측, 엘든 링 21,465). 검색 응답에만 있는 profile_popular 는
   * 쓰지 않는다 — 그걸 쓰려면 매칭 때 한 번 더 물어야 하는데, count_comp 는 플레이타임 수집이
   * 이미 받아 오는 같은 페이지에 들어 있어 요청이 늘지 않는다.
   */
  hltbLoggedCount: integer("hltb_logged_count"),
  titleEnNorm: text("title_en_norm").generatedAlwaysAs(
    sql`lower(regexp_replace(title_en, '[^[:alnum:]]+', '', 'g'))`,
  ),
  titleKoNorm: text("title_ko_norm").generatedAlwaysAs(
    sql`lower(regexp_replace(coalesce(title_ko, ''), '[^[:alnum:]]+', '', 'g'))`,
  ),
  ...auditColumns(),
}, (t) => [
  index("games_title_en_idx").on(t.titleEn),
  // 목록 쿼리가 매번 content_type='game' 으로 거르고, 상세는 parent_game_id 로 DLC 를 모은다
  index("games_content_parent_idx").on(t.contentType, t.parentGameId),
  // 매장 발 게임은 카탈로그 7만 행 중 극소수다. 부분 인덱스로 두면 매핑 배치(§5.2)와
  // 역방향 수집(§5.3)이 전체를 훑지 않고 자기 몫만 집는다
  index("games_shop_origin_idx").on(t.origin).where(sql`origin <> 'crawler'`),
]);

/**
 * 검색 별칭 — 제목 어디에도 없는 말로 게임을 찾게 하는 유일한 경로.
 *
 * 왜 필요한가: 검색은 정규화 제목 두 컬럼만 본다. 그래서 "해리포터" 로는 "호그와트 레거시" 가
 * 영원히 안 나온다 — 부분일치도 trigram 도 **같은 글자가 하나도 없으면** 손을 못 쓴다.
 * 시리즈명, 원작명, 약칭, 흔한 오표기는 제목에서 끌어낼 수 있는 값이 아니라 사람이 아는 값이다.
 *
 * 크롤러는 이 테이블을 쓰지 않는다. 그래서 data_corrections 잠금도 걸지 않는다 —
 * 덮어쓸 상대가 없다. 나중에 자동 출처(위키데이터 P179 시리즈 등)를 붙이면
 * 그때 출처 컬럼을 더하고 수동 행을 지키는 규칙을 같이 만든다.
 */
export const gameAliases = pgTable("game_aliases", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  alias: text("alias").notNull(),
  /**
   * 이 별칭을 누가 넣었나. 자동 수집이 자기가 넣은 것만 지우고 다시 쓰기 위해 필요하다 —
   * 사람이 넣은 별칭("manual")은 어떤 수집도 건드리지 않는다.
   */
  source: sourceEnum("source").default("manual").notNull(),
  /** games.title_en_norm 과 **같은 식**이어야 한다 — 질의는 한쪽만 정규화해 두 컬럼에 함께 던진다 */
  aliasNorm: text("alias_norm").generatedAlwaysAs(
    sql`lower(regexp_replace(alias, '[^[:alnum:]]+', '', 'g'))`,
  ),
  ...auditColumns(),
}, (t) => [
  // 같은 게임에 같은 별칭을 두 번 넣지 못하게 — 원문이 아니라 정규화본으로 막는다
  // ("해리 포터" 와 "해리포터" 는 질의에서 어차피 같은 값이 된다).
  // game_id 로 시작하므로 "이 게임의 별칭들" 조회도 이 인덱스가 받는다 — 인덱스를 따로 두지 않는다
  uniqueIndex("game_aliases_game_norm_uq").on(t.gameId, t.aliasNorm),
]);

export const genres = pgTable("genres", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  ...auditColumns(),
});

export const gameGenres = pgTable("game_genres", {
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  genreId: integer("genre_id").references(() => genres.id).notNull(),
  ...auditColumns(),
}, (t) => [primaryKey({ columns: [t.gameId, t.genreId] })]);

export const gamePlatforms = pgTable("game_platforms", {
  id: uuid("id").primaryKey().defaultRandom(),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  platform: platformEnum("platform").notNull(),
  storeExternalId: text("store_external_id"),
  storeUrl: text("store_url"),
  releaseDate: date("release_date"),
  /**
   * 스토어가 "아직 안 나왔고 날짜는 미정" 이라고 말한 행(기획서 v2.0 4.4 "출시 예정(미정)", 2026-10-26).
   * release_date 가 빈 것만으로는 미정을 알 수 없다 — PlayStation 은 이미 나온 게임에도 날짜를 안 준다(2026-10-26 실측:
   * 날짜가 전부 빈 게임 141개 대부분이 출시작). null 은 "그 스토어가 말하지 않음" 이다
   */
  releaseTba: boolean("release_tba"),
  currentVersion: text("current_version"),
  /**
   * 가격은 통화의 최소 단위 정수다 — KRW 는 원(소수 없음), USD 는 센트(6.99달러 = 699).
   * 소수를 쓰지 않는 이유: 부동소수 반올림이 알림 임계값 비교에 섞이면 안 된다.
   */
  listPrice: integer("list_price"),
  currentPrice: integer("current_price"),
  discountPct: integer("discount_pct"),
  // 할인 기간, 행사명 (기획서 3-2 "할인 가격 그래프", dekudeals 참고). 소스가 주는 만큼만 채운다:
  // steam=IStoreBrowseService active_discounts(종료시각+행사 토큰), xbox=Availability.Conditions(시작, 종료), 그 외 null
  discountStartsAt: timestamp("discount_starts_at", { withTimezone: true }),
  discountEndsAt: timestamp("discount_ends_at", { withTimezone: true }),
  discountName: text("discount_name"),
  /**
   * 지금 값이 역대 최저가인가(2026-11-11, lib/games/historic-low 의 규칙). 값이 바뀐 회차에 그 행만 다시 판정해 둔다(sync/historic-low) —
   * 카드, 목록이 가격 기록을 행마다 다시 뒤지면 화면 질의가 기록 표 크기만큼 무거워진다.
   * 할인이 끝나 정가로 돌아간 행은 이 값이 남아 있을 수 있어 화면은 할인 중일 때만 믿는다(services 의 mappers)
   */
  historicLow: boolean("historic_low"),
  /**
   * 성능 표지(2026-11-16 사용자 "성능 데이터 되는 대로 다"). lib/games/perf 의 PERF_FEATURES 열쇠 목록이다("4k", "60fps", "120fps", "hdr", "raytracing" 등).
   * 출처: Xbox 는 카탈로그 속성(Capability4k, 60fps ...), Steam 은 PCGamingWiki 의 Video 표. PlayStation, 닌텐도는 스토어가 주지 않아 비어 있다.
   * null 은 아직 안 물어봄, 빈 배열은 물어봤는데 표지 없음이다
   */
  perfFeatures: text("perf_features").array(),
  /** PCGamingWiki 를 마지막으로 물어본 시각 — 다시 묻는 주기를 정한다(sync/perf-pcgw) */
  perfCheckedAt: timestamp("perf_checked_at", { withTimezone: true }),
  /** 위 가격 두 개의 통화. 비교, 집계는 같은 통화끼리만 한다(services 의 DISPLAY_CURRENCY) */
  currency: currencyEnum("currency").default("KRW").notNull(),
  metacriticScore: integer("metacritic_score"),
  opencriticScore: integer("opencritic_score"),
  /**
   * IGN 평론 점수(2026-10-27, 사용자: "IGN 점수 긁어와 줘"). IGN 은 공개 API 가 없어 오픈크리틱의 리뷰 목록에서 IGN(매체 id 56)의 것을 뽑는다
   * (adapters/opencritic 의 parseOpenCriticIgn). 오픈크리틱이 0~100 으로 맞춘 값(npScore)을 그대로 넣는다 — IGN 의 9.5/10 은 95.
   * 화면은 10 으로 나눠 IGN 척도(소수 한 자리)로 되돌린다
   */
  ignScore: integer("ign_score"),
  /**
   * 메타크리틱 유저 점수(2026-11-10, 사용자: 평점이 메타크리틱 평론가 하나뿐이다). 평론가 점수를 받는 같은 응답의
   * user-score-summary 에 있어 추가 요청이 없다(adapters/metacritic). 10점 척도에 소수 한 자리라 10을 곱해 0~100 정수로 넣는다(8.4 -> 84).
   * 스토어 유저 점수(아래 user_score)가 없는 닌텐도, PS 게임에도 유저 점수가 생긴다. 화면은 표본이 큰 쪽 하나를 고른다(services 의 scoreLines)
   */
  metacriticUserScore: integer("metacritic_user_score"),
  /** 그 점수를 매긴 사람 수 */
  metacriticUserCount: integer("metacritic_user_count"),
  /**
   * 그 스토어에서 실제로 산 사람들이 매긴 점수 — 평론가 점수(위 둘)와 다른 축이다.
   *
   * 0~100 정수 하나로 저장하고 뜻은 user_score_kind 가 말한다. 별점은 20을 곱해 넣는다
   * (3.9 -> 78). 소수 한 자리까지만 오는 값이라 되돌릴 때 손실이 없고, 척도가 다른 스토어끼리도
   * "높은 쪽" 을 고를 수 있다. 화면에 적을 때는 kind 를 보고 원래 말로 되돌린다.
   *
   * 채우는 소스(2026-09-15 실측): steam = GetItems 의 reviews.summary_filtered(가격 배치에 얹혀 추가 요청 0),
   * xbox = displaycatalog 의 MarketProperties[].UsageData 중 AllTime(역시 추가 요청 0).
   * PlayStation 도 값은 있으나(콘셉트 페이지 HTML 의 averageRating) 응답이 건당 1MB 라 가격 경로에 얹지 않는다.
   * 닌텐도와 Epic 은 공개된 유저 점수가 없다.
   */
  userScore: integer("user_score"),
  userScoreKind: userScoreKindEnum("user_score_kind"),
  /** 그 점수를 만든 사람 수. 100명의 90점과 5만명의 90점은 다른 값이라 함께 적는다 */
  userScoreCount: integer("user_score_count"),
  /**
   * 스토어 인기순위에서 이 상품이 몇 번째였나(1 = 1위). 지금은 steam 만 채운다 —
   * 발견이 매 실행 전체 인기순위를 1위부터 걸어 내려가는데(adapters/steam 의 DISCOVERY_PASSES
   * 첫 topsellers 패스, tags=null) 그 순번을 여태 버리고 있었다. 장르 슬라이스는 담지 않는다:
   * 그건 장르 안 순위라 전체 순위와 같은 칸에 섞이면 "액션 3위" 가 "전체 3위" 로 읽힌다.
   *
   * 판매량이 아니라 판매량의 대리지표다. 어느 스토어도 판매량을 공개하지 않으므로
   * 이것과 user_score_count 가 우리가 가진 인기 근거의 전부다.
   */
  popularityRank: integer("popularity_rank"),
  /**
   * 그 순번을 본 시각. 순번만으로는 못 쓴다 — 지난달 50위였다가 목록에서 빠진 게임은
   * 갱신할 기회가 없어 50위로 굳고, 오늘 200위인 게임을 영원히 앞선다.
   * 읽는 쪽이 이 시각으로 신선도를 재고 낡은 값을 버린다(POPULARITY_RANK_MAX_AGE_DAYS).
   */
  popularityRankAt: timestamp("popularity_rank_at", { withTimezone: true }),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),  // UI "갱신 시각" 표시 원천
  syncStatus: syncStatusEnum("sync_status").default("ok"),
  /**
   * 이 스토어가 "추가 콘텐츠 있음"이라고 알려준 값(xbox Properties.HasAddOns).
   * DLC 목록을 못 가져오는 플랫폼에서도 유무 배지는 띄우기 위한 것 — 목록과 별개의 신호다.
   */
  hasAddOns: boolean("has_add_ons"),
  /**
   * 이 본편의 DLC 목록을 스토어에 마지막으로 물어본 시각.
   * 배치 조회(steam GetItems)는 자식이 부모를 가리키는 방향만 주고 본편이 가진 DLC 목록은 주지 않아,
   * 목록은 단건 요청(appdetails)을 한 번 더 보내야 얻는다. 요청이 비싸므로 언제 물어봤는지를 남겨
   * 같은 본편을 매 실행 다시 묻지 않는다(sync/dlc-list 의 DLC_LIST_REFRESH_DAYS).
   */
  dlcListedAt: timestamp("dlc_listed_at", { withTimezone: true }),
  /**
   * 이 가격을 파는 스토어의 나라. 한 게임, 한 기기라도 나라 수만큼 행이 생긴다
   * (닌텐도 스위치 = 한국 eShop 행 + 일본 eShop 행). 통화도 그 나라의 것이다.
   */
  region: regionEnum("region").default("KR").notNull(),
  /**
   * 스토어가 쓰는 "작품" 코드. nsuid 같은 판매 단위 ID 와 다르다 — 그쪽은 나라마다 다른 값이지만
   * 이 코드는 같은 작품이면 나라가 달라도 같다(2026-09-14 실측: 한국 SKU HACPA5WZA 와
   * 일본 icode A5WZA 가 같은 No Man's Sky).
   *
   * 쓰는 곳: 일본 eShop 에서 발견한 상품이 우리가 이미 아는 게임인지 판정한다. 제목으로는 못 한다 —
   * 일본 제목이 가타카나면("ア フォルド エーパート") 영문 카탈로그와 유사도가 0 이다.
   * 지금은 닌텐도만 채운다. 다른 스토어가 같은 성격의 코드를 주면 그때 같이 쓴다.
   */
  titleCode: text("title_code"),
  /**
   * 이 행의 패치 기록을 스토어에 마지막으로 물어본 시각.
   * dlc_listed_at 과 같은 성격이다 — 패치 목록도 게임 1개가 요청 1회라(steam ISteamNews)
   * 매 실행 전부 다시 묻지 않도록 언제 물어봤는지를 남긴다(sync/patch-list 의 PATCH_LIST_REFRESH_DAYS).
   */
  patchListedAt: timestamp("patch_listed_at", { withTimezone: true }),
  /**
   * 이 행의 사양을 스토어에 마지막으로 물어본 시각. dlc_listed_at, patch_listed_at 과 같은 성격이다 —
   * 사양은 배치로 못 받아 게임 1개가 요청 1회다(GetItems 에는 requirement 계열 키가 없다, 2026-09-18 실측).
   *
   * 다른 둘보다 이 값이 더 중요하다: 사양은 **거의 안 변한다**. 재발매나 대규모 패치 때만 바뀌므로
   * 한 바퀴 돌고 나면 다시 물을 일이 거의 없다(REQUIREMENTS_REFRESH_DAYS).
   */
  requirementsListedAt: timestamp("requirements_listed_at", { withTimezone: true }),
  /**
   * 스팀덱 구동 등급(밸브 판정). 값의 뜻은 deckCompatEnum 주석에 있다.
   *
   * 여기(game_platforms)에 두는 이유: 같은 게임이라도 이 사실은 스팀 스토어의 성질이다.
   * 게임 위에 올리면 PS 탭을 보는 사람에게도 덱 배지가 뜬다 — 구독 배지를 플랫폼 행에 매단 것과 같은 이유다.
   *
   * 수집 원가 0(2026-09-18 실측): GetItems 의 platforms 안에 이미 실려 온다. 요청도 파라미터도 늘지 않고
   * 파서가 버리던 값을 주울 뿐이다. 응답은 SteamOS, 스팀 머신 등급도 같이 주지만 담지 않는다 —
   * 지금 화면이 답하는 질문은 "내 덱에서 돌아가나" 하나뿐이고, 안 쓰는 열은 소급 백필 대상만 늘린다.
   */
  deckCompat: deckCompatEnum("steam_deck_compat"),
  /**
   * 그 OS 에서 **네이티브로** 돌아가는가(스토어가 말한 값 그대로).
   *
   * 사양보다 이 값이 먼저다(설계 §5): 맥 빌드가 없으면 맥 사양을 견줄 이유가 자체가 없다.
   * Proton, 게임 포팅 툴킷 같은 우회 실행은 여기 담지 않는다 — 우리가 보증할 수 있는 사실이 아니다.
   * 모르는 스토어는 NULL 로 남는다(콘솔은 이 축이 아예 없다).
   */
  nativeWindows: boolean("native_windows"),
  nativeMac: boolean("native_mac"),
  nativeLinux: boolean("native_linux"),
  /**
   * 그 스토어 판이 한국어 글자(화면, 자막)를 지원하는가 / 한국어 음성(더빙)을 지원하는가.
   *
   * 게임이 아니라 여기(game_platforms)에 두는 이유: 같은 게임이라도 판마다 다르다.
   * PC 판은 한국어인데 스위치 판은 영어, 일본어뿐인 게임이 흔하다(2026-10-06 실측, 닌텐도 70010000015567).
   * 게임 위에 하나로 올리면 "한국어 지원" 을 믿고 스위치 판을 산 사람이 속는다.
   *
   * 수집 원가 0: 이미 받는 응답에서 줍는다(Xbox SupportedLanguages, 닌텐도 대응언어, 스팀과 에픽은 사양 응답).
   * 음성을 구분해 주지 않는 스토어(Xbox 카탈로그, 닌텐도)는 ko_voice 가 NULL 로 남는다 — 모르는 것이지 없는 게 아니다.
   */
  koText: boolean("ko_text"),
  koVoice: boolean("ko_voice"),
  ...auditColumns(),
}, (t) => [
  uniqueIndex("gp_game_platform_region_uq").on(t.gameId, t.platform, t.region),
  index("gp_title_code_idx").on(t.titleCode),
  // 인기순 정렬용. 부분 인덱스로 두는 이유: 순번이 있는 행은 카탈로그의 한 줌이다
  // (steam 전체 인기순위 상한이 6,500위인데 game_platforms 는 십만 행대다).
  // 전체를 담으면 인덱스의 대부분이 NULL 이고, 정렬 질의는 그 NULL 을 한 번도 읽지 않는다.
  index("gp_popularity_rank_idx").on(t.popularityRank).where(sql`${t.popularityRank} is not null`),
]);

/**
 * 게임 사양 — 스토어가 적어 둔 최소, 권장 사양. 설계 문서 §2.
 *
 * 한 게임에 행이 최대 6개다(OS 3 × 등급 2). game_platforms 가 아니라 game 에 매다는 이유:
 * 사양은 그 스토어에서 파는 조건이 아니라 **그 게임이 도는 조건**이다. 같은 게임을 스팀에서 사든
 * 에픽에서 사든 요구 사양은 같다. 대신 어느 스토어가 알려 준 값인지는 platform 으로 남긴다 —
 * 스토어마다 적어 둔 값이 조금씩 다르고, 나중에 어느 쪽을 믿을지 고를 때 필요하다.
 *
 * **rawHtml 을 버리지 않는다.** 파서는 반드시 고치게 된다(라벨이 개발사 손글씨다). 원문이 있으면
 * 스팀에 수만 번 다시 묻는 대신 DB 를 한 번 훑어 다시 돌린다 — 그 차이가 이 컬럼의 값어치다.
 *
 * "A 또는 B" 를 담는 자리(game_requirement_parts)는 아직 만들지 않았다. 판정(2단계)에 가서야
 * 필요하고, 그때까지 이 표의 *_text 는 사람이 읽을 문구로 화면에 그대로 선다.
 */
export const gameRequirements = pgTable("game_requirements", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  /** 이 사양을 알려 준 스토어. 값이 다를 때 출처를 되짚을 유일한 단서다 */
  platform: platformEnum("platform").notNull(),
  osFamily: osFamilyEnum("os_family").notNull(),
  tier: requirementTierEnum("tier").notNull(),
  /** 스토어가 준 원문 HTML. 재파싱의 근거라 절대 비우지 않는다(위 주석) */
  rawHtml: text("raw_html").notNull(),
  osText: text("os_text"),
  cpuText: text("cpu_text"),
  gpuText: text("gpu_text"),
  directxText: text("directx_text"),
  /** 라벨을 모르는 줄(Sound Card, Network)과 라벨 없는 줄("64-bit 필요")이 모인다 */
  noteText: text("note_text"),
  /**
   * 숫자로 뽑힌 값. **단위가 없으면 null 이다** — 실측 표본의 "256 RAM" 처럼 단위를 안 적은 사양이 있고,
   * 짐작해서 채우면 판정이 조용히 틀린 답을 낸다.
   */
  ramMb: integer("ram_mb"),
  vramMb: integer("vram_mb"),
  storageMb: integer("storage_mb"),
  /** 어느 파서 판이 뽑았나. 파서를 고친 뒤 재파싱 대상을 이 값으로 고른다 */
  parseVersion: integer("parse_version").notNull(),
  /** 판정에 쓰는 네 칸(OS, CPU, GPU, RAM) 중 몇 할을 건졌나. 0.00~1.00 */
  parseConfidence: numeric("parse_confidence", { precision: 3, scale: 2 }),
  ...auditColumns(),
}, (t) => [
  // 같은 게임, 같은 스토어, 같은 OS, 같은 등급은 한 행이다 — 다시 물어보면 덮어쓴다
  uniqueIndex("gr_game_platform_os_tier_uq").on(t.gameId, t.platform, t.osFamily, t.tier),
]);

/**
 * 내 기기 — 설계 문서 §4. "이 게임이 내 PC 에서 도나" 의 한쪽 항이다.
 *
 * **여러 대를 등록한다.** 데스크탑과 노트북의 답이 다르고, 사용자가 묻는 게임도 그때그때 다르다.
 *
 * 부품을 티어가 아니라 **사전 열쇠**로 저장하는 이유: 티어표는 앞으로 계속 손본다.
 * 티어를 박아 두면 표를 고칠 때 등록된 기기를 전부 다시 계산해야 하는데, 열쇠로 두면
 * 판정할 때 그때의 표를 본다 — 사전이 좋아지면 이미 등록된 기기의 판정도 같이 좋아진다.
 * (사양 쪽 후보 행에는 반대로 티어를 박는다. 거기는 SQL 이 걸러야 해서다 — 두 선택의 이유가 다르다.)
 *
 * 비회원은 이 표에 행이 없다. 브라우저에 기기 하나를 두고 판정도 브라우저에서 한다(lib/hardware/verdict).
 * 로그인을 요구하면 이 기능을 아무도 안 쓴다는 것이 설계의 전제다.
 */
export const userDevices = pgTable("user_devices", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  /** "집 데스크탑", "회사 노트북". 기기가 여럿일 때 사람이 고를 수 있는 유일한 단서다 */
  label: text("label").notNull(),
  osFamily: osFamilyEnum("os_family").notNull(),
  /** 사전 열쇠(lib/hardware 의 normalizeModelKey). 못 고른 부품은 null 이고 그 부위는 판정에서 빠진다 */
  cpuModelKey: text("cpu_model_key"),
  gpuModelKey: text("gpu_model_key"),
  ramMb: integer("ram_mb"),
  storageFreeMb: integer("storage_free_mb"),
  /**
   * 값을 누가 넣었나 — "manual"(사람이 고름) 또는 "detected"(브라우저가 추측).
   * 가르는 이유는 설계 §4 에 있다: 자동 감지는 틀린다(사파리는 GPU 를 "Apple GPU" 로 뭉개고,
   * deviceMemory 는 8GB 에서 막힌다). 틀린 판정이 나왔을 때 원인을 여기서 찾는다.
   */
  source: text("source").default("manual").notNull(),
  /** 기본 기기. 상세 화면이 아무것도 안 골랐을 때 이 기기로 답한다 */
  isPrimary: boolean("is_primary").default(false).notNull(),
  ...auditColumns(),
}, (t) => [index("ud_user_idx").on(t.userId)]);

/**
 * 사양 한 칸이 말하는 부품 후보들 — 설계 문서 §2 의 "A 또는 B 를 담는 자리".
 *
 * 왜 컬럼 하나로 안 되나: 실제 문구가 이렇게 온다.
 *   Graphics: NVIDIA GEFORCE GTX 1060 3 GB or AMD RADEON RX 580 4 GB
 * 한 칸에 후보가 둘이고, 판정은 **후보 중 하나만 넘으면 충족**이다.
 * 한 문자열로 두면 인텔 쓰는 사람에게 라이젠 기준을 들이대게 된다.
 *
 * `tier` 를 여기 박아 두는 이유: 사전을 코드에 두었기 때문이다(lib/hardware 머리 주석).
 * SQL 이 사전을 못 보므로 매칭 시점의 티어를 행에 적어 둬야 3단계의 "내 기기로 돌아가는 게임만"
 * 필터가 질의로 선다. 사전이 바뀌면 재매칭이 이 값을 갈아 준다 — 그래서 match_version 이 있다.
 */
export const gameRequirementParts = pgTable("game_requirement_parts", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  requirementId: integer("requirement_id").references(() => gameRequirements.id, { onDelete: "cascade" }).notNull(),
  kind: partKindEnum("kind").notNull(),
  /** 스토어 문구에서 이 후보에 해당하는 조각. 화면은 이것을 보여 준다 */
  rawText: text("raw_text").notNull(),
  /** 사전에서 찾은 모델의 열쇠. 못 찾으면 null 이고 그 후보는 판정에서 빠진다 */
  modelKey: text("model_key"),
  tier: integer("tier"),
  /** 이 후보 카드에 딸려 온 비디오 메모리. 게임이 요구하는 VRAM 이 아니라 그 카드의 사양이다 */
  vramMb: integer("vram_mb"),
  /** 첫 후보가 아니면 참. "A 또는 B" 의 B 쪽이다 */
  isAlternative: boolean("is_alternative").default(false).notNull(),
  matchVersion: integer("match_version").notNull(),
  ...auditColumns(),
}, (t) => [
  index("grp_requirement_idx").on(t.requirementId),
  // 3단계 목록 필터가 "이 티어 이하를 요구하는 게임" 을 고른다
  index("grp_kind_tier_idx").on(t.kind, t.tier),
]);

/**
 * 게임 하나가 요구하는 **문턱** — 설계 문서 §6 의 판정 캐시 자리다.
 *
 * 설계는 `(기기, 게임)` 판정을 캐시하라고 적었지만 그렇게 만들지 않았다. 그 표는 사용자 수만큼
 * 커지는데(기기 10대 × 본편 14,715), 정작 목록 필터에 필요한 것은 기기마다 다른 답이 아니라
 * **게임마다 하나뿐인 요구선**이다. 기기 쪽 값(티어 셋)은 질의 시점에 사전에서 뽑으면 되고,
 * 그러면 캐시 무효화도 사용자와 무관해진다 — 사양이나 사전이 바뀐 게임만 다시 접으면 된다.
 *
 * 왜 질의에서 매번 접지 않나: 접으려면 game_requirement_parts(17,111행)를 게임별로 묶어야 하는데
 * 목록은 페이지마다 전체 집계를 한 번 더 돈다(services/games/list). 접어 둔 값이면 인덱스 한 번이다.
 *
 * **판정 규칙 자체는 여기 없다.** 여기 적히는 것은 lib/hardware/verdict 의 `requiredTier` 가
 * 후보들에서 고른 값 그대로다 — 규칙이 두 벌이 되면 목록과 상세가 다른 답을 한다.
 */
export const gameRequirementFloors = pgTable("game_requirement_floors", {
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  osFamily: osFamilyEnum("os_family").notNull(),
  /**
   * 최소 사양이 요구하는 티어. **후보 중 가장 낮은 것**이고(verdict.requiredTier),
   * 스토어가 둘 이상이면 그중에서도 낮은 쪽이다 — 같은 게임을 두 스토어가 다르게 적었을 때
   * 더 높은 쪽을 적으면 한 스토어에서는 실제로 도는 게임이 목록에서 사라진다.
   * null 은 "판정에 쓸 수 있는 값이 없다" 는 뜻이다(사전에 없는 부품, 또는 스토어가 안 적음).
   */
  minCpuTier: integer("min_cpu_tier"),
  minGpuTier: integer("min_gpu_tier"),
  minRamMb: integer("min_ram_mb"),
  minStorageMb: integer("min_storage_mb"),
  recCpuTier: integer("rec_cpu_tier"),
  recGpuTier: integer("rec_gpu_tier"),
  recRamMb: integer("rec_ram_mb"),
  recStorageMb: integer("rec_storage_mb"),
  /** 접을 때의 사전 판. 사전을 고치고 재매칭하면 이 값으로 낡은 행을 찾는다 */
  matchVersion: integer("match_version").notNull(),
  ...auditColumns(),
}, (t) => [
  primaryKey({ columns: [t.gameId, t.osFamily] }),
  // 목록 필터의 조건 순서와 같다 — OS 로 먼저 좁히고 티어 둘을 견준다
  index("grf_os_tiers_idx").on(t.osFamily, t.minGpuTier, t.minCpuTier),
]);

/**
 * 가격 이력. 통화 컬럼을 따로 두지 않는다 — 스냅샷은 언제나 game_platforms 한 행에 매달려 있고,
 * 한 스토어가 파는 통화는 바뀌지 않는다. 통화는 그 행에서 읽는다.
 */
export const priceSnapshots = pgTable("price_snapshots", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  gamePlatformId: uuid("game_platform_id").references(() => gamePlatforms.id, { onDelete: "cascade" }).notNull(),
  price: integer("price").notNull(),
  discountPct: integer("discount_pct").default(0),
  // 그래프에서 할인 구간을 그리기 위해 스냅샷에도 남긴다(당시 행사 종료 예정 시각, 행사명)
  discountEndsAt: timestamp("discount_ends_at", { withTimezone: true }),
  discountName: text("discount_name"),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  ...auditColumns(),
}, (t) => [index("ps_gp_captured_idx").on(t.gamePlatformId, t.capturedAt)]);

export const gameSourceRefs = pgTable("game_source_refs", {
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  source: sourceEnum("source").notNull(),
  externalId: text("external_id").notNull(),
  url: text("url"),
  /**
   * 매칭한 순간 그 스토어가 부르던 제목. 검수 큐에서 우리 제목과 나란히 보여 준다 —
   * 이게 없으면 검수자가 "이 후보가 같은 게임인가" 를 링크를 열어 봐야만 알 수 있다.
   * 실제로 Escape from Tarkov 에 닌텐도의 "Escape from Tarkan" 이 붙어 검수 큐에 올라왔다(2026-09-14).
   * 표시용 기록이라 스토어가 제목을 바꿔도 따라가지 않는다 — 그때 무엇을 보고 판단했는지가 남아야 한다.
   */
  matchedTitle: text("matched_title"),
  // "auto" | "manual" | "pending" | "none" — pending = 유사도 0.7~0.9 관리자 검수 큐 (§4.2), none = 미매칭 기록(재검색 방지, 수집 대상 아님)
  matchedBy: text("matched_by").notNull(),
  confidence: numeric("confidence", { precision: 3, scale: 2 }),
  // 마지막 매칭 시도 시각 — matched_by="none" 행의 재검색 주기 판단용(NONE_RETRY_DAYS)
  checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
  /**
   * 스토어가 이 id 를 **연달아 몇 번 안 줬나**(배치 응답에 없음 = 비공개, 미판매, 삭제 추정).
   *
   * 왜 세는가: ref 는 붙었는데 스토어가 영영 안 주는 상품이 있다. 제목 역매칭으로 붙였는데
   * 한국에서 안 팔거나 내려간 경우다(2026-09-21 실측: steam 4, epic 17, nintendo 10, nintendo_jp 23).
   * 그 행들은 game_platforms 행이 아예 없어서 markPlatformFailed 가 고칠 대상조차 없고,
   * 기록이 안 남으니 **매 회차 다시 묻고 다시 실패한다**. 그래서 주 1회 도는 crawl-seed 가
   * 늘 partial 로 끝났다 — 늘 켜져 있는 알람은 진짜 고장을 가린다.
   *
   * 성공하면 0 으로 되돌린다. matched_by="none" + checked_at 이 재검색 주기를 재는 것과 같은 장치다.
   */
  missingStreak: integer("missing_streak").default(0).notNull(),
  /** 마지막으로 "없다" 는 답을 받은 시각. 영구 제외가 아니라 재시도 주기를 재는 데 쓴다 */
  missingAt: timestamp("missing_at", { withTimezone: true }),
  ...auditColumns(),
}, (t) => [
  primaryKey({ columns: [t.gameId, t.source] }),
  index("gsr_source_matched_checked_idx").on(t.source, t.matchedBy, t.checkedAt),
]);

/**
 * 발견했지만 수집하지 않기로 한 외부 SKU.
 *
 * 왜 따로 두나: game_source_refs 는 (game_id, source) 가 PK 라 "이미 아는 게임의 두 번째 SKU"
 * (에디션 판, Windows 판)를 담을 자리가 없다. 그렇다고 그냥 버리면 발견이 매 실행 이 SKU 를
 * 신규로 집어 시드 몫을 먹는다 — 이런 SKU 는 계속 쌓이므로 결국 신규 게임이 다시 0건이 된다.
 */
export const discoveryIgnores = pgTable("discovery_ignores", {
  source: sourceEnum("source").notNull(),
  externalId: text("external_id").notNull(),
  /** 같은 게임이라고 판단한 상대. 판단을 나중에 되짚을 수 있게 남긴다(신규 게임이면 null) */
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  ...auditColumns(),
}, (t) => [primaryKey({ columns: [t.source, t.externalId] })]);

export const playtimes = pgTable("playtimes", {
  gameId: uuid("game_id").primaryKey().references(() => games.id, { onDelete: "cascade" }),
  mainStoryHours: numeric("main_story_hours", { precision: 5, scale: 1 }),
  mainExtraHours: numeric("main_extra_hours", { precision: 5, scale: 1 }),
  completionistHours: numeric("completionist_hours", { precision: 5, scale: 1 }),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  ...auditColumns(),
});

export const news = pgTable("news", {
  id: uuid("id").primaryKey().defaultRandom(),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  /**
   * 제목 기계 번역(2026-11-03, 주간 맞춤 소식). 영문 기사가 묶음에 실릴 때만 번역해 둔다(sync/news-digest) — 피드 전체를 번역하면
   * 무료 한도(adapters/translate)를 며칠 만에 다 쓴다. 한 번 채우면 다시 번역하지 않는다. 한글 제목이거나 아직 안 실린 기사는 null
   */
  titleKo: text("title_ko"),
  url: text("url").notNull().unique(),
  sourceName: text("source_name").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  /**
   * 한 줄 요약(2026-10-26, 기획서 v2.0 S-05 와 목업의 뉴스 줄). 피드가 준 소개글을 잘라 둔 것이고 본문이 아니다(lib/news/summary 주석).
   * 칸이 생기기 전에 모은 뉴스와 소개글을 안 주는 피드는 null 이다
   */
  summary: text("summary"),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
  ...auditColumns(),
}, (t) => [index("news_game_pub_idx").on(t.gameId, t.publishedAt)]);

/**
 * 패치 기록 — 설계서 §3.3 의 patch_notes(확장1).
 *
 * 2026-11-18 사용자 결정으로 본문을 담는다(body_en, body_ko). 그전 규칙은 "본문은 두지 않는다(§10 저작권),
 * 제목, 링크, 게시 시각까지만" 이었고 한글은 요약(summary_ko)만 뒀다. 이제는 스팀 패치 노트를 **전문 번역해 미리 쌓고**
 * 상세 화면이 한글 전문을 먼저, "원본 보기" 로 영어 원문을, 원문 글 링크를 함께 보인다. 수집 경로(STEAM_NEWS_MAXLENGTH=1)는
 * 그대로다 — 본문은 번역 단계(sync/patch-translate)만 따로 받아 온다. 매 수집이 본문을 끌고 오지 않게 하려는 것이다.
 *
 * games 가 아니라 game_platforms 에 매다는 이유: 같은 게임이라도 스토어마다 패치 시점이 다르다.
 * "플랫폼별 패치 속도 비교"(기획서 v2 2번)는 이 축이 없으면 아예 계산되지 않는다.
 */
export const patchNotes = pgTable("patch_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  gamePlatformId: uuid("game_platform_id").references(() => gamePlatforms.id, { onDelete: "cascade" }).notNull(),
  /** 이 기록을 준 스토어. 한 게임이 두 스토어에 다 있으면 기록도 스토어 수만큼 따로 쌓인다 */
  source: sourceEnum("source").notNull(),
  /**
   * 스토어 안에서 이 패치를 가리키는 값. 재수집할 때 같은 패치를 두 번 넣지 않기 위한 키다.
   * steam = 공지 gid. 글 단위 id 를 주지 않는 소스가 붙으면 게시일(+버전)으로 만든다.
   */
  externalId: text("external_id").notNull(),
  /** 스토어가 말한 버전. 제목에서 읽어낸 값이라 안 적는 게시물에서는 null 이다 */
  version: text("version"),
  title: text("title").notNull(),
  /** 본문이 있는 스토어 페이지. 글 단위 주소를 주지 않는 소스는 null 이고, 화면은 링크 없이 보여 준다 */
  url: text("url"),
  /**
   * 한글 제목과 한글 요약. 스토어가 한국어 패치 노트를 주지 않아서(2026-09-15 실측:
   * Steam 이벤트를 l=koreana 로 불러도 영어가 온다) 우리가 만들어 채운다.
   *
   * 요약(summary_ko)은 2026-11-18 전에 쓴 옛 경로(scripts/patch-ko)의 결과다. 이제는 아래 body_ko(전문 번역)가 주인이고,
   * 요약은 번역이 아직 없는 기록에서만 화면이 쓴다. 제목은 번역 단계가 비어 있으면 함께 채운다.
   * 제목을 따로 두는 이유: 목록 한 줄이 "버전, 제목, 종류, 날짜" 라 제목만 한글이어도 화면이 읽힌다.
   *
   * 미생성은 null 이고 화면은 원문으로 폴백한다 — 채우는 일이 밀려도 목록은 그대로 선다.
   */
  titleKo: text("title_ko"),
  summaryKo: text("summary_ko"),
  /** 이 한글을 누가 썼나. 나중에 모델을 바꾸면 어느 판으로 쓴 것인지 되짚을 수 있어야 한다 */
  summaryModel: text("summary_model"),
  summarizedAt: timestamp("summarized_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
  /**
   * 본문 원문(2026-11-18). 스토어의 BBCode, HTML 을 걷어 낸 단순 글(제목 줄 `## `, 목록 줄 `- `, 문단은 빈 줄).
   * 다듬는 규칙은 adapters/steam/clean-patch-body. 그림, 영상 자리는 버린다. 아직 안 받아 온 기록은 null 이다.
   */
  bodyEn: text("body_en"),
  /** 본문 한글 전문(DeepL). 스토어가 처음부터 한국어로 준 공지는 body_en 과 같은 값을 그대로 둔다(body_status = 'source_ko') */
  bodyKo: text("body_ko"),
  /** 번역을 마친 시각. 이번 달, 오늘 쓴 글자 수를 셀 때 이 시각으로 자른다 */
  bodyTranslatedAt: timestamp("body_translated_at", { withTimezone: true }),
  /**
   * 번역 단계의 상태. null = 아직 안 봄(대기). 값의 뜻은 sync/patch-translate 의 PatchBodyStatus 주석.
   * 텍스트로 두는 이유: 화면에 이름표로 나가는 값이 아니라 대기열을 가르는 내부 표시라 enum 마이그레이션을 늘릴 값이 없다
   */
  bodyStatus: text("body_status"),
  /** DeepL 에 실제로 보낸 글자 수. 월 한도(무료 100만 자)를 우리 DB 만으로 셀 수 있게 남긴다 */
  bodyChars: integer("body_chars"),
  /** 실패 횟수. 한도(PATCH_TRANSLATE_FAIL_MAX)에 닿으면 'failed' 로 접어 대기열 머리를 막지 않는다 */
  bodyFailCount: integer("body_fail_count").default(0).notNull(),
  /** 마지막 실패 사유 표본. 관리자가 "왜 안 되나" 를 되짚는 자리다 */
  bodyError: text("body_error"),
  ...auditColumns(),
}, (t) => [
  uniqueIndex("patch_notes_platform_external_uq").on(t.gamePlatformId, t.externalId),
  index("patch_notes_platform_pub_idx").on(t.gamePlatformId, t.publishedAt),
  // 번역 대기열(상태 null) 을 최신순으로 뽑는다. 43k 행 중 대기만 보는 부분 색인이라 작다
  index("patch_notes_body_queue_idx").on(t.publishedAt).where(sql`${t.bodyStatus} is null`),
]);

// 자체 인증(§6 개정 2026-09-11, 외부 인증 SaaS 미사용). email은 소문자 정규화 후 저장(unique).
// passwordHash는 nullable — 확장 지점: SNS/OAuth 계정은 비밀번호 없이 가입 가능. provider 연결은 별도 auth_accounts 테이블로 추가 예정.
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  role: roleEnum("role").default("user").notNull(),
  displayName: text("display_name"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  /** 프로필 사진(2026-10-26, 기획서 v2.0 S-24). Vercel Blob 주소. null 이면 기본 그림(닉네임 첫 글자) */
  avatarUrl: text("avatar_url"),
  /**
   * 찜한 게임 할인 알림을 끈 시각(2026-10-30). null 이면 켜져 있다 — 찜이 곧 "할인하면 알려 줘" 라서 기본이 켜짐이다(sync/dispatch-wish-alerts).
   * 불리언이 아니라 시각인 이유는 userProfiles.personalizationPausedAt 과 같다: 언제 껐는지가 남아야 "왜 안 왔지" 를 되짚는다.
   * user_profiles 에 두지 않는 이유: 그 행은 온보딩이 upsert 해야 생기고, 관리자처럼 온보딩을 안 보는 계정에는 없다
   */
  wishSaleAlertsOffAt: timestamp("wish_sale_alerts_off_at", { withTimezone: true }),
  /**
   * 주간 맞춤 소식(뉴스 묶음)을 켠 시각(2026-11-03, sync/news-digest). null 이면 꺼져 있다 — 찜 할인 알림과 반대로 **기본이 꺼짐**이다.
   * 찜은 "알려 줘" 라는 뜻을 이미 품지만, 뉴스 묶음 메일은 회원이 고른 적 없는 글을 매주 보내는 것이라 본인이 켜야 보낸다.
   * 시각인 이유와 users 에 두는 이유는 위 wishSaleAlertsOffAt 과 같다
   */
  newsDigestOnAt: timestamp("news_digest_on_at", { withTimezone: true }),
  ...auditColumns(),
});

/**
 * 개인화 취향 한 줄 — 온보딩(첫 로그인)이 채우고, 목록/홈/알림 기본값이 읽는다.
 * 설계는 docs/기획_첫로그인_온보딩_개인화_2026-09-22.md.
 *
 * 왜 배열인가(별도 테이블이 아니라): 이 값들은 다른 행과 이어질 엔티티가 아니라 **그 사람의
 * 한 시점 취향**이다. 플랫폼, 장르, 구독을 각각 테이블로 쪼개면 화면 한 번에 조인이 셋 붙는데,
 * 정작 하는 일은 "겹치나"(&&) 한 번뿐이다. 장르는 games 쪽도 텍스트라 같은 연산으로 끝난다.
 *
 * 행을 미리 만들지 않는다 — 첫 진입 때 upsert 한다. 가입 시점에 만들어 두면
 * "동의한 적 없는 빈 동의 행" 이 사용자 수만큼 생기고, 그 행의 생성일이 동의일로 오해된다.
 */
export const userProfiles = pgTable("user_profiles", {
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).primaryKey(),
  /** 주로 쓰는 플랫폼. 빈 배열은 "안 골랐다" 가 아니라 "고르지 않기로 했다" 다(건너뛰면 null) */
  platforms: platformEnum("platforms").array(),
  /**
   * 좋아하는 장르. **이름이 아니라 genres.id** 를 담는다 — 장르는 정규화된 테이블이고
   * 이름은 바뀔 수 있다(lib/genres 가 소스 표기를 우리 어휘로 계속 옮긴다).
   * FK 배열은 Postgres 가 못 걸어 주므로 없는 id 는 읽는 쪽에서 조인으로 자연히 떨어진다.
   */
  favoriteGenreIds: integer("favorite_genre_ids").array(),
  dealStyle: dealStyleEnum("deal_style"),
  playTimeStyle: playTimeStyleEnum("play_time_style"),
  /** subscriptions.key 값. FK 를 안 거는 이유는 key 가 코드 참조용 안정 식별자라서다 —
   *  구독 행이 사라져도 사람이 답한 사실은 남는 편이 낫고, 모르는 키는 화면에서 조용히 버린다 */
  subscriptionKeys: text("subscription_keys").array(),
  /**
   * 개인화 동의 시각. null 이면 **성향 칸을 읽지 않는다**(값이 남아 있어도).
   * 철회는 이 값을 null 로 되돌리면서 위 칸들을 같은 트랜잭션에서 지운다 — 둘이 따로 놀면
   * "껐는데 남아 있다" 가 된다.
   */
  personalizationConsentAt: timestamp("personalization_consent_at", { withTimezone: true }),
  /**
   * 개인화 잠시 끔(2026-10-07, 사용자: "토글로 사이트에 적용할지 말지"). 동의 철회와 다르다 —
   * 철회는 값을 지우고, 이건 값을 그대로 두고 **읽는 쪽만 멈춘다**. 다시 켜면 답한 그대로 돌아온다.
   * 불리언이 아니라 시각인 이유: 언제 껐는지가 남아야 "켜 놨는데 왜 안 나오지" 를 되짚을 수 있다
   */
  personalizationPausedAt: timestamp("personalization_paused_at", { withTimezone: true }),
  /** 재개 지점(lib/onboarding 의 단계 키). 중간에 창을 닫아도 다음 로그인에 여기서 다시 연다 */
  onboardingStep: text("onboarding_step"),
  onboardingDoneAt: timestamp("onboarding_done_at", { withTimezone: true }),
  ...auditColumns(),
}, (t) => [
  // 개인화 목록 질의가 platforms && $1, favorite_genres && $1 로 들어간다 — 겹침 연산은 GIN 이다
  index("user_profiles_platforms_idx").using("gin", t.platforms),
  index("user_profiles_genres_idx").using("gin", t.favoriteGenreIds),
]);

// 서버 세션(쿠키에는 랜덤 토큰, DB에는 sha256 해시만). 만료, 강제 로그아웃은 행 삭제로 처리.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256(token) hex
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
  userAgent: text("user_agent"),
  ip: text("ip"),
  ...auditColumns(),
}, (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)]);

/**
 * 비밀번호 재설정 링크. 세션처럼 메일에는 랜덤 토큰, 여기에는 sha256 해시만 둔다 — 표가 새도 링크를 못 만든다.
 * 쓴 행은 지우지 않고 used_at 을 찍는다: 같은 링크를 두 번 누른 사람에게 "이미 쓴 링크" 라고 답할 근거이자,
 * 누가 언제 재설정했는지의 기록이다. 새로 요청하면 그 사람의 안 쓴 행은 전부 쓴 것으로 닫는다(services/password-reset).
 */
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: text("id").primaryKey(), // sha256(token) hex
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  /** 요청한 쪽. 남의 메일 주소로 누가 요청했는지 볼 때 쓴다 */
  ip: text("ip"),
  ...auditColumns(),
}, (t) => [index("password_reset_tokens_user_idx").on(t.userId)]);

export const wishlists = pgTable("wishlists", {
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  ...auditColumns(),
}, (t) => [primaryKey({ columns: [t.userId, t.gameId] })]);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  ...auditColumns(),
});

export const priceAlerts = pgTable("price_alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  platform: platformEnum("platform"),          // null = 모든 플랫폼
  minDiscountPct: integer("min_discount_pct").default(1), // 1 = 할인 발생 시
  /**
   * 목표가(2026-10-07, 가격 알림 고도화). 원화 최소 단위 정수(lib/currency 규칙). 이 값 이하로 내려가면 알린다.
   * 할인율 조건과 **둘 중 하나**를 쓴다 — 목표가를 고르면 minDiscountPct 를 null 로 둔다(발송 쪽은 둘 중 채워진 것만 본다).
   * 원화가 아닌 행(일본 스위치 등)에는 견주지 않는다 — 환산하지 않는다는 통화 규칙 그대로다
   */
  targetPrice: integer("target_price"),
  /**
   * 받는 방법(2026-10-26, 기획서 v2.0 M-02). 이메일을 골랐는데 메일 수단이 안 켜져 있으면(RESEND 키 없음)
   * 발송 쪽이 웹 알림으로 대신 보낸다 — 고른 방법이 막혀 아무것도 안 오는 것보다 낫다(sync/dispatch-alerts)
   */
  channel: alertChannelEnum("channel").default("web").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ...auditColumns(),
}, (t) => [
  index("pa_game_active_idx").on(t.gameId, t.isActive),
  // 내 알림 목록, 찜 화면의 알림 상태, 게임별 내 알림 찾기가 전부 user_id 로 거른다(2026-10-30 쿼리 점검). 없을 때는 표를 통째로 훑었다
  index("pa_user_game_idx").on(t.userId, t.gameId),
]);

export const alertDeliveries = pgTable("alert_deliveries", {
  alertId: uuid("alert_id").references(() => priceAlerts.id, { onDelete: "cascade" }).notNull(),
  snapshotId: integer("snapshot_id").references(() => priceSnapshots.id).notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).defaultNow().notNull(),
  ...auditColumns(),
}, (t) => [primaryKey({ columns: [t.alertId, t.snapshotId] })]);

export const syncLogs = pgTable("sync_logs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  source: sourceEnum("source").notNull(),
  status: syncStatusEnum("status").notNull(),
  processed: integer("processed").default(0),
  failed: integer("failed").default(0),
  errorSample: text("error_sample"),
  // 카탈로그 발견을 돌린 실행만 채운다(그 외에는 null). 한 컬럼에 묶은 이유:
  // 이 값들은 따로 질의하는 지표가 아니라 "이 실행의 발견이 어디서 멈췄나" 를 함께 읽는 한 덩어리다.
  // 포화 여부는 discovery->>'stoppedBy' = 'budget' 으로 센다.
  discovery: jsonb("discovery").$type<DiscoveryLog>(),
  /**
   * 이 실행이 만진 게임과 바뀐 칸(sync/touched). 수집 현황의 "가져온 게임" 시트가 읽는다.
   * 따로 테이블을 두지 않은 이유: 실행 단위로만 읽고, 게임 쪽에서 거꾸로 찾을 일이 없다.
   */
  items: jsonb("items").$type<SyncLogItem[]>(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  ...auditColumns(),
});

export const dataCorrections = pgTable("data_corrections", {
  id: uuid("id").primaryKey().defaultRandom(),
  // 비어 있으면 기계가 고친 것이다(데이터 점검기 sync/quality, 2026-10-28). 무엇이 고쳤는지는 created_source 에 있다
  adminUserId: uuid("admin_user_id").references(() => users.id),
  table: text("table").notNull(),
  rowId: text("row_id").notNull(),
  field: text("field").notNull(),
  before: jsonb("before"),
  after: jsonb("after"),
  lockField: boolean("lock_field").default(true), // true면 크롤러가 덮어쓰지 않음
  ...auditColumns(),
});

// ---- 회사 (기획서 F1, F2, F4) ----
// games.developer/publisher 자유 텍스트를 지우지 않고 남겨 둔 이유: 회사 매칭에 실패한 표기의 보존처이자
// 백필이 끝나기 전까지의 화면 폴백이다.
export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameKo: text("name_ko"),
  countryCode: text("country_code"),      // ISO 3166-1 alpha-2. 필터 키
  countryNameKo: text("country_name_ko"), // "일본" 등 표시용
  foundedAt: date("founded_at"),
  hqNameKo: text("hq_name_ko"),
  websiteUrl: text("website_url"),
  description: text("description"),
  wikidataId: text("wikidata_id").unique(), // Q번호. 재조회 키
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  // IGDB 회사 번호 — 위키데이터에 없는 회사의 정보를 채운 출처(2026-11-03, sync/company-igdb). 무료 키는 비상업용이라 오픈 전 제휴 확인
  igdbId: integer("igdb_id").unique(),
  /** IGDB 에 물어본 시각. 못 찾았어도 찍는다 — 안 찍으면 같은 이름을 매 회차 다시 묻는다 */
  igdbCheckedAt: timestamp("igdb_checked_at", { withTimezone: true }),
  logoUrl: text("logo_url"),
  ...auditColumns(),
}, (t) => [index("companies_country_idx").on(t.countryCode)]);

/**
 * 스토어마다 같은 회사를 다르게 적는다 — steam "FromSoftware, Inc.", xbox "UBISOFT"(전부 대문자).
 * 정규화한 표기를 여기에 쌓아 두 번째부터는 외부 질의 없이 회사를 찾는다.
 */
export const companyAliases = pgTable("company_aliases", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  companyId: uuid("company_id").references(() => companies.id, { onDelete: "cascade" }).notNull(),
  aliasNorm: text("alias_norm").notNull().unique(), // lib/company-name.ts 의 normalizeCompanyName 결과
  aliasRaw: text("alias_raw").notNull(),
  source: sourceEnum("source").notNull(),
  ...auditColumns(),
});

/**
 * 위키데이터로 못 붙인 회사 이름과, 언제 다시 물어볼지.
 *
 * 왜 필요했나(2026-09-30): 회사 수집은 "회사가 안 붙은 게임" 에서 이름을 모아 묻는데, 못 붙인 이름은
 * 게임이 여전히 안 붙은 채라 다음 회차에 또 뽑혔다. 못 붙이는 이름의 절반은 위키데이터에 아예 없는
 * 작은 회사라, 몫 대부분을 어제 실패한 이름을 다시 묻는 데 썼다. 여기 적힌 이름은 retry_at 까지 건너뛴다.
 *
 * 붙이는 데 성공하면 행을 지운다 — 남겨 두면 관리자 검수 큐에 "못 붙임" 으로 잘못 읽힌다.
 */
export const companyLookupMisses = pgTable("company_lookup_misses", {
  nameNorm: text("name_norm").primaryKey(), // lib/company-name.ts 의 normalizeCompanyName 결과
  nameRaw: text("name_raw").notNull(),
  // not_found = 검색에 이름이 정확히 일치하는 항목이 없다, ambiguous = 있었지만 회사 하나로 못 좁혔다
  outcome: text("outcome").$type<"not_found" | "ambiguous">().notNull(),
  missCount: integer("miss_count").default(1).notNull(),
  retryAt: timestamp("retry_at", { withTimezone: true }).notNull(),
  ...auditColumns(),
});

export const gameCompanies = pgTable("game_companies", {
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  companyId: uuid("company_id").references(() => companies.id, { onDelete: "cascade" }).notNull(),
  role: companyRoleEnum("role").notNull(),
  ...auditColumns(),
}, (t) => [
  primaryKey({ columns: [t.gameId, t.companyId, t.role] }),
  index("gc_company_role_idx").on(t.companyId, t.role),
]);

// ---- 구독 서비스 (기획서 F7 을 Game Pass 전용이 아니라 일반화) ----
export const subscriptions = pgTable("subscriptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  key: text("key").notNull().unique(), // "gamepass_console" 등. 코드가 참조하는 안정적 식별자
  labelKo: text("label_ko").notNull(),
  /**
   * 카탈로그 수집이 "어느 기기의 행과 맞출지" 정할 때만 쓴다(run-subscriptions).
   * 게임 단건이 포함 여부를 알려주는 구독(PS Plus, EA Play)은 기기가 이미 정해진 행에 붙으므로
   * 이 값이 필요 없고, 한 기기로 적을 수도 없다(PS Plus 는 ps4, ps5 양쪽이다) — 그래서 null 을 허용한다.
   */
  platform: platformEnum("platform"),
  catalogId: text("catalog_id"),       // Game Pass 컬렉션 GUID 등 수집 키
  isActive: boolean("is_active").default(true).notNull(),
  ...auditColumns(),
});

/**
 * 포함 여부를 행 삭제가 아니라 removedAt 으로 표시한다.
 * 이탈 자체가 사용자에게 가치 있는 정보이고("곧 빠져요"), 일시적 수집 실패로 행이 사라지는 사고도 막는다.
 */
export const gameSubscriptions = pgTable("game_subscriptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  gamePlatformId: uuid("game_platform_id").references(() => gamePlatforms.id, { onDelete: "cascade" }).notNull(),
  subscriptionId: integer("subscription_id").references(() => subscriptions.id, { onDelete: "cascade" }).notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
  removedAt: timestamp("removed_at", { withTimezone: true }),
  ...auditColumns(),
}, (t) => [
  index("gs_sub_removed_idx").on(t.subscriptionId, t.removedAt),
  index("gs_gp_idx").on(t.gamePlatformId),
]);

// ---- 세대 간 업그레이드 (기획서 F6) ----
export const upgrades = pgTable("upgrades", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  fromPlatform: platformEnum("from_platform").notNull(),
  toPlatform: platformEnum("to_platform").notNull(),
  kind: upgradeKindEnum("kind").notNull(),
  price: integer("price"),               // KRW. kind 가 paid 일 때만 의미가 있다
  storeExternalId: text("store_external_id"),
  storeUrl: text("store_url"),
  note: text("note"),                    // "원본 소유 필요" 같은 조건
  ...auditColumns(),
}, (t) => [uniqueIndex("upgrades_game_from_to_uq").on(t.gameId, t.fromPlatform, t.toPlatform)]);

// ---- relations (drizzle relational query API 용) ----
export const gamesRelations = relations(games, ({ many, one }) => ({
  platforms: many(gamePlatforms),
  sourceRefs: many(gameSourceRefs),
  genres: many(gameGenres),
  news: many(news),
  playtime: one(playtimes, { fields: [games.id], references: [playtimes.gameId] }),
  companies: many(gameCompanies),
  upgrades: many(upgrades),
  requirements: many(gameRequirements),
  parent: one(games, { fields: [games.parentGameId], references: [games.id], relationName: "gameDlc" }),
  dlcs: many(games, { relationName: "gameDlc" }),
}));
export const gamePlatformsRelations = relations(gamePlatforms, ({ one, many }) => ({
  game: one(games, { fields: [gamePlatforms.gameId], references: [games.id] }),
  snapshots: many(priceSnapshots),
  subscriptions: many(gameSubscriptions),
  patchNotes: many(patchNotes),
}));
export const companiesRelations = relations(companies, ({ many }) => ({
  games: many(gameCompanies),
  aliases: many(companyAliases),
}));
export const companyAliasesRelations = relations(companyAliases, ({ one }) => ({
  company: one(companies, { fields: [companyAliases.companyId], references: [companies.id] }),
}));
export const gameCompaniesRelations = relations(gameCompanies, ({ one }) => ({
  game: one(games, { fields: [gameCompanies.gameId], references: [games.id] }),
  company: one(companies, { fields: [gameCompanies.companyId], references: [companies.id] }),
}));
export const subscriptionsRelations = relations(subscriptions, ({ many }) => ({
  games: many(gameSubscriptions),
}));
export const gameSubscriptionsRelations = relations(gameSubscriptions, ({ one }) => ({
  gamePlatform: one(gamePlatforms, { fields: [gameSubscriptions.gamePlatformId], references: [gamePlatforms.id] }),
  subscription: one(subscriptions, { fields: [gameSubscriptions.subscriptionId], references: [subscriptions.id] }),
}));
export const upgradesRelations = relations(upgrades, ({ one }) => ({
  game: one(games, { fields: [upgrades.gameId], references: [games.id] }),
}));
export const gameRequirementsRelations = relations(gameRequirements, ({ one, many }) => ({
  game: one(games, { fields: [gameRequirements.gameId], references: [games.id] }),
  parts: many(gameRequirementParts),
}));

export const gameRequirementPartsRelations = relations(gameRequirementParts, ({ one }) => ({
  requirement: one(gameRequirements, { fields: [gameRequirementParts.requirementId], references: [gameRequirements.id] }),
}));

export const priceSnapshotsRelations = relations(priceSnapshots, ({ one }) => ({
  gamePlatform: one(gamePlatforms, { fields: [priceSnapshots.gamePlatformId], references: [gamePlatforms.id] }),
}));
export const gameSourceRefsRelations = relations(gameSourceRefs, ({ one }) => ({
  game: one(games, { fields: [gameSourceRefs.gameId], references: [games.id] }),
}));
export const gameGenresRelations = relations(gameGenres, ({ one }) => ({
  game: one(games, { fields: [gameGenres.gameId], references: [games.id] }),
  genre: one(genres, { fields: [gameGenres.genreId], references: [genres.id] }),
}));
export const genresRelations = relations(genres, ({ many }) => ({ games: many(gameGenres) }));
export const newsRelations = relations(news, ({ one }) => ({
  game: one(games, { fields: [news.gameId], references: [games.id] }),
}));
export const patchNotesRelations = relations(patchNotes, ({ one }) => ({
  gamePlatform: one(gamePlatforms, { fields: [patchNotes.gamePlatformId], references: [gamePlatforms.id] }),
}));
export const playtimesRelations = relations(playtimes, ({ one }) => ({
  game: one(games, { fields: [playtimes.gameId], references: [games.id] }),
}));
export const usersRelations = relations(users, ({ many, one }) => ({
  profile: one(userProfiles, { fields: [users.id], references: [userProfiles.userId] }),
  wishlists: many(wishlists),
  pushSubscriptions: many(pushSubscriptions),
  priceAlerts: many(priceAlerts),
  sessions: many(sessions),
}));
export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, { fields: [userProfiles.userId], references: [users.id] }),
}));
export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));
export const wishlistsRelations = relations(wishlists, ({ one }) => ({
  user: one(users, { fields: [wishlists.userId], references: [users.id] }),
  game: one(games, { fields: [wishlists.gameId], references: [games.id] }),
}));
export const pushSubscriptionsRelations = relations(pushSubscriptions, ({ one }) => ({
  user: one(users, { fields: [pushSubscriptions.userId], references: [users.id] }),
}));
export const priceAlertsRelations = relations(priceAlerts, ({ one, many }) => ({
  user: one(users, { fields: [priceAlerts.userId], references: [users.id] }),
  game: one(games, { fields: [priceAlerts.gameId], references: [games.id] }),
  deliveries: many(alertDeliveries),
}));
export const alertDeliveriesRelations = relations(alertDeliveries, ({ one }) => ({
  alert: one(priceAlerts, { fields: [alertDeliveries.alertId], references: [priceAlerts.id] }),
  snapshot: one(priceSnapshots, { fields: [alertDeliveries.snapshotId], references: [priceSnapshots.id] }),
}));

// 관리자 할 일 판도 같은 이유로 갈라 뒀다(schema-admin.ts).
// **재수출을 파일 끝에 두는 이유**: 그 파일의 테이블이 여기 sourceEnum 을 곧바로 호출한다(`sourceEnum("source")`).
// 위쪽에서 재수출하면 enum 이 아직 만들어지기 전에 호출돼 drizzle-kit 이 초기화 오류로 죽는다.
// 다른 재수출들이 위에 있어도 괜찮은 건 그쪽은 테이블 참조를 화살표로 미루기 때문이다(`() => games.id`).
export * from "./schema-admin";
// 업무 일정(WBS). 할 일 카드가 이 표를 가리킨다(schema-plan 머리 주석)
export * from "./schema-plan";
// 데이터 점검기 결과(sync/quality). games 를 참조하므로 schema-admin 과 같은 이유로 파일 끝에서 재수출한다
export * from "./schema-quality";
// 사이트 설정(관리자 화면에서 바꾸는 운영 값)
export * from "./schema-settings";
// 0건 검색어(검색 0건 기록, 추가 요청). 파일을 가른 이유는 schema-search 머리 주석에 있다
export * from "./schema-search";
// 시스템관리(공통코드, 알림 템플릿, 발송 이력)
export * from "./schema-system";
// 목록 정렬용 게임별 집계(수집이 끝날 때 다시 쓴다)
export * from "./schema-list-stats";
// 도감(캐릭터 카드 뽑기, 2026-12-11). 회원이 가진 카드, 받은 팩, 별(schema-crew 머리 주석)
export * from "./schema-crew";
// 바깥 가격 기록(IsThereAnyDeal, 2026-12-16). 할인 예측만 읽는다 — 왜 price_snapshots 와 따로인지는 그 파일 머리 주석
export * from "./schema-ext-history";
// 사람이 거절한 (게임, 상품) 짝(2026-12-16). 재검색이 같은 후보를 다시 붙이지 못하게 한다 — 이유는 그 파일 머리 주석
export * from "./schema-match";
