// 최근 본 게임(2026-12-17 시안 5번 C안, 사용자 "게임이랑 인디게임이랑"). 찜 목록 화면의 "최근 본" 탭이 보여 준다.
// 이 파일은 목록을 다루는 순수 함수와 상수만 둔다. 브라우저 저장과 구독은 components/recent-viewed, 회원 저장은 server/services/recent-views 가 맡는다.
//
// 손님은 이 브라우저에만 쌓는다(최근 검색어와 같은 저장소, components/local-list). 볼 때 제목과 표지를 같이 적어 둔다.
// 회원은 계정에 쌓는다(2026-12-17 사용자 "로그인한 회원은 기기 아니고 계정에 속하게") — 다른 기기에서도 같은 목록이다.
// 손님일 때 쌓인 목록은 회원이 그 탭을 열 때 계정으로 옮긴다.
// 서버의 조회 수(server/game-views)는 누가 봤는지 남기지 않기로 한 값이라 여기에 쓰지 않는다. 값(가격)은 적지 않는다: 적어 둔 값은 금방 낡는다.

/** 기억하는 개수. 탭 한 장(카드 4열 기준 다섯 줄)에 다 들어오는 만큼 */
export const RECENT_VIEWED_MAX = 20;
/** 저장소 열쇠. 기능 이름을 앞에 붙인다(search-recent 와 같은 규칙) */
export const RECENT_VIEWED_KEY = "recent-viewed";

export type RecentViewedKind = "game" | "indie";
export type RecentViewed = {
  kind: RecentViewedKind;
  slug: string;
  title: string;
  coverUrl: string | null;
  /** 마지막으로 본 때(ms) */
  at: number;
};

export const RECENT_VIEWED_MESSAGES = {
  tab: "최근 본 게임",
  wishTab: "찜한 게임",
  tabsLabel: "찜 목록 보기 방식",
  section: "최근 본 게임",
  indieBadge: "인디",
  clear: "전체 지우기",
  remove: (title: string) => `${title} 지우기`,
  emptyTitle: "아직 본 게임이 없어요",
  emptyBody: "게임이나 인디 게임 상세를 열면 이 자리에 쌓여요.",
  emptyAction: "게임 둘러보기",
} as const;

const same = (a: Pick<RecentViewed, "kind" | "slug">, b: Pick<RecentViewed, "kind" | "slug">) => a.kind === b.kind && a.slug === b.slug;

/** 본 게임을 맨 앞에 넣는다. 이미 있으면 앞으로 옮기며 제목, 표지를 새 값으로 바꾸고, 넘치면 오래된 것부터 버린다 */
export function addViewed(list: readonly RecentViewed[], item: RecentViewed, max = RECENT_VIEWED_MAX): RecentViewed[] {
  return [item, ...list.filter((x) => !same(x, item))].slice(0, max);
}

export function removeViewed(list: readonly RecentViewed[], target: Pick<RecentViewed, "kind" | "slug">): RecentViewed[] {
  return list.filter((x) => !same(x, target));
}

function isItem(v: unknown): v is RecentViewed {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    (o.kind === "game" || o.kind === "indie") &&
    typeof o.slug === "string" && o.slug !== "" &&
    typeof o.title === "string" &&
    (o.coverUrl === null || typeof o.coverUrl === "string") &&
    typeof o.at === "number" && Number.isFinite(o.at)
  );
}

/** 저장소 값을 믿지 않는다 — 모양이 맞는 항목만 남기고, 같은 게임이 둘이면 앞(최근) 것만 둔다 */
export function parseViewed(raw: string | null, max = RECENT_VIEWED_MAX): RecentViewed[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    const out: RecentViewed[] = [];
    for (const x of v) if (isItem(x) && !out.some((y) => same(y, x))) out.push(x);
    return out.slice(0, max);
  } catch {
    return [];
  }
}
