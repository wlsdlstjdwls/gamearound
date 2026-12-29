// DB 행 → DTO 변환. 조회 로직(어떤 행을 가져올지)과 표현 로직(어떤 모양으로 줄지)을 갈라 둔다.
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { gameGenres, gamePlatforms, gameRequirements, games, genres, HOME_REGION, type OsFamily, type Platform, type Region, type RequirementTier } from "@/server/db/schema";
import { visiblePlatformsOnly } from "@/server/db/visibility";
import { cheapestOf, DISPLAY_CURRENCY } from "@/lib/currency";
import { PLATFORM_ORDER } from "@/lib/platform";
import { splitGenreTags } from "@/lib/genres";
import { PLATFORM_LABEL } from "@/lib/format";
import { countText } from "@/lib/user-score";
import { storeSaving } from "@/lib/games/saving";
import { usableCountryName } from "@/lib/company-name";
import type { GameCompanyDto, GameDetail, GameSummary, PlatformDto, PublicGameDto, RequirementDto, RequirementGroupDto, UserScoreDto } from "./dto";

export const iso = (d: Date | string | null | undefined): string | null => {
  if (!d) return null;
  const date = typeof d === "string" ? new Date(d) : d;
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/**
 * 카드에 세울 그림. 가로 커버가 없으면 **세로 아트로 대신한다.**
 *
 * 2026-09-18 실측: 커버가 빈 본편 67건 중 60건이 Xbox 인데, 그 상품들에 다시 물어보면
 * 세로(Poster)는 오고 가로(SuperHeroArt)만 없다 — 스토어가 안 만든 것이라 다시 긁어도 안 채워진다.
 * 세로를 가로 칸에 넣으면 잘리지만, 아무것도 없는 회색 칸보다 게임을 알아보기 쉽다.
 */
export function cardCover(g: { coverUrl: string | null; portraitUrl?: string | null }): string | null {
  return g.coverUrl ?? g.portraitUrl ?? null;
}

/** 표시 제목: 한글 우선 */
export function displayTitle(g: { titleKo: string | null; titleEn: string }): string {
  return g.titleKo ?? g.titleEn;
}

/**
 * 화면 순서대로. 순서에 없는 값(숨긴 플랫폼이 어쩌다 섞여 들어온 경우)은 **뒤로** 보낸다 —
 * indexOf 를 그대로 쓰면 -1 이라 맨 앞에 서서, 안 보여야 할 것이 제일 먼저 눈에 띈다.
 */
export function byPlatformOrder(a: { platform: Platform }, b: { platform: Platform }): number {
  return rank(a.platform) - rank(b.platform);
}

const rank = (p: Platform): number => {
  const i = PLATFORM_ORDER.indexOf(p);
  return i === -1 ? PLATFORM_ORDER.length : i;
};

/** 한국 스토어 행이 늘 먼저다 — 기준 통화의 값이 대표가 돼야 한다 */
export function byRegionThenPlatform(a: { platform: Platform; region: Region }, b: { platform: Platform; region: Region }): number {
  if (a.region !== b.region) return a.region === HOME_REGION ? -1 : 1;
  return byPlatformOrder(a, b);
}

export type GameRow = typeof games.$inferSelect;
export type PlatformRow = typeof gamePlatforms.$inferSelect;
export type RequirementRow = typeof gameRequirements.$inferSelect;
/** 사양 행 + 그 행이 말하는 부품 후보들. 판정에 둘 다 필요하다 */
export type RequirementRowWithParts = RequirementRow & { parts: Array<{ kind: "cpu" | "gpu"; tier: number | null }> };

export function toPlatformDto(p: PlatformRow): PlatformDto {
  return {
    platform: p.platform,
    region: p.region,
    storeUrl: p.storeUrl,
    releaseDate: p.releaseDate,
    currentVersion: p.currentVersion,
    listPrice: p.listPrice,
    currentPrice: p.currentPrice,
    currency: p.currency,
    discountPct: p.discountPct,
    discountStartsAt: iso(p.discountStartsAt),
    discountEndsAt: iso(p.discountEndsAt),
    discountName: p.discountName,
    historicLow: atHistoricLow(p),
    metacriticScore: p.metacriticScore,
    opencriticScore: p.opencriticScore,
    ignScore: p.ignScore,
    // 점수와 사람 수가 둘 다 있을 때만 — 사람 수 없는 점수는 표본 크기로 견줄 수 없다(scoreLines)
    metacriticUser:
      p.metacriticUserScore != null && p.metacriticUserCount != null ? { value: p.metacriticUserScore, count: p.metacriticUserCount } : null,
    // 세 컬럼이 다 차 있을 때만 점수다 — 하나라도 비면 뜻을 만들 수 없다
    userScore:
      p.userScore !== null && p.userScoreKind !== null
        ? { value: p.userScore, kind: p.userScoreKind, count: p.userScoreCount ?? 0 }
        : null,
    lastSyncedAt: iso(p.lastSyncedAt),
    syncStatus: p.syncStatus,
    hasAddOns: p.hasAddOns,
    deckCompat: p.deckCompat,
    perfFeatures: p.perfFeatures ?? [],
    nativeWindows: p.nativeWindows,
    nativeMac: p.nativeMac,
    nativeLinux: p.nativeLinux,
    koText: p.koText,
    koVoice: p.koVoice,
    // 구독은 다른 테이블이라 행 하나로는 알 수 없다. 채우는 곳은 detail 의 조회부다
    subscriptions: [],
  };
}

/**
 * 사양 행들 → OS 묶음. OS 순서는 windows, mac, linux 고정이다 — 사용자의 절대다수가 윈도우다.
 *
 * 같은 OS 에 스토어가 둘 이상 값을 준 경우 먼저 온 스토어 하나만 쓴다. 두 벌을 나란히 세우면
 * 화면이 "무엇을 믿어야 하나" 라는 새 질문을 만든다 — 지금 값을 주는 스토어는 스팀뿐이라
 * 실제로 겹치는 일도 아직 없다(겹치기 시작하면 어느 쪽을 믿을지부터 정한다).
 */
export function toRequirementGroups(rows: RequirementRowWithParts[]): RequirementGroupDto[] {
  const byOs = new Map<OsFamily, RequirementGroupDto>();
  for (const os of OS_ORDER) {
    const forOs = rows.filter((r) => r.osFamily === os);
    if (forOs.length === 0) continue;
    const platform = forOs[0].platform;
    const of = (tier: RequirementTier): RequirementDto | null => {
      const row = forOs.find((r) => r.tier === tier && r.platform === platform);
      if (!row) return null;
      return {
        tier,
        osText: row.osText,
        cpuText: row.cpuText,
        gpuText: row.gpuText,
        directxText: row.directxText,
        noteText: row.noteText,
        ramMb: row.ramMb,
        vramMb: row.vramMb,
        storageMb: row.storageMb,
        cpuTiers: row.parts.filter((p) => p.kind === "cpu").map((p) => p.tier),
        gpuTiers: row.parts.filter((p) => p.kind === "gpu").map((p) => p.tier),
      };
    };
    byOs.set(os, { osFamily: os, platform, minimum: of("minimum"), recommended: of("recommended") });
  }
  return [...byOs.values()];
}

const OS_ORDER: OsFamily[] = ["windows", "mac", "linux"];

/** 나라가 달라도 같은 기기는 배지 하나다(한국 스위치, 일본 스위치). 표시 순서는 PLATFORM_ORDER */
export function distinctPlatforms(list: Platform[]): Platform[] {
  return [...new Set(list)].sort((a, b) => PLATFORM_ORDER.indexOf(a) - PLATFORM_ORDER.indexOf(b));
}

/** 플랫폼 행 1개 → 카드가 쓰는 대표 가격 모양. 두 매퍼가 같은 모양을 써야 카드가 한 가지만 안다 */
function bestOf(gp: PlatformRow): NonNullable<GameSummary["best"]> {
  return {
    platform: gp.platform,
    listPrice: gp.listPrice,
    currentPrice: gp.currentPrice,
    currency: gp.currency,
    discountPct: gp.discountPct,
    discountEndsAt: iso(gp.discountEndsAt),
    discountName: gp.discountName,
    releaseDate: gp.releaseDate,
    historicLow: atHistoricLow(gp),
  };
}

/** 저장된 역대 최저가 표시를 화면 값으로. 할인이 끝나 정가로 돌아간 행에는 표시가 남아 있을 수 있어 할인 중일 때만 믿는다(schema 주석) */
function atHistoricLow(p: Pick<PlatformRow, "historicLow" | "discountPct">): boolean {
  return p.historicLow === true && (p.discountPct ?? 0) > 0;
}

/**
 * 대표 가격을 새 행으로 갈아 끼울까. 순수 함수(mappers.test).
 *
 * 1. 값을 아는 행이 모르는 행을 이긴다(2026-10-07, 사용자: hela-of-mice-magic 이 Epic ₩40,900 인데 카드에 값이 없었다).
 *    먼저 온 Xbox 행이 값 null 이라 대표가 되고, 뒤의 Epic 행이 그 자리를 못 뺏었다 — 상세는 cheapestOf 로 다시 골라 멀쩡했다.
 * 2. 기준 통화가 이긴다. 한국에서 볼 화면이라 "₩2,100" 이 "¥799" 보다 언제나 나은 답이다(환산은 하지 않는다).
 * 그 밖에는 먼저 온 행을 지킨다 — 목록 질의가 정렬한 순서(할인 깊은 행 먼저 등)를 여기서 뒤집지 않는다.
 */
export function shouldReplaceBest(
  current: { currentPrice: number | null; currency: string } | null,
  candidate: { currentPrice: number | null; currency: string },
): boolean {
  if (current === null) return true;
  if (current.currentPrice === null) return candidate.currentPrice !== null;
  if (candidate.currentPrice === null) return false;
  return current.currency !== DISPLAY_CURRENCY && candidate.currency === DISPLAY_CURRENCY;
}

/** games ⨝ game_platforms 조인 행 목록을 게임 단위로 묶어 요약 생성. 대표(best)는 shouldReplaceBest 가 고른다. */
export function groupSummaries(rows: Array<{ game: GameRow; gp: PlatformRow }>, limit: number): GameSummary[] {
  const map = new Map<string, GameSummary>();
  for (const { game, gp } of rows) {
    const existing = map.get(game.id);
    if (existing) {
      if (!existing.platforms.includes(gp.platform)) existing.platforms.push(gp.platform);
      if (shouldReplaceBest(existing.best, gp)) existing.best = bestOf(gp);
      continue;
    }
    map.set(game.id, {
      slug: game.slug,
      titleKo: game.titleKo,
      titleEn: game.titleEn,
      coverUrl: cardCover(game),
      best: bestOf(gp),
      platforms: [gp.platform],
      genres: [],
    });
  }
  const out = [...map.values()].slice(0, limit);
  for (const item of out) item.platforms = distinctPlatforms(item.platforms);
  return out;
}

/**
 * 요약 목록의 플랫폼 배지를 게임 단위로 다시 채운다.
 *
 * 홈은 조인 행을 잘라서 가져온다(상위 N행). 그 행만 보면 같은 게임의 다른 플랫폼이 잘려 나가
 * 배지가 실제보다 적게 뜬다 — "외 N개" 일 때는 숫자 하나가 틀리는 정도였지만, 배지로 바꾼 뒤에는
 * 있는 스토어가 통째로 안 보이는 일이 된다. 그래서 목록을 자른 뒤 한 번 더 묻는다.
 */
export async function fillPlatforms(items: GameSummary[]): Promise<GameSummary[]> {
  if (items.length === 0) return items;
  // 값과 지역도 같이 받는다 — 같은 왕복에서 스토어 사이 값 차이(saving)를 잰다(2026-10-02, lib/games/saving)
  const rows = await getDb()
    .select({ slug: games.slug, platform: gamePlatforms.platform, region: gamePlatforms.region, price: gamePlatforms.currentPrice, currency: gamePlatforms.currency })
    .from(gamePlatforms)
    .innerJoin(games, eq(games.id, gamePlatforms.gameId))
    .where(and(inArray(games.slug, items.map((i) => i.slug)), visiblePlatformsOnly()));
  const bySlug = new Map<string, Platform[]>();
  const homeRows = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = bySlug.get(r.slug) ?? [];
    list.push(r.platform);
    bySlug.set(r.slug, list);
    // 한국 값끼리만 견준다 — 같은 스토어의 다른 나라 값은 살 수 있는 값이 아니다
    if (r.region === HOME_REGION) homeRows.set(r.slug, [...(homeRows.get(r.slug) ?? []), r]);
  }
  for (const item of items) {
    const list = bySlug.get(item.slug);
    if (list) item.platforms = distinctPlatforms(list);
    item.saving = storeSaving(homeRows.get(item.slug) ?? []);
  }
  return items;
}

