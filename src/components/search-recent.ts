"use client";
// 최근 검색어 저장소(2026-12-17 시안 9번). 목록 규칙은 lib/search/recent, 저장과 구독은 공용 local-list 가 맡는다.
// 머리띠 검색칸(search-box)이 쓴다. 저장소를 못 쓰는 브라우저는 이 탭이 열려 있는 동안만 기억한다 — 검색은 그대로 된다.
import { createLocalList } from "@/components/local-list";
import { addRecent, parseRecent, RECENT_SEARCH_KEY, removeRecent } from "@/lib/search/recent";

const store = createLocalList(RECENT_SEARCH_KEY, (raw) => parseRecent(raw));

export function useRecentSearches() {
  const terms = store.useList();
  return {
    terms,
    add: (term: string) => store.update((list) => addRecent(list, term)),
    remove: (term: string) => store.update((list) => removeRecent(list, term)),
    clear: () => store.update(() => []),
  };
}
