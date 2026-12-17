"use client";
// 최근 본 게임 저장소. 목록 규칙은 lib/recent-viewed, 저장과 구독은 공용 local-list 가 맡는다.
import { useEffect, useSyncExternalStore } from "react";
import { createLocalList } from "@/components/local-list";
import { addViewed, parseViewed, RECENT_VIEWED_KEY, removeViewed, type RecentViewed } from "@/lib/recent-viewed";

const store = createLocalList(RECENT_VIEWED_KEY, (raw) => parseViewed(raw));

const noop = () => () => {};

export function useRecentViewed() {
  const items = store.useList();
  // 서버 렌더와 첫 수화에는 저장소를 못 읽는다 — 그동안 "본 게임 없음" 을 그리면 한 번 깜빡이고 바뀐다. 읽기 전에는 동그라미를 둔다
  const ready = useSyncExternalStore(noop, () => true, () => false);
  return {
    items,
    ready,
    remove: (target: Pick<RecentViewed, "kind" | "slug">) => store.update((list) => removeViewed(list, target)),
    clear: () => store.update(() => []),
  };
}

/** 상세가 열렸을 때 한 번 적는다. 화면에는 아무것도 그리지 않는다 */
export function RecordRecentView({ kind, slug, title, coverUrl }: Omit<RecentViewed, "at">) {
  useEffect(() => {
    store.update((list) => addViewed(list, { kind, slug, title, coverUrl, at: Date.now() }));
  }, [kind, slug, title, coverUrl]);
  return null;
}