/**
 * 카드 한 장이 달 장르 수. 세 개를 넘기면 칩이 줄을 바꿔 카드 높이가 제각각이 된다 —
 * 격자에서 높이가 흔들리면 훑는 눈이 매번 다시 자리를 잡아야 한다.
 */
export const CARD_GENRE_MAX = 3;

/**
 * 요약 목록에 장르를 채운다. fillPlatforms 와 같은 이유로 조회를 따로 한다 —
 * 가격 조인에 장르를 같이 걸면 게임 하나가 (플랫폼 × 장르) 배로 불어나 페이지 경계가 틀어진다.
 */
/**
 * 플랫폼과 장르를 나란히 채운다(2026-10-30 쿼리 점검). 장르는 slug 만 있으면 되므로 플랫폼을 기다릴 이유가 없다.
 * 캐시 없는 개인 줄(/api/me/picks)처럼 왕복 하나가 그대로 사람 대기로 가는 자리에 쓴다. 홈 캐시 재계산은 이전처럼 차례로 둔다 —
 * 그쪽은 질의 여럿을 한꺼번에 띄우면 Neon 메모리가 터진 적이 있다(home 머리 주석)
 */
export async function fillPlatformsAndGenres(items: GameSummary[]): Promise<GameSummary[]> {
  if (items.length === 0) return items;
  const [withPlatforms, genres] = await Promise.all([fillPlatforms(items), fetchGenresBySlug(items.map((i) => i.slug))]);
  return applyGenres(withPlatforms, genres);
}

