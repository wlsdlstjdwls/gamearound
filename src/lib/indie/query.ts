// 인디 화면 주소 읽기, 만들기 — 목록 검색 범위(S-18)와 상세의 출처(S-19).
//
// 상세의 출처(?from=)는 경로 줄과 위쪽 메뉴 강조를 정한다(목업 mgDetail 의 S.mgf, secOf, subOf).
// 상세 주소 하나(/indie/<slug>)가 명예의 전당, 슈퍼루키, 등록현황, 내가 만든 게임 네 곳에서 열리는데, 목업은 들어온 곳의
// 메뉴를 켠 채로 둔다. 주소에 싣는 이유: 새로 고침, 링크 공유에도 같은 경로 줄이 서야 하고, 메뉴 띠(lib/nav 의 resolveNav)가
// 주소만 보고 칸을 정한다. 값이 없거나 모르는 값이면 기본(내가 만든 게임)이다 — 손으로 고친 주소가 화면을 깨지 않게.
// "use client" 파일이 아니다 — 서버 화면과 lib/nav 가 같이 읽는다(AGENTS 6장).
import { indiePath, ROUTES } from "@/lib/routes";
import { INDIE_GENRES, INDIE_PLATFORMS, type IndieGenre, type IndiePlatform } from "./constants";

/** 상세 주소의 출처 이름 */
export const INDIE_FROM_PARAM = "from";
/** 출처 값. 기본(내가 만든 게임)은 값을 싣지 않는다 — 같은 화면이 같은 주소가 되게 */
/** badge, share: 밖에 붙인 배지와 공유 카드 링크로 들어온 방문(2026-11-30 기획안 v0.3 8쪽 "외부 유입") */
export const INDIE_FROM = { hallOfFame: "hof", rookies: "rookies", mine: "mine", badge: "badge", share: "share" } as const;
export type IndieFrom = (typeof INDIE_FROM)[keyof typeof INDIE_FROM];
const FROM_VALUES: readonly string[] = Object.values(INDIE_FROM);

export function parseIndieFrom(raw: string | null | undefined): IndieFrom | null {
  return raw && FROM_VALUES.includes(raw) ? (raw as IndieFrom) : null;
}

/** 출처를 실은 상세 주소 */
export function indieDetailHref(slug: string, from?: IndieFrom | null): string {
  const path = indiePath(slug);
  return from ? `${path}?${new URLSearchParams({ [INDIE_FROM_PARAM]: from })}` : path;
}

/**
 * 목록 검색 범위(목업 bsbar 의 전체, 제목, 내용, 작성자). 작성자 자리는 개발사다 — 카드와 상세가 글쓴이 닉네임이 아니라
 * 적은 개발자 이름을 보여서, 사람이 화면에서 본 이름으로 찾게 한다. 내용은 한 줄 소개와 소개 본문이다.
 */
export const INDIE_SEARCH_SCOPES = ["all", "title", "body", "developer"] as const;
export type IndieSearchScope = (typeof INDIE_SEARCH_SCOPES)[number];
export const INDIE_SEARCH_SCOPE_PARAM = "scope";

export function parseIndieSearchScope(raw: string | null | undefined): IndieSearchScope {
  return (INDIE_SEARCH_SCOPES as readonly string[]).includes(raw ?? "") ? (raw as IndieSearchScope) : "all";
}

/**
 * 목록의 거르는 조건(2026-12-31 사용자 "필터 기능도 없네"). 전체 게임, 출시 예정 화면의 막대와 같은 꼴이다: 검색어, 장르와 플랫폼(여러 개), 정렬.
 * 2026-11-16 에 걷은 것은 개발 단계 칩과 검색 범위 드롭다운이다 — 그 둘은 되살리지 않는다. 장르, 플랫폼은 카드에 적혀 있는 값이라 고르는 뜻이 바로 읽힌다.
 * 여러 값은 쉼표로 잇고 순서를 상수 순서로 고정한다 — 고른 순서가 달라도 같은 주소가 된다. 기본값(최신순, 1쪽)은 주소에 싣지 않는다
 */
export const INDIE_SORTS = ["new", "likes", "views"] as const;
export type IndieSort = (typeof INDIE_SORTS)[number];
export type IndieListFilter = { q: string; genres: IndieGenre[]; platforms: IndiePlatform[]; sort: IndieSort };

/** 검색어 상한 — 주소창 손질로 들어오는 긴 문자열이 질의까지 가지 않게(게시판과 같은 값) */
const INDIE_QUERY_MAX = 100;
const LIST_SEP = ",";

function pickKnown<T extends string>(raw: string | null | undefined, known: readonly T[]): T[] {
  const given = new Set((raw ?? "").split(LIST_SEP).map((v) => v.trim()));
  return known.filter((k) => given.has(k));
}

type Param = string | string[] | undefined | null;
const one = (v: Param) => (Array.isArray(v) ? v[0] : v) ?? undefined;

/** 주소에서 조건을 읽는다. 모르는 값은 버린다 — 손으로 바꾼 주소가 화면을 깨지 않게. 서버 화면과 막대(클라이언트)가 같은 함수를 쓴다(AGENTS 6장) */
export function readIndieListFilter(sp: { q?: Param; genre?: Param; platform?: Param; sort?: Param }): IndieListFilter {
  const sort = one(sp.sort);
  return {
    q: (one(sp.q) ?? "").trim().slice(0, INDIE_QUERY_MAX),
    genres: pickKnown(one(sp.genre), INDIE_GENRES),
    platforms: pickKnown(one(sp.platform), INDIE_PLATFORMS),
    sort: (INDIE_SORTS as readonly string[]).includes(sort ?? "") ? (sort as IndieSort) : "new",
  };
}

export function hasIndieListFilter(f: IndieListFilter): boolean {
  return f.q !== "" || f.genres.length > 0 || f.platforms.length > 0;
}

export function indieListHref(f: IndieListFilter, page = 1): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.genres.length > 0) p.set("genre", INDIE_GENRES.filter((g) => f.genres.includes(g)).join(LIST_SEP));
  if (f.platforms.length > 0) p.set("platform", INDIE_PLATFORMS.filter((g) => f.platforms.includes(g)).join(LIST_SEP));
  if (f.sort !== "new") p.set("sort", f.sort);
  if (page > 1) p.set("page", String(page));
  const qs = p.toString();
  return qs ? `${ROUTES.indie}?${qs}` : ROUTES.indie;
}
