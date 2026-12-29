"use client";
// 카드 위 찜 하트(기획서 v2.0 5.1 "카드 공통: 찜 버튼", 목업 카드의 오른쪽 위 하트).
//
// 찜 여부는 카드마다 묻지 않는다. 목록 한 쪽이 24장이라 카드마다 서버 액션을 부르면 Neon 왕복이 24번 줄을 선다
// (왕복 1회 약 220ms). 같은 틱에 마운트된 카드들의 slug 를 모아 한 번에 묻는다(components/wish-store).
// 화면은 캐시된 공용 HTML 이라(홈, 목록) 서버가 사람마다 다른 하트를 그려 줄 수 없다 — 마운트 뒤에 채운다.
//
// 누른 순간 바뀐다(AGENTS 6장). 비로그인이면 로그인 팝업 뒤 이어서 찜한다(auth/login-gate). 실패하면 되돌리고 토스트가 이유를 말한다.
import { useEffect, useOptimistic, useSyncExternalStore, useTransition } from "react";
import { useLoginGate, useResume } from "@/components/auth/login-gate";
import { useSession } from "@/components/auth/session-provider";
import { BellIcon, HeartIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { createWishStore } from "@/components/wish-store";
import { toggleWishBySlugAction, wishedSlugsAction } from "@/app/(user)/wishlist/actions";
import { likedIndieSlugsAction, toggleIndieLikeBySlugAction } from "@/app/(public)/indie/actions";
import { WISHLIST_MESSAGES as M } from "@/lib/wishlist/messages";
import { cn } from "@/lib/cn";

/**
 * 찜 갈래. 스토어 게임은 wishlists, 인디 게임은 indie_post_likes 에 담긴다(인디 찜 수는 명예의 전당 점수의 재료라 표가 따로다).
 * slug 는 두 표 사이에 겹칠 수 있어 저장소도 갈래마다 따로 둔다.
 */
const KINDS = {
  game: { store: createWishStore(wishedSlugsAction), toggle: toggleWishBySlugAction },
  indie: {
    store: createWishStore(likedIndieSlugsAction),
    toggle: async (slug: string) => {
      const r = await toggleIndieLikeBySlugAction(slug);
      return r.ok ? { ok: true as const, wished: r.liked } : r;
    },
  },
} as const;
export type WishKind = keyof typeof KINDS;

/** 카드 밖의 찜 단추(상세)가 바꾼 값을 카드 하트에 알린다 — 안 그러면 목록으로 돌아왔을 때 기억해 둔 옛 하트가 선다 */
export function markWished(kind: WishKind, slug: string, on: boolean) {
  KINDS[kind].store.set(slug, on);
}

/**
 * variant "release": 출시 예정 줄 끝의 "출시 알림" 단추(목업 월별 보기). 하는 일은 찜과 같다 —
 * 찜한 게임이 출시되면 알림함으로 알려 준다(sync/release-alerts 머리 주석: 찜과 출시 알림을 두 칸에 따로 담지 않는 이유).
 * 폭은 부르는 쪽이 정한다(className). 좁은 화면의 줄은 이 단추를 줄 아래 넓게 깐다(components/upcoming-row) —
 * 그래서 기본에 shrink-0 을 두지 않는다. cn 은 충돌을 풀지 않아 부르는 쪽의 flex-1 과 싸우면 이기는 쪽이 CSS 순서에 달린다.
 */
/**
 * 하트 크기. sm 은 게임 카드 오른쪽 위 하트다(2026-11-16 사용자 "찜하기 버튼도 너무 큰듯") — 그려지는 원은 28px 이고,
 * 손가락 목표 44px 은 상자 대신 보이지 않는 덧면(::after)이 채운다. .tap 으로 상자를 키우면 휴대폰에서 원이 세로로 늘어 커 보였다
 */
/**
 * 출시 알림 단추 크기. sm 은 출시 예정 날짜 묶음 안의 줄 오른쪽 끝이다(2026-11-20 사용자 "출시예정 날짜 표현방식이 불편") —
 * 줄 아래 한 줄을 따로 차지하던 44px 단추를 제목 옆으로 올리며 32px 로 줄였다. 손가락 범위는 덧면(.tap-inset)이 준다.
 * 글자는 그대로 선다(아래 release 주석, 2026-10-26)
 */
const RELEASE_SIZE = {
  // 휴대폰에서도 36px 로 서고 44px 터치는 덧면이 준다(2026-11-20 사용자 "모바일 뱃지들이 위아래 공백이 많은듯")
  md: { box: "tap-inset h-9 gap-1.5 px-4 text-[13px] sm:px-3.5", icon: 15 },
  sm: { box: "tap-inset h-8 gap-1 px-3 text-[12.5px]", icon: 13 },
} as const;

/**
 * bare 는 그림 밖 흰 카드 위에 서는 하트다(2026-12-29 사용자 "흰색 배경이라 좀", 시안 D: 게임 카드 제목 줄 오른쪽 끝).
 * 판(흰 동그라미, 그림자)이 없다 — 판은 그림 위에서 하트를 띄우려던 것이라 흰 카드 위에서는 할 일이 없다.
 * 판이 없는 만큼 하트를 20px 로 키운다. 자리는 부르는 쪽이 흐름 안에 세우고(relative), 손가락 범위는 sm 과 같이 덧면이 준다
 */
const HEART_SIZE = {
  md: { box: "tap size-9", icon: 17, plate: true },
  sm: { box: "size-7 after:absolute after:-inset-2 after:content-['']", icon: 14, plate: true },
  bare: { box: "size-7 after:absolute after:-inset-2 after:content-['']", icon: 20, plate: false },
} as const;
/** 그림 위 하트의 판 — 어느 커버 위에서도 하트가 보이게 받치는 흰 면 */
const HEART_PLATE = "rounded-full bg-surface/90 shadow-1 backdrop-blur-sm";

export function WishHeart({
  slug,
  title,
  className,
  variant = "heart",
  kind = "game",
  size = "md",
}: {
  slug: string;
  title: string;
  className?: string;
  variant?: "heart" | "release";
  kind?: WishKind;
  size?: keyof typeof HEART_SIZE;
}) {
  const { store, toggle: send } = KINDS[kind];
  const { user } = useSession();
  const userId = user?.id ?? null;
  useSyncExternalStore(store.subscribe, store.version, () => 0);
  const wished = userId ? (store.get(slug) ?? false) : false;
  const [shown, setShown] = useOptimistic(wished);
  const [, start] = useTransition();
  const gate = useLoginGate();
  const toast = useToast();
  const action = `wish-card:${kind}:${slug}`;

  useEffect(() => {
    if (!userId) {
      if (store.size() > 0) store.forget();
      return;
    }
    store.request(slug);
  }, [slug, userId, store]);

  const toggle = (next: boolean) =>
    start(async () => {
      setShown(next);
      const r = await send(slug);
      if (!r.ok) return toast(r.error);
      store.set(slug, r.wished);
      // 인디 하트의 액션은 saleAlerts 를 안 준다 — 인디 찜에는 할인 알림이 없다
      toast(variant === "release" ? (r.wished ? M.releaseAdded : M.releaseRemoved) : r.wished ? ("saleAlerts" in r && r.saleAlerts ? M.addedWithAlert : M.added) : M.removed);
    });

  // 로그인 뒤 이어하기 — 이미 찜한 게임이면 그대로 둔다(토글이라 한 번 더 누르면 풀린다)
  useResume(action, () => {
    if (!wished) toggle(true);
  }, Boolean(userId) && store.get(slug) !== undefined);

  if (variant === "release") {
    // 출시 알림 단추에는 판 없는 크기(bare)가 없다 — 하트 전용 값이라 기본 크기로 받는다
    const releaseSize = RELEASE_SIZE[size === "sm" ? "sm" : "md"];
    return (
      <button
        type="button"
        aria-pressed={shown}
        aria-label={`${title} ${shown ? M.releaseOn : M.releaseOff}`}
        onClick={() => gate(action, () => toggle(!wished))}
        className={cn(
          "press inline-flex items-center justify-center whitespace-nowrap rounded-full font-semibold transition-colors",
          releaseSize.box,
          // 꺼진 단추도 옅은 파랑이다(2026-11-02) — 줄마다 채운 파랑이 서면 목록 전체가 단추로 읽힌다(nav-must-look-like-nav, 파랑 남발 금지).
          // 켜진 단추는 회색 바탕에 채운 종이라 "이미 받는 중" 이 색이 아니라 모양으로 갈린다
          // 2026-11-11 사용자 "출시 알림 버튼 강조 필요": 옅은 파랑 면이 옆의 "출시 예정" 딱지와 똑같아 단추로 안 읽혔다.
          // 꺼진 단추는 흰 바탕에 파랑 테두리와 굵은 글자 — 채운 파랑 벽은 피하면서 누르는 것임을 모양으로 말한다
          shown ? "bg-surface-2 text-ink-2" : "bg-surface font-bold text-acc ring-[1.5px] ring-acc ring-inset hover:bg-acc hover:text-on-ink",
          className,
        )}
      >
        <BellIcon size={releaseSize.icon} className={shown ? "fill-current" : undefined} />
        {/* 글자는 어디서나 선다(2026-10-26). 예전에는 좁은 화면에서 종만 남겼는데, 무엇을 하는 단추인지 말이 없어 목업(문구가 있는 넓은 단추)과 달랐다.
            제목이 잘리던 문제는 단추를 줄 아래로 내려 푼다(components/upcoming-row) */}
        <span aria-hidden>{shown ? M.releaseOn : M.releaseOff}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={shown}
      aria-label={`${title} ${shown ? M.on : M.off}`}
      onClick={() => gate(action, () => toggle(!wished))}
      className={cn(
        "press flex items-center justify-center transition-colors",
        HEART_SIZE[size].plate && HEART_PLATE,
        HEART_SIZE[size].box,
        // 찜하는 순간 한 번 톡 튄다 — 클래스가 붙는 순간에만 돌아서 풀 때는 조용하다
        // 하트는 늘 빨강이다 — 찜 전에는 빨간 테두리, 찜하면 채운다(2026-11-23 "하트 찜 표시도 빨간색으로", 2026-12-15 "찜하기 아이콘은 빨간색으로, 다른 화면도")
        "text-danger",
        shown && "animate-pop",
        className,
      )}
    >
      <HeartIcon size={HEART_SIZE[size].icon} fill={shown ? "currentColor" : "none"} />
    </button>
  );
}