export async function fillGenres(items: GameSummary[]): Promise<GameSummary[]> {
  if (items.length === 0) return items;
  return applyGenres(items, await fetchGenresBySlug(items.map((i) => i.slug)));
}

/**
 * 슬러그별 장르 목록만 가져온다. 조회와 적용을 가른 이유: 부르는 쪽이 이 왕복을
 * 다른 조회와 나란히 띄울 수 있어야 한다 — Neon 은 us-east-1 이라 한 번에 200ms 가 넘는다.
 */
async function fetchGenresBySlug(slugs: string[]): Promise<Map<string, string[]>> {
  const bySlug = new Map<string, string[]>();
  if (slugs.length === 0) return bySlug;
  const rows = await getDb()
    .select({ slug: games.slug, name: genres.name })
    .from(gameGenres)
    .innerJoin(games, eq(games.id, gameGenres.gameId))
    .innerJoin(genres, eq(genres.id, gameGenres.genreId))
    .where(inArray(games.slug, slugs));
  for (const r of rows) {
    const list = bySlug.get(r.slug) ?? [];
    list.push(r.name);
    bySlug.set(r.slug, list);
  }
  return bySlug;
}

function applyGenres(items: GameSummary[], bySlug: Map<string, string[]>): GameSummary[] {
  for (const item of items) {
    // 가나다순으로 자른다 — 순서가 조회마다 흔들리면 같은 게임의 칩이 화면마다 달라진다
    // 판매 형태는 장르 칸을 먹지 않게 먼저 가른다 — 같이 자르면 "무료 플레이" 가 진짜 장르 하나를 밀어냈다
    const { genres, tags } = splitGenreTags([...new Set(bySlug.get(item.slug) ?? [])].sort((a, b) => a.localeCompare(b, "ko")));
    item.genres = genres.slice(0, CARD_GENRE_MAX);
    item.tags = tags;
  }
  return items;
}

