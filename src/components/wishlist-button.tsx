"use client";
// 찜 버튼(기획서 v2.0 S-05, 6.1 "찜"). 토글이고, 비로그인이면 로그인 팝업 뒤 이어서 찜한다(auth/login-gate).
// 2026-09-21 에 숨겼던 버튼을 기획서 v2.0(2026-10-26)이 되살렸다 — 내 찜 목록(S-25)과 짝이다.
//
// 찜 여부는 마운트 뒤 묻는다(isWishedAction). 상세 화면은 게임 단위로 캐시돼 사람마다 다른 값을 서버가 그려 줄 수 없다.
// 누른 순간 바뀐다(AGENTS §6). 실패하면 전환이 끝나며 저절로 되돌아가고 토스트가 이유를 말한다.
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { useLoginGate, useResume } from "@/components/auth/login-gate";
import { useSession } from "@/components/auth/session-provider";
import { buttonClass } from "@/components/ui/button";
import { askConfirm } from "@/components/ui/confirm-dialog";
import { HeartIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { useToast } from "@/components/ui/toast";
import { isWishedAction, removeFromWishlistAction, toggleWishlistAction } from "@/app/(user)/wishlist/actions";
import { WISHLIST_MESSAGES as M } from "@/lib/wishlist/messages";
import { useWishlistItem } from "@/components/wishlist/item";

/** size: pair 는 히어로의 알림 짝, sm 은 스크롤 머리바(2026-11-23 사용자 "찜하기 버튼은?") */
export function WishlistButton({ gameId, className, size = "pair" }: { gameId: string; className?: string; size?: "pair" | "sm" }) {
  const { user } = useSession();
  const [wished, setWished] = useState(false);
  const [known, setKnown] = useState(false);
  const [, start] = useTransition();
  const [shown, setShown] = useOptimistic(wished);
  const gate = useLoginGate();
  const toast = useToast();
  const action = `wish:${gameId}`;

  useEffect(() => {
    if (!user) return;
    let alive = true;
    isWishedAction(gameId).then((w) => {
      if (!alive) return;
      setWished(w);
      setKnown(true);
    });
    return () => {
      alive = false;
    };
  }, [gameId, user]);

  const toggle = (next: boolean) =>
    start(async () => {
      setShown(next);
      const r = await toggleWishlistAction(gameId);
      if (!r.ok) return toast(r.error);
      setWished(r.wished);
      toast(r.wished ? (r.saleAlerts ? M.addedWithAlert : M.added) : M.removed);
    });

  // 로그인 뒤 이어하기 — 이미 찜한 게임이면 아무것도 안 한다(토글이라 한 번 더 누르면 풀린다)
  useResume(action, () => {
    if (!wished) toggle(true);
  }, known);

  return (
    <button
      type="button"
      aria-pressed={shown}
      // 화면에 보이는 값(shown)을 뒤집는다 — 확정 값(wished)을 쓰면 응답 전 두 번째 누름이 같은 쪽으로 또 눌렸다
      onClick={() => gate(action, () => toggle(!shown))}
      className={buttonClass({ variant: shown ? "picked" : "secondary", size, className })}
    >
      {/* 하트는 늘 빨강이다 — 찜 전에는 빨간 테두리, 찜하면 빨갛게 채운다(2026-11-23 "찜 표시도 빨간색", 2026-12-15 "찜하기 아이콘은 빨간색으로, 다른 화면도") */}
      <HeartIcon size={size === "sm" ? 15 : 17} className={cn("text-danger", shown && "animate-pop fill-current")} />
      {shown ? M.on : M.off}
    </button>
  );
}

/**
 * /wishlist 목록 카드의 삭제 버튼 — 카드 우상단 ✕. 누르면 askConfirm 으로 한 번 묻는다(2026-10-30 사용자).
 * 확인을 누른 순간 카드가 빠진다(components/wishlist/item). 실패하면 카드가 돌아오고 토스트가 이유를 말한다 —
 * 카드 안에 오류 글을 두면 숨은 카드와 함께 안 보인다.
 */
export function WishlistRemoveButton({ gameId, title }: { gameId: string; title: string }) {
  const [, start] = useTransition();
  const item = useWishlistItem();
  const toast = useToast();
  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        aria-label={M.removeLabel}
        onClick={async () => {
          const ok = await askConfirm(M.removeConfirm(title), {
            title: M.removeConfirmTitle,
            confirmLabel: M.removeConfirmLabel,
            tone: "danger",
          });
          if (!ok) return;
          item.hide();
          start(async () => {
            const r = await removeFromWishlistAction(gameId);
            if (!r.ok) {
              item.restore();
              toast(r.error);
            }
          });
        }}
        // 그림은 24px 그대로, 손가락이 닿는 범위만 덧면으로 44px(2026-12-17 시안 6번, 카드 하트 wish-heart 와 같은 수법).
        // 빗맞으면 카드 전체가 상세 링크라 상세로 넘어갔다
        className="press relative flex h-6 w-6 items-center justify-center rounded-md text-[12px] text-dim transition-colors after:absolute after:-inset-2.5 after:content-[''] hover:bg-surface-2 hover:text-ink"
      >
        ✕
      </button>
    </span>
  );
}
