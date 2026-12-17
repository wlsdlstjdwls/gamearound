// 최근 검색어(2026-12-17 시안 9번) — 머리띠 검색칸을 비운 채 누르면 펼친다. 이 파일은 목록을 다루는 순수 함수와 상수만 둔다.
// 저장(localStorage)과 구독은 components/search/recent 가 맡는다.
//
// 서버에 두지 않는 이유: 로그인하지 않은 사람도 쓰고, 기기마다 찾는 것이 다르다. 브라우저를 지우면 같이 지워지는 것이 맞다.

/** 기억하는 개수. 머리띠 아래 펼친 목록이 자동완성(합 10 안쪽, suggest.ts)보다 길지 않게 */
export const RECENT_SEARCH_MAX = 8;
/** 저장소 열쇠. 다른 기능의 열쇠와 겹치지 않게 기능 이름을 앞에 붙인다(visit-beacon 과 같은 규칙) */
export const RECENT_SEARCH_KEY = "search-recent";

export const RECENT_SEARCH_MESSAGES = {
  title: "최근 검색어",
  clear: "전체 지우기",
  remove: (term: string) => `${term} 지우기`,
} as const;

/** 같은 말인지 — 앞뒤 공백과 대소문자는 다른 말로 치지 않는다 */
function same(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** 새 검색어를 맨 앞에 넣는다. 같은 말이 있으면 앞으로 옮기고, 넘치면 오래된 것부터 버린다 */
export function addRecent(list: readonly string[], term: string, max = RECENT_SEARCH_MAX): string[] {
  const t = term.trim();
  if (!t) return [...list];
  return [t, ...list.filter((x) => !same(x, t))].slice(0, max);
}

export function removeRecent(list: readonly string[], term: string): string[] {
  return list.filter((x) => !same(x, term));
}

/** 저장소에서 읽은 값을 믿지 않는다 — 다른 판의 값, 손으로 고친 값이 와도 문자열 배열만 남긴다 */
export function parseRecent(raw: string | null, max = RECENT_SEARCH_MAX): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter((x): x is string => typeof x === "string" && x.trim() !== "").slice(0, max);
  } catch {
    return [];
  }
}