/** 검색 결과에 붙일 플랫폼 요약: 게임별 최저가 플랫폼 */
export async function attachBestPrice(rows: GameRow[]): Promise<GameSummary[]> {
  if (rows.length === 0) return [];
  return toSummaries(rows, await fetchCardParts(rows.map((g) => g.id), rows.map((g) => g.slug)));
}

/** 카드에 붙는 것 — 게임별 스토어 행과 슬러그별 장르 */
export type CardParts = { byGame: Map<string, PlatformRow[]>; genresBySlug: Map<string, string[]> };

/**
 * 카드에 붙일 가격, 장르만 읽는다. 게임 행 없이 id 와 슬러그만으로 읽을 수 있게 갈랐다 —
 * 목록(services/games/list)이 게임 행 조회와 이 조회를 나란히 띄운다
 */
export async function fetchCardParts(ids: string[], slugs: string[]): Promise<CardParts> {
  const byGame = new Map<string, PlatformRow[]>();
  if (ids.length === 0) return { byGame, genresBySlug: new Map() };
  // 가격과 장르는 서로를 기다릴 이유가 없다. 직렬로 두면 왕복 한 번(200ms 대)이 그대로 목록 지연이 된다
  const [gps, genresBySlug] = await Promise.all([
    getDb().select().from(gamePlatforms).where(and(inArray(gamePlatforms.gameId, ids), visiblePlatformsOnly())),
    fetchGenresBySlug(slugs),
  ]);
  for (const gp of gps) {
    const list = byGame.get(gp.gameId) ?? [];
    list.push(gp);
    byGame.set(gp.gameId, list);
  }
  return { byGame, genresBySlug };
}

