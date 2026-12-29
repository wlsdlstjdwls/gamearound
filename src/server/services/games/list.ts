// /games 목록 — 필터, 정렬, 페이지네이션과 필터 선택지(facets).
import { cache } from "react";
import type { PgSelect } from "drizzle-orm/pg-core";
import { unstable_cache } from "next/cache";
import { and, asc, eq, exists, gt, inArray, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { gameGenres, gameListStats, gamePlatforms, games, genres, HOME_REGION, type Platform } from "@/server/db/schema";
import { visiblePlatformsOnly } from "@/server/db/visibility";
import { listAggQuery } from "@/server/db/list-agg";
import { normalizeForSearch } from "@/lib/slug";
import { isGenreTag } from "@/lib/genres";
import { defaultSortFor, parsePlatformValues, type GamesQuery, parseGenreValues } from "@/lib/games-query";
import { expandPlatformValues } from "@/lib/platform";
import { HLTB_RANK_OFFSET, HLTB_RANK_STEPS, REVIEW_RANK_STEPS } from "@/lib/games/popularity";
import type { GameSummary } from "./dto";
import { fetchCardParts, toSummaries, type GameRow } from "./mappers";
import { allOf, byCompanySlug, hasVisiblePlatform, inAnySubscription, inSteamSale, mainGamesOnly, runsOnRig } from "./filters";
import { runningSaleEndsAt } from "@/lib/sales/detect";
import { parseRig } from "@/lib/hardware/rig";
import { titleMatch, titleMatches } from "./title-search";
import { DTO_CACHE_VERSION, LIST_REVALIDATE_SECONDS } from "@/lib/cache";
import { parsePreferKey, preferKey, preferOrder, type ListPrefer } from "./prefer-order";

/** 기획서 v2.0 4.3: 게임 목록은 24개 단위 쪽 번호. 1, 2, 3, 4열 모두 줄이 꽉 찬다 */
export const GAMES_PAGE_SIZE = 24;

/**
 * 정렬 키, 쿼리스트링 변환은 lib/games-query (순수 유틸)에 있다 — 여기서는 조회만 한다.
 * platform 은 스토어("steam"), 갈래("pc"), 또는 그것들을 쉼표로 이은 여러 값("ps5,switch") 이다.
 * 갈래와 스토어를 한 칸에 두는 이유는 주소가 하나만 남기 때문이다 — 칸을 나누면 서로 어긋난
 * 조합(pc + ps5)이 생기고 같은 화면이 두 주소를 갖는다.
 */
export type GameListFilter = Omit<GamesQuery, "platform"> & {
  platform?: string;
  /** 앞에 세울 취향(./prefer-order). 주소에는 없고 화면이 로그인한 사람의 취향으로 채운다 */
  prefer?: ListPrefer;
};

export type GameListResult = {
  items: GameSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** 필터 UI 가 고를 수 있는 값 — 실제로 게임이 붙어 있는 것만 */
export type GameFacets = {
  platforms: Array<{ platform: Platform; count: number }>;
  genres: Array<{ name: string; count: number }>;
  total: number;
};

/**
 * 게임별 플랫폼 집계 서브쿼리. 식은 db/list-agg 한 곳에 있다.
 *
 * 플랫폼을 고르지 않은 목록은 미리 써 둔 집계(game_list_stats)를 읽는다 — 카탈로그 전체를 요청마다
 * 집계하면 건수, 목록 질의가 각각 0.4~0.8초씩 걸린다(2026-11-02 실측, 근거는 db/schema-list-stats 머리 주석).
 * 플랫폼을 고르면 집계 범위가 달라 미리 써 둘 수 없으니 그 자리에서 센다.
 */
function platformAgg(platforms: Platform[]) {
  if (platforms.length > 0) return listAggQuery(platforms).as("agg");
  const s = gameListStats;
  return getDb()
    .select({
      gameId: s.gameId,
      maxDiscount: sql<number>`${s.maxDiscount}`.as("max_discount"),
      hasBaseCurrency: sql<boolean>`${s.hasBaseCurrency}`.as("has_base_currency"),
      minPrice: sql<number | null>`${s.minPrice}`.as("min_price"),
      maxRelease: sql<string | null>`${s.maxRelease}`.as("max_release"),
      maxReviews: sql<number | null>`${s.maxReviews}`.as("max_reviews"),
      koText: sql<boolean | null>`${s.koText}`.as("ko_text"),
      hasPaidPrice: sql<boolean>`${s.hasPaidPrice}`.as("has_paid_price"),
      minRank: sql<number | null>`${s.minRank}`.as("min_rank"),
      steamSaleEndsAt: sql<string | null>`${s.steamSaleEndsAt}`.as("steam_sale_ends_at"),
    })
    .from(s)
    .as("agg");
}

/**
 * 평가 수를 순번 자리로 바꾸는 SQL 식. 경계는 lib/games/popularity 의 표 하나만 본다 —
 * 숫자를 여기 다시 적으면 두 문장이 갈라져 화면과 테스트가 다른 답을 낸다.
 * 유료 행이 없으면 자리를 주지 않는다(근거는 표 옆 주석에 있다).
 */
function reviewRankExpr(agg: ReturnType<typeof platformAgg>) {
  // 자리와 경계에 ::int 를 붙인다. 안 붙이면 바인딩 파라미터가 text 로 추론돼
  // coalesce(min_rank integer, ...) 가 42804(COALESCE types integer and text cannot be matched)로 깨진다.
  // 빌드도 테스트도 SQL 을 돌리지 않아 이 사고는 배포 뒤에야 드러난다 — 목록 화면이 통째로 500 이 됐다.
  const steps = REVIEW_RANK_STEPS.map(([position, reviews]) => sql`when ${agg.maxReviews} >= ${reviews}::int then ${position}::int`);
  return sql`case when ${agg.hasPaidPrice} then (case ${sql.join(steps, sql` `)} else null::int end) else null::int end`;
}

/**
 * HLTB 기록 인원수를 순번 자리로 바꾸는 SQL 식. 경계는 lib/games/popularity 의 표 하나만 본다.
 *
 * 평가 수 식과 달리 유료 조건이 없다(표 옆 주석의 근거). ::int 를 붙이는 이유는 같다 —
 * 안 붙이면 바인딩이 text 로 추론돼 coalesce 가 42804 로 깨지고 목록이 통째로 500 이 된다.
 */
function hltbRankExpr() {
  const steps = HLTB_RANK_STEPS.map(([position, logged]) => sql`when ${games.hltbLoggedCount} >= ${logged}::int then ${position + HLTB_RANK_OFFSET}::int`);
  return sql`(case ${sql.join(steps, sql` `)} else null::int end)`;
}

async function listGamesRaw(filter: GameListFilter): Promise<GameListResult> {
  const db = getDb();
  const page = Math.max(filter.page ?? 1, 1);
  const sort = filter.sort ?? defaultSortFor(filter);
  const picked = expandPlatformValues(parsePlatformValues(filter.platform));
  const agg = platformAgg(picked);

  // 본편만 — DLC 가 목록에 본편처럼 섞이지 않게 모든 목록 쿼리가 이 조건을 탄다
  const conds = [mainGamesOnly()];
  // 최소 할인율은 "할인 중" 을 포함하는 조건이라 둘이 같이 오면 강한 쪽만 건다
  if (filter.minDiscount) conds.push(sql`${agg.maxDiscount} >= ${filter.minDiscount}`);
  else if (filter.onSale) conds.push(sql`${agg.maxDiscount} > 0`);
  // 세일이 끝났거나 모르는 키면 조건을 안 건다 — 지난 배너의 링크가 빈 목록으로 열리지 않게
  const saleEndsAt = filter.event ? runningSaleEndsAt(filter.event, new Date()) : null;
  // 플랫폼을 고르지 않은 목록은 미리 담아 둔 종료 시각 하나만 견준다(db/list-agg 의 steamSaleEndsAt 주석).
  // 플랫폼을 고르면 집계가 그 기기 행만 봐서 스팀 행이 빠진다 — 그때는 예전처럼 스토어 행을 직접 본다
  if (saleEndsAt) conds.push(picked.length > 0 ? inSteamSale(saleEndsAt) : sql`${agg.steamSaleEndsAt} = ${saleEndsAt.toISOString()}::timestamptz`);
  // 가격 상한은 기준 통화 가격이 있는 게임에만 뜻이 있다 — min_price 가 null 이면 조건이 자동으로 걸러 낸다
  if (filter.maxPrice !== undefined) conds.push(sql`${agg.minPrice} <= ${filter.maxPrice}`);
  if (filter.company) conds.push(byCompanySlug(filter.company));
  if (filter.subscription) conds.push(inAnySubscription());
  // 무료 제외 — 값을 **아는데 0원인** 게임만 뺀다. min_price 가 null 인 게임(아직 값을 못 긁은 스토어)은
  // 남긴다: 모르는 것을 공짜로 단정하면 목록에서 조용히 사라지고, 값이 붙는 날 이유 없이 되돌아온다
  if (filter.hideFree) conds.push(sql`(${agg.minPrice} is null or ${agg.minPrice} > 0)`);
  // 한국어 — 집계가 이미 한국 행, 고른 플랫폼만 모아서 "고른 기기에서 한국어" 가 된다(games-query 의 korean 주석)
  if (filter.korean) conds.push(sql`${agg.koText} is true`);
  // 주소에 실린 기기. 모양이 어긋난 값은 parseRig 가 null 로 돌려줘 필터가 아예 안 걸린다
  const rig = parseRig(filter.rig);
  if (rig) conds.push(runsOnRig(rig));
  // 장르는 여러 개를 받는다 — 고른 것 중 하나라도 붙은 게임(lib/games-query 의 parseGenreValues)
  const genreNames = parseGenreValues(filter.genre);
  if (genreNames.length > 0) {
    conds.push(
      sql`exists (select 1 from ${gameGenres} inner join ${genres} on ${genres.id} = ${gameGenres.genreId}
                  where ${gameGenres.gameId} = ${games.id} and ${inArray(genres.name, genreNames)})`,
    );
  }
  const term = filter.q ? normalizeForSearch(filter.q) : "";
  if (term) {
    conds.push(titleMatches(titleMatch(filter.q!)));
    /**
     * 검색어가 있는 질의만 한국 행이 없는 게임까지 받는다(2026-09-18 실측 477건, 전부 일본 스위치).
     *
     * 왜 검색어가 있을 때만인가: 기본 목록이 답하는 질문은 "무엇을 살 수 있나" 라서 한국에서 못 사는
     * 게임이 끼면 훑는 사람이 매번 걸려 넘어진다. 그런데 **제목을 찍어 물은** 사람은 그 게임 하나를
     * 찾는 중이다 — 검색 화면(/search)은 이미 그 게임을 주는데 그 아래 "전체 목록에서 찾기" 링크만
     * 0건으로 떨어지고 있었다. 같은 제목에 두 화면이 다른 답을 하지 않게 이 자리를 맞춘다.
     *
     * 집계(agg)는 한국 행만 세는 채로 둔다. 카드의 가격, 할인은 지금처럼 한국 값이고,
     * 한국 행이 없는 게임은 그 자리가 빈다(엔화 값은 attachBestPrice 가 대표로 채운다).
     * 가격, 할인 필터는 집계가 null 이라 저절로 걸러 낸다 — 원화 조건에 엔화 게임이 낄 이유가 없다.
     */
    conds.push(hasVisiblePlatform(picked));
  }
  const where = allOf(...conds);

  /**
   * 인기순이 쓰는 "자리"(스토어 순번, 없으면 평가 수, HLTB 기록 인원으로 환산한 자리). 값이 있으면 어디선가 알려진 게임이다.
   * 할인율순이 이것으로 먼저 가르는 이유(2026-11-23 사용자 확정): 할인율만 보면 1,000원대 무명작이 90% 할인으로 맨 위를 차지했고,
   * 그 자리를 성인물(Hentai 제목 등)이 채웠다. 성인물 표시는 아직 수집하지 않아(12월에 붙일 일) 지금은 무명작을 통째로 뒤로 보낸다.
   * 지우지는 않는다 — 알려진 게임 뒤에서 같은 할인율순으로 그대로 이어진다
   */
  const popularitySlot = sql`coalesce(${agg.minRank}, least(${reviewRankExpr(agg)}, ${hltbRankExpr()}))`;
  // nulls last 로 값 없는 게임(가격 미수집, 출시일 미상)이 앞을 차지하지 않게 한다
  const orderBy = {
    discount: [sql`${agg.hasBaseCurrency} desc`, sql`(${popularitySlot} is not null) desc`, sql`${agg.maxDiscount} desc nulls last`, sql`${agg.minPrice} asc nulls last`],
    price: [sql`${agg.minPrice} asc nulls last`, sql`${agg.maxDiscount} desc nulls last`],
    release: [sql`${agg.maxRelease} desc nulls last`],
    title: [asc(sql`coalesce(${games.titleKo}, ${games.titleEn})`)],
    /**
     * 순번이 있는 게임은 한 줌이다(실측 1,687건 대 카탈로그 7만). 나머지는 nulls last 로 뒤에 서는데,
     * 그 뒤가 무순서면 2페이지부터 새로고침마다 순서가 바뀐다 — 그래서 뒷줄에도 기준을 준다.
     * 뒷줄의 기준은 할인율순과 같게 둔다: 순위를 모르는 게임들 사이에서 답할 수 있는 질문이 그것뿐이다.
     */
    popular: [
      // 무료 게임(값을 아는데 0원)은 뒤로 — 무료작이 스토어 인기 순번 앞자리를 차지해 가격 비교 첫 화면이 살 것 없는 목록이 됐다
      // (2026-10-27, 사용자: 무료 포함/제외 토글은 필요 없다). 값을 모르는 게임(null)은 무료로 치지 않는다(hideFree 와 같은 뜻).
      // 가격 필터로 "무료" 를 고르면 모두 0원이라 이 키가 갈라 놓을 것이 없다 — 따로 예외를 둘 까닭이 없다
      sql`(${agg.minPrice} = 0) is true asc`,
      // 순번이 있으면 그것으로, 없으면 환산한 자리로 **같은 축에** 세운다.
      // 이 한 줄이 없으면 순번 없는 게임은 전부 순번 보유 1,877건 뒤에서 시작한다(24칸 기준 78페이지 뒤).
      //
      // 환산이 둘인 이유는 스토어마다 남는 것이 다르기 때문이다. Xbox 는 평가 수를 주고(81%),
      // 스위치와 Epic 은 둘 다 안 줘서 스토어 밖 값(HLTB)이라야 자리를 받는다.
      // least 로 묶는다 — 둘 중 하나만 있으면 그것이, 둘 다 있으면 **앞선 자리**가 답이다
      // (Postgres 의 least 는 null 을 무시한다, 2026-09-21 확인).
      //
      // 자리가 같으면 실제 순번이 이긴다 — 스토어가 센 값이 우리가 환산한 값보다 낫다.
      sql`${popularitySlot} asc nulls last`,
      sql`(${agg.minRank} is not null) desc`,
      sql`${agg.hasBaseCurrency} desc`,
      // 자리를 못 받은 뒷줄의 기준. 기록 인원수를 평가 수보다 앞에 두는 이유는 기기를 안 가려서다 —
      // 평가 수는 Xbox 행이 있는 게임에만 있어 스위치, Epic 끼리는 비교가 안 된다
      sql`${games.hltbLoggedCount} desc nulls last`,
      sql`${agg.maxReviews} desc nulls last`,
      sql`${agg.maxDiscount} desc nulls last`,
      sql`${agg.minPrice} asc nulls last`,
    ],
  }[sort];
  const prefer = preferOrder(filter.prefer);
  if (prefer) orderBy.unshift(prefer);

  // 검색어가 있으면 집계를 left join 으로 붙인다 — inner join 이 한국 행 없는 게임을 통째로 지운다.
  // 플랫폼 필터를 강제하던 힘은 위의 hasVisiblePlatform 이 대신 받는다.
  // 조인 종류가 갈리면 빌더 타입도 갈려 제네릭 한 함수에 담기지 않는다. select 모양을 명시해 뒀으니
  // 돌아오는 행 모양은 조인 종류와 무관하다 — 조립은 PgSelect 로 받고 결과에서 한 번만 모양을 밝힌다
  const joinAgg = (qb: PgSelect): PgSelect => (term ? qb.leftJoin(agg, eq(agg.gameId, games.id)) : qb.innerJoin(agg, eq(agg.gameId, games.id)));

  // 건수와 목록은 서로를 기다릴 이유가 없다. DB 실행은 각 10~20ms 인데 왕복이 200ms 대라
  // (Neon us-east-1, 2026-09-15 실측) 직렬로 두면 지연의 거의 전부가 기다림이다
  //
  // 정렬은 id 만 들고 한다. 행 전체(설명 글 포함, 폭 800바이트대)를 들고 정렬하면 2만 행이 작업 메모리를 넘어
  // 디스크로 쏟아진다(2026-11-02 실측 external merge 13MB). 고른 24개만 다시 읽는 왕복 하나가 그보다 싸다
  const [totalRows, pageRows] = await Promise.all([
    joinAgg(db.select({ total: sql<number>`count(*)::int` }).from(games).$dynamic()).where(where),
    joinAgg(db.select({ id: games.id, slug: games.slug }).from(games).$dynamic())
      .where(where)
      // 같은 정렬값이 많을 때 페이지 경계에서 중복/누락이 나지 않도록 마지막 키는 항상 고유값(slug)
      .orderBy(...orderBy, asc(games.slug))
      .limit(GAMES_PAGE_SIZE)
      .offset((page - 1) * GAMES_PAGE_SIZE),
  ]);
  const total = (totalRows as Array<{ total: number }>)[0].total;
  const picks = pageRows as Array<{ id: string; slug: string }>;
  const ids = picks.map((r) => r.id);
  // 게임 행과 카드에 붙일 가격, 장르는 서로를 기다릴 이유가 없다(2026-12-29). 차례로 읽으면 왕복 한 번(로컬 200ms 대)이 더 든다 —
  // id 를 고를 때 슬러그를 같이 받아 두면 셋을 한꺼번에 띄울 수 있다
  const [gameRows, parts] = await Promise.all([
    ids.length > 0 ? db.select().from(games).where(inArray(games.id, ids)) : Promise.resolve([] as GameRow[]),
    fetchCardParts(ids, picks.map((r) => r.slug)),
  ]);
  const byId = new Map<string, GameRow>(gameRows.map((g) => [g.id, g]));
  const rows = ids.flatMap((id) => byId.get(id) ?? []);

  return {
    items: toSummaries(rows, parts),
    total,
    page,
    pageSize: GAMES_PAGE_SIZE,
    totalPages: Math.max(Math.ceil(total / GAMES_PAGE_SIZE), 1),
  };
}

/** 캐시 키. 같은 뜻의 필터가 늘 같은 문자열이 되도록 순서를 고정한다 */
function listKey(f: GameListFilter): string[] {
  return [
    f.q?.trim().toLowerCase() ?? "",
    f.platform ?? "",
    f.genre ?? "",
    f.onSale ? "sale" : "",
    f.event ?? "",
    f.minDiscount ? String(f.minDiscount) : "",
    f.maxPrice !== undefined ? String(f.maxPrice) : "",
    f.company ?? "",
    f.subscription ? "sub" : "",
    f.hideFree ? "nofree" : "",
    f.korean ? "ko" : "",
    // 기기는 티어로 실려서 같은 급의 컴퓨터를 쓰는 사람들이 한 캐시를 나눠 쓴다(lib/hardware/rig)
    f.rig ?? "",
    f.sort ?? defaultSortFor(f),
    String(f.page ?? 1),
    preferKey(f.prefer),
  ];
}

/**
 * 한 번의 렌더 안에서 같은 목록을 두 곳(머리글의 건수, 격자)이 물어도 조회는 한 번이다.
 *
 * 인자가 문자열 하나인 이유: React cache 는 인자를 참조로 비교한다. 필터 객체를 그대로 넘기면
 * 호출마다 새 객체라 캐시가 절대 맞지 않는다. 그래서 필터를 직렬화해 넘기고 여기서 되돌린다 —
 * 값이 전부 스칼라라 왕복이 안전하다.
 */
const listByJson = cache(async (json: string): Promise<GameListResult> => {
  const filter = JSON.parse(json) as GameListFilter;
  const cached = unstable_cache(() => listGamesRaw(filter), [DTO_CACHE_VERSION, "games", ...listKey(filter)], {
    tags: ["home"],
    revalidate: LIST_REVALIDATE_SECONDS,
  });
  return cached();
});

/** 목록 — 필터 조합별 1시간 캐시. 크롤러 완료 시 `home` 태그로 함께 무효화된다 */
export async function listGames(filter: GameListFilter): Promise<GameListResult> {
  // 키 순서와 같은 순서로 다시 세워야 같은 필터가 늘 같은 문자열이 된다
  const [q, platform, genre, onSale, event, minDiscount, maxPrice, company, subscription, hideFree, korean, rig, sort, page, prefer] = listKey(filter);
  return listByJson(JSON.stringify({
    q: q || undefined,
    platform: platform || undefined,
    genre: genre || undefined,
    onSale: onSale ? true : undefined,
    event: event || undefined,
    minDiscount: (minDiscount ? Number(minDiscount) : undefined) as GameListFilter["minDiscount"],
    // 0("무료")과 "고르지 않음"을 가르는 자리 — 빈 문자열만 undefined 다
    maxPrice: (maxPrice === "" ? undefined : Number(maxPrice)) as GameListFilter["maxPrice"],
    company: company || undefined,
    subscription: subscription ? true : undefined,
    hideFree: hideFree ? true : undefined,
    korean: korean ? true : undefined,
    rig: rig || undefined,
    sort: sort as GameListFilter["sort"],
    page: Number(page),
    prefer: parsePreferKey(prefer),
  }));
}

/**
 * 필터 선택지를 세는 범위. "sale" 은 할인 게임 목록(S-04) — 기획서 v2.0 p8 "해당 목록에 존재하는 장르만",
 * "해당 목록에서 게임 수가 많은 상위 4개". 전체 카탈로그로 세면 할인 목록에 할인 중인 게임이 하나도 없는 장르가 서고,
 * 그 장르를 고르면 빈 화면이 나왔다(2026-10-26).
 * 할인 중의 뜻은 목록 조회(onSale)와 같다 — 한국 행, 보이는 행 중 할인율이 0 보다 큰 행이 있는 게임.
 */
export type FacetScope = "all" | "sale";

async function getGameFacetsRaw(scope: FacetScope): Promise<GameFacets> {
  const db = getDb();
  const sale = scope === "sale";
  // 할인 범위일 때 게임을 거르는 조건. 상관 서브쿼리 하나라 왕복은 늘지 않는다(세 질의를 같이 띄운다)
  const onSaleGame = sale
    ? exists(
        db
          .select({ one: sql`1` })
          .from(gamePlatforms)
          .where(and(eq(gamePlatforms.gameId, games.id), eq(gamePlatforms.region, HOME_REGION), gt(gamePlatforms.discountPct, 0), visiblePlatformsOnly())),
      )
    : undefined;
  const [platformRows, genreRows, [{ total }]] = await Promise.all([
    db
      .select({ platform: gamePlatforms.platform, count: sql<number>`count(distinct ${gamePlatforms.gameId})::int` })
      .from(gamePlatforms)
      .innerJoin(games, eq(games.id, gamePlatforms.gameId))
      // 필터 선택지도 기준 지역만 센다 — 일본 스토어에만 있는 게임이 "스위치 1,234개" 를 부풀리면
      // 그 필터를 눌렀을 때 목록(위 집계도 기준 지역만 본다)과 수가 안 맞는다
      // 할인 범위면 그 플랫폼에서 할인 중인 행만 센다 — 목록이 플랫폼과 할인을 같이 걸 때 "그 플랫폼에서 할인 중" 으로 거르는 것과 맞춘다
      .where(and(mainGamesOnly(), eq(gamePlatforms.region, HOME_REGION), visiblePlatformsOnly(), sale ? gt(gamePlatforms.discountPct, 0) : undefined))
      .groupBy(gamePlatforms.platform),
    db
      .select({ name: genres.name, count: sql<number>`count(*)::int` })
      .from(gameGenres)
      .innerJoin(genres, eq(genres.id, gameGenres.genreId))
      .innerJoin(games, eq(games.id, gameGenres.gameId))
      .where(and(mainGamesOnly(), onSaleGame))
      .groupBy(genres.name),
    db.select({ total: sql<number>`count(*)::int` }).from(games).where(and(mainGamesOnly(), onSaleGame)),
  ]);
  return {
    platforms: platformRows.sort((a, b) => b.count - a.count),
    // 판매 형태(무료 플레이, 앞서 해보기)는 장르 칩에 세우지 않는다(lib/genres)
    genres: genreRows.filter((g) => !isGenreTag(g.name)).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ko")),
    total,
  };
}

/**
 * 필터 선택지 — 게임 수가 늘어도 목록 페이지마다 다시 세지 않게 별도 캐시.
 * React cache 로 한 번 더 감싸는 이유: 한 화면에서 두 곳(머리글의 전체 수, 필터 기둥)이 부른다.
 * 감싸지 않으면 같은 값을 얻자고 왕복을 두 번 한다.
 */
export const getGameFacets = cache(
  // 범위는 unstable_cache 인자로 넘겨 열쇠에 섞인다 — 전체와 할인 범위가 한 칸을 나눠 쓰지 않는다
  unstable_cache((scope: FacetScope = "all") => getGameFacetsRaw(scope), [DTO_CACHE_VERSION, "game-facets"], { tags: ["home"], revalidate: LIST_REVALIDATE_SECONDS }),
);
