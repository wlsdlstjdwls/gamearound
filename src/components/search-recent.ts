"use client";
// 최근 검색어 저장소(2026-12-17 시안 9번). 목록 규칙은 lib/search/recent, 여기는 localStorage 읽고 쓰기와 구독만 한다.
// 머리띠 검색칸(search-box)이 쓴다. 다른 탭에서 바뀌면(storage 이벤트) 따라 바뀐다.
// 저장소를 못 쓰는 브라우저(사생활 보호 창 등)는 이 탭이 열려 있는 동안만 기억한다 — 검색은 그대로 된다.
import { useSyncExternalStore } from "react";
import { addRecent, parseRecent, RECENT_SEARCH_KEY, removeRecent } from "@/lib/search/recent";

const EMPTY: string[] = [];
let cache: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  if (cache) return cache;
  try {
    cache = parseRecent(localStorage.getItem(RECENT_SEARCH_KEY));
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: string[]) {
  cache = next;
  try {
    if (next.length) localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    else localStorage.removeItem(RECENT_SEARCH_KEY);
  } catch {
    // 저장소가 막혀도 이 탭의 기억(cache)으로 계속 간다
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== RECENT_SEARCH_KEY) return;
    cache = null;
    l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useRecentSearches() {
  const terms = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    terms,
    add: (term: string) => write(addRecent(read(), term)),
    remove: (term: string) => write(removeRecent(read(), term)),
    clear: () => write([]),
  };
}