/** 게임 행에 가격, 장르를 얹어 카드 모양으로 만든다 — 게임별 최저가 플랫폼을 대표로 고른다 */
export function toSummaries(rows: GameRow[], { byGame, genresBySlug }: CardParts): GameSummary[] {
  // 장르는 여기서 같이 채운다 — 이 길을 쓰는 화면(목록, 검색, 회사)은 전부 카드를 그린다
  return applyGenres(rows.map((g) => {
    const list = byGame.get(g.id) ?? [];
    const best = cheapestOf(list) ?? list[0];
    return {
      slug: g.slug,
      titleKo: g.titleKo,
      titleEn: g.titleEn,
      coverUrl: cardCover(g),
      best: best ? bestOf(best) : null,
      platforms: distinctPlatforms(list.map((p) => p.platform)),
      genres: [],
    };
  }), genresBySlug);
}

export function toPublicGameDto(g: GameDetail): PublicGameDto {
  return {
    slug: g.slug,
    contentType: g.contentType,
    parent: g.parent,
    titleKo: g.titleKo,
    titleEn: g.titleEn,
    description: g.description,
    coverUrl: g.coverUrl,
    portraitUrl: g.portraitUrl,
    developer: g.developer,
    publisher: g.publisher,
    localMaxPlayers: g.localMaxPlayers,
    onlineMaxPlayers: g.onlineMaxPlayers,
    supportsSolo: g.supportsSolo,
    supportsCoop: g.supportsCoop,
    supportsPvp: g.supportsPvp,
    isRetro: g.isRetro,
    releaseDate: g.releaseDate,
    updatedAt: g.updatedAt,
    genres: g.genres,
    tags: g.tags,
    platforms: g.platforms,
    playtime: g.playtime,
    sourceRefs: g.sourceRefs,
    companies: g.companies,
    dlcs: g.dlcs,
    editions: g.editions,
    subscriptions: g.subscriptions,
    upgrades: g.upgrades,
    requirements: g.requirements,
    news: g.news.map(({ title, url, sourceName, thumbnailUrl, summary, publishedAt }) => ({
      title,
      url,
      sourceName,
      thumbnailUrl,
      summary,
      publishedAt,
    })),
  };
}

