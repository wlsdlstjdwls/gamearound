"use client";
// 브라우저(localStorage)에 두는 작은 목록 하나의 저장소. 최근 검색어(search-recent)와 최근 본 게임(recent-viewed)이 같이 쓴다 —
// 같은 것이 두 곳에 생겨 뽑았다(규약 §3). 목록 규칙(넣기, 빼기, 읽은 값 거르기)은 부르는 쪽의 순수 함수가 정하고 여기는 읽기, 쓰기, 구독만 한다.
//
// 다른 탭에서 바뀌면(storage 이벤트) 따라 바뀐다. 저장소를 못 쓰는 브라우저(사생활 보호 창 등)는 이 탭이 열려 있는 동안만 기억한다.
// 서버 렌더에는 늘 빈 목록이다(getServerSnapshot) — 저장소는 브라우저에만 있다.
import { useSyncExternalStore } from "react";

export function createLocalList<T>(key: string, parse: (raw: string | null) => T[]) {
  const EMPTY: T[] = [];
  let cache: T[] | null = null;
  const listeners = new Set<() => void>();

  const read = (): T[] => {
    if (cache) return cache;
    try {
      cache = parse(localStorage.getItem(key));
    } catch {
      cache = [];
    }
    return cache;
  };

  const write = (next: T[]) => {
    cache = next;
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
    } catch {
      // 저장소가 막혀도 이 탭의 기억(cache)으로 계속 간다
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return;
      cache = null;
      l();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  };

  /** 지금 목록을 바꾼다. 렌더 밖(이벤트, effect)에서 부른다 */
  const update = (fn: (list: T[]) => T[]) => write(fn(read()));

  /** 목록을 구독한다. 서버 렌더와 첫 수화(hydration)에는 빈 목록, 그 뒤 저장된 값이다 */
  const useList = () => useSyncExternalStore(subscribe, read, () => EMPTY);

  return { useList, update };
}
