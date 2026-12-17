"use client";
// 최근 본 게임 기록. 손님은 이 브라우저에(공용 local-list), 회원은 계정에(server/services/recent-views) 쌓는다.
// 2026-12-17 사용자 "로그인한 회원은 기기 아니고 계정에 속하게". 목록 규칙은 lib/recent-viewed.
import { useEffect } from "react";
import { useSession } from "@/components/auth/session-provider";
import { createLocalList } from "@/components/local-list";
import { addViewed, parseViewed, RECENT_VIEWED_KEY, type RecentViewed } from "@/lib/recent-viewed";
import { recordViewAction } from "@/app/(user)/wishlist/recent-actions";

const store = createLocalList(RECENT_VIEWED_KEY, (raw) => parseViewed(raw));

/** 손님일 때 쌓인 브라우저 목록. 회원이 최근 본 게임 탭을 열면 계정으로 옮기고 비운다(recent-viewed/list) */
export const guestRecentViewed = { useList: store.useList, clear: () => store.update(() => []) };

/**
 * 상세가 열렸을 때 한 번 적는다. 화면에는 아무것도 그리지 않는다.
 * 세션을 아직 모르면(loading) 기다린다 — 그 사이 브라우저에 적으면 회원의 기록이 이 기기에만 남는다
 */
export function RecordRecentView({ kind, slug, title, coverUrl }: Omit<RecentViewed, "at">) {
  const { user, status } = useSession();
  const userId = user?.id ?? null;
  useEffect(() => {
    if (status === "loading") return;
    if (userId) {
      // 실패해도 알리지 않는다 — 보던 화면의 일이 아니고, 다음에 열면 다시 적힌다
      void recordViewAction({ kind, slug }).catch(() => {});
      return;
    }
    store.update((list) => addViewed(list, { kind, slug, title, coverUrl, at: Date.now() }));
  }, [status, userId, kind, slug, title, coverUrl]);
  return null;
}