/**
 * "어디 게임인가" 한 줄. 상세의 출시일 줄이 국기와 나라 이름으로 쓴다.
 *
 * **개발사를 먼저 본다.** 배급사는 지역 배급사인 경우가 흔해서(일본 게임의 북미 배급사)
 * 그 나라를 적으면 물음에 틀린 답을 한다. 개발사에 나라가 없을 때만 배급사로 내려간다.
 *
 * 나라 이름이 주소면 버린다(lib/company-name 의 usableCountryName) — 위키데이터가 값 대신 내부 식별자 URL 을 주는 행이 있고
 * (genid, 폴란드 회사 1건 실측), 그게 그대로 화면에 실리면 주소 문자열이 나라 이름 자리에 선다.
 */
export function originCountry(companies: GameCompanyDto[]): { countryCode: string; countryNameKo: string } | null {
  const usable = companies.flatMap((c) => {
    const countryNameKo = usableCountryName(c.countryNameKo);
    return c.countryCode && countryNameKo ? [{ role: c.role, countryCode: c.countryCode, countryNameKo }] : [];
  });
  const pick = usable.find((c) => c.role === "developer") ?? usable[0];
  return pick ? { countryCode: pick.countryCode, countryNameKo: pick.countryNameKo } : null;
}

/**
 * 현재가가 가장 싼 플랫폼. 통화가 섞였을 때의 규칙은 lib/currency 의 cheapestOf 가 갖는다.
 * 상세 화면과 공유 이미지가 같은 기준으로 "최저가"를 말해야 해서 여기로 올렸다.
 */
export function cheapestPlatform(platforms: PlatformDto[]): PlatformDto | null {
  return cheapestOf(platforms);
}

/**
 * 대표 평점 — OpenCritic 우선, 없으면 메타크리틱. 어느 쪽을 썼는지 함께 돌려준다.
 * 상세 화면과 공유 이미지가 같은 점수를 말해야 해서 여기로 올렸다.
 */
export function bestScore(platforms: PlatformDto[]): { value: number; note: string } | null {
  const oc = platforms.map((p) => p.opencriticScore).find((v): v is number => typeof v === "number");
  const mc = platforms.map((p) => p.metacriticScore).find((v): v is number => typeof v === "number");
  if (oc !== undefined) return { value: oc, note: mc !== undefined ? `OpenCritic | 메타 ${mc}` : "OpenCritic" };
  if (mc !== undefined) return { value: mc, note: "메타크리틱" };
  return null;
}

/**
 * 점수 한 줄 — 화면에 그대로 세울 값 묶음.
 *
 * 왜 따로 만들었나(2026-09-21): 세 점수가 화면에서 서로 다른 말로 서 있었다.
 * 오픈크리틱은 "88", 메타크리틱은 bestScore 의 note 안에 "메타 85" 로 끼어 있었고,
 * 유저 점수만 "94%" 였다. 셋 다 0~100 한 축의 값인데 하나만 단위를 달고 있으면
 * 눈이 "94% 가 88 보다 좋은 건가" 를 매번 다시 계산한다.
 *
 * 그래서 값 자리는 셋 다 맨 숫자로 통일하고, 척도는 숫자 옆 꼬리(/100), 출처만 값 아래 한 줄이 맡는다.
 * 유저 점수의 % 를 지워도 뜻이 안 상하는 이유: 긍정 비율 94 와 별점 3.9(저장값 78)를
 * 같은 축에 올리는 일은 저장할 때 이미 끝나 있다(lib/user-score 주석). 화면은 그 축을 그대로 쓴다.
 */
export type ScoreLine = { key: string; label: string; value: number; suffix: string; note: string | null };

/**
 * 척도는 값 옆에 붙인다 — 아래 줄을 쓰지 않는다(2026-09-22).
 * "100점 기준" 을 회색 줄로 내렸더니 평론가 두 칸이 나란히 같은 문장을 반복하며 각각 두 줄을 먹었다.
 * 축은 숫자를 읽는 순간에만 필요한 단서라서, 줄을 따로 내줄 값이 아니라 숫자에 붙는 꼬리다.
 */
const SCORE_SCALE_SUFFIX = "/100";
/** IGN 은 제 척도(10점)로 적는다 — 목업도 "9 /10" 이다 */
const IGN_SCALE_SUFFIX = "/10";
/** 유저 점수 말풍선의 출처 이름. 스토어 유저 점수는 기기 이름(PLATFORM_LABEL)이 그 자리에 선다 */
const METACRITIC_USER_NOTE = "메타크리틱 유저";

export function scoreLines(platforms: PlatformDto[]): ScoreLine[] {
  const lines: ScoreLine[] = [];
  const oc = platforms.map((p) => p.opencriticScore).find((v): v is number => typeof v === "number");
  const mc = platforms.map((p) => p.metacriticScore).find((v): v is number => typeof v === "number");
  if (oc !== undefined) lines.push({ key: "opencritic", label: "오픈크리틱", value: Math.round(oc), suffix: SCORE_SCALE_SUFFIX, note: null });
  if (mc !== undefined) lines.push({ key: "metacritic", label: "메타크리틱", value: Math.round(mc), suffix: SCORE_SCALE_SUFFIX, note: null });
  // IGN 은 10점 척도에 소수 한 자리다(95 -> 9.5). != null: 캐시에 담긴 옛 DTO 에는 이 칸이 없다
  const ign = platforms.map((p) => p.ignScore).find((v): v is number => v != null);
  if (ign !== undefined) lines.push({ key: "ign", label: "IGN", value: Math.round(ign) / 10, suffix: IGN_SCALE_SUFFIX, note: null });

  const user = bestUserScore(platforms);
  // 메타크리틱 유저 점수는 스토어 유저 점수와 같은 칸에 선다. 표본이 더 큰 쪽 하나만 — 둘을 나란히 세우면 "유저 점수" 가 두 개가 된다.
  // 닌텐도, PS 게임은 스토어 유저 점수가 없어 이 값이 유일한 유저 점수다(2026-11-10). != null: 캐시에 담긴 옛 DTO 에는 이 칸이 없다
  const mcUser = platforms.map((p) => p.metacriticUser).find((v): v is NonNullable<PlatformDto["metacriticUser"]> => v != null);
  if (mcUser && (!user || mcUser.count > user.score.count)) {
    lines.push({ key: "user", label: "유저 점수", value: Math.round(mcUser.value), suffix: SCORE_SCALE_SUFFIX, note: `${METACRITIC_USER_NOTE} | ${countText(mcUser.count)}` });
  } else if (user) {
    // 유저 점수만 단서가 둘이다(어느 스토어인지, 몇 명인지) — 평론가 점수는 매체 이름이 곧 라벨이라
    // 더 말할 것이 없지만, 이쪽은 "스팀 48만명" 과 "Xbox 300명" 이 같은 숫자를 전혀 다른 무게로 만든다
    const { score, platform } = user;
    const who = PLATFORM_LABEL[platform] ?? platform;
    const count = score.count > 0 ? ` | ${countText(score.count)}` : "";
    lines.push({ key: "user", label: "유저 점수", value: Math.round(score.value), suffix: SCORE_SCALE_SUFFIX, note: `${who}${count}` });
  }
  return lines;
}

/**
 * 대표 유저 점수 — 표본이 가장 큰 스토어의 것. 평균을 내지 않는 이유:
 * Steam 의 "긍정 94%" 와 Xbox 의 "평균 3.9점" 은 재는 방식이 달라 더하면 아무 뜻도 아닌 값이 된다.
 * 어느 스토어의 값인지 함께 돌려주고, 화면이 그 이름을 같이 적는다.
 */
export function bestUserScore(platforms: PlatformDto[]): { score: UserScoreDto; platform: Platform } | null {
  // != null 로 undefined 까지 함께 막는다. 타입상으로는 null 뿐이지만 캐시에 담긴 옛 값에는
  // 이 필드가 아예 없다(DTO_CACHE_VERSION 참고) — 판을 올리는 것이 고치는 길이고, 이 한 글자는
  // 다음에 또 빠뜨렸을 때 상세 화면 한 장이 통째로 죽지 않게 받쳐 준다
  const rated = platforms.filter((p): p is PlatformDto & { userScore: UserScoreDto } => p.userScore != null);
  if (rated.length === 0) return null;
  const top = rated.reduce((a, b) => (b.userScore.count > a.userScore.count ? b : a));
  return { score: top.userScore, platform: top.platform };
}
