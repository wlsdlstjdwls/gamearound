"use client";
// 상세 히어로가 머리띠에 가리면, 그 자리에 게임 정보를 띄운다(2026-09-22, 사용자 요청).
// 다시 히어로가 보이면 사라진다. zipgonggo 의 detail-headbar 와 같은 판이다.
//
// **스크롤 위치를 매 프레임 재지 않는다.** IntersectionObserver 하나로 판정하고, 관찰 대상은
// 히어로 자체가 아니라 그 아래 1px 센티넬이다 — 히어로가 화면보다 길어도(커버 600px + 설명)
// "가려졌나" 라는 물음이 흔들리지 않는다.
//
// **머리띠를 덮는다**(옆에 붙이거나 밑에 쌓지 않는다). 두 줄로 쌓으면 좁은 화면에서 본문이
// 시작하는 자리가 화면 절반까지 내려온다. 덮는 대신 로고를 그대로 남겨 홈으로 가는 길은 끊지 않는다 —
// 검색칸은 이 바에 없다: 지금 이 사람이 하는 일은 "이 게임을 살지 정하기" 이고, 검색은 한 번 올리면 나온다.
//
// **왼쪽은 사실, 오른쪽은 할 일이다**(2026-09-22 2차, 사용자 지정). 왼쪽에 제목과 값(정가 + 할인가),
// 그 옆에 지원 플랫폼 배지가 서고, 오른쪽 끝은 할인 알림 버튼 하나다 — 히어로의 결론 기둥이
// 위로 사라지면서 같이 사라지는 것이 그 버튼이라 여기서 대신 받는다.
//
// 2026-12-15 사용자 "상세 스크롤하면 고정 바가 상단 메뉴를 가려서 다른 메뉴로 가려면 맨 위로 올라가야 해. 찜, 알림, 구매 버튼도 본문이랑 중복":
//   - 위로 굴리면 띠가 머리띠 **아래로** 내려앉아 메뉴가 다시 보인다(data-under). 아래로 읽어 내려가는 동안만 머리띠 자리를 덮는다 —
//     위로 굴리는 것이 곧 "다른 데로 가려는" 몸짓이고, 아래로 굴리는 동안은 본문 자리가 넓은 편이 낫다.
//   - 단추는 하나다: 최저가 스토어로 가는 구매(없으면 가격 알림). 찜은 띠에서 걷었다 — 히어로와 가격 카드에 이미 있다.
//     좁은 화면은 바닥 구매 띠(game-detail/buy-bar)가 구매를 맡아 이 띠의 구매 단추를 숨긴다(전과 같다).
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { BrandSymbol } from "@/components/ui/logo";
import { Clamp } from "@/components/ui/tooltip";
import { DiscountBadge } from "@/components/ui/discount";
import { buttonClass } from "@/components/ui/button";
import { SaleBadge } from "@/components/sale-badge";
import { CoverImage } from "@/components/game-card";
import { DETAIL_MESSAGES as D } from "@/lib/games/detail-messages";
import { ROUTES } from "@/lib/routes";
import { SITE } from "@/lib/site";

/** 머리띠 높이와 같은 값(globals.css 의 --header-h). 깎을 만큼 깎아야 "가려짐" 판정이 맞는다 */
const HEADER_H_VAR = "--header-h";
/** 토큰을 못 읽는 경우의 대비값. 좁은 화면 머리띠 높이다 */
const HEADER_H_FALLBACK = 64;

/** 뿌리를 아래로 늘이는 값. 문서 하나가 이보다 길어도 센티넬은 늘 히어로 바로 밑이라 이 안에 든다 */
const ROOT_BOTTOM_MARGIN_PX = 99999;

/**
 * 굴린 방향을 바꿨다고 볼 최소 거리. 손가락 떨림, 관성 끝의 1~2px 되튐에 띠가 오르내리면 깜빡임이 된다 —
 * 한 줄(약 24px)은 넘게 움직여야 "방향을 바꿨다" 로 읽는다
 */
const DIRECTION_SLOP_PX = 24;

/** 값이 바뀔 일이 없는 구독 — "브라우저인가" 는 한 번 정해지면 끝이다 */
const subscribeNever = (): (() => void) => () => {};

function headerHeight(): number {
  if (typeof window === "undefined") return HEADER_H_FALLBACK;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(HEADER_H_VAR);
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : HEADER_H_FALLBACK;
}

export function GameHeadbar({
  title,
  coverUrl,
  storeLabel,
  buyUrl,
  price,
  listPrice,
  discountPct,
  discountEndsAt,
  alertAction,
}: {
  title: string;
  /**
   * 2026-11-23 사용자 "스크롤하면 상단 헤더 정보가 바뀌는데 빈약함" — 제목, 값만 있던 띠에 셋을 더했다:
   * 작은 커버(무슨 게임을 보고 있는지 그림으로), 최저가가 어느 스토어인지, 그 스토어로 가는 구매 단추.
   * 띠는 "지금 이 게임을 어디서 얼마에" 를 스크롤 중에도 들고 있는 자리라, 그 질문의 끝(사러 가기)까지 닿아야 한다
   */
  coverUrl: string | null;
  /** 최저가를 파는 스토어 이름(Steam, PS5). 값 옆에 회색으로 */
  storeLabel: string | null;
  /** 최저가 스토어 주소. 없으면 구매 단추를 세우지 않는다 */
  buyUrl: string | null;
  /** 이미 서식을 입힌 최저가. 통화 규칙은 lib/currency 가 갖는다 — 이 바는 글자만 받는다 */
  price: string | null;
  /** 할인 전 값. 할인이 없거나 같은 값이면 null 이고 그때는 취소선을 안 세운다 */
  listPrice: string | null;
  discountPct: number | null;
  /** 최저가 스토어의 할인 끝나는 시각 — 값 옆에 "N일 남음" 을 단다. 지원 플랫폼 배지 줄은 걷었다(2026-11-23 사용자 "Steam 이 두 번, 중복") */
  discountEndsAt: string | null;
  /** 찜 단추용(2026-11-23 사용자 "찜하기 버튼은?") */
  /**
   * 할인 알림 단추. 무료 게임은 없다(히어로의 버튼과 같은 규칙 — 내려갈 자리가 없다).
   * 주소 링크(/alerts?game=)였다가 2026-10-27 가격 알림 팝업 단추(price-alert-button)로 바꿨다(사용자: "누르면 로그인 안 되어 있으면
   * 로그인 팝업이 떠서 로그인 처리되도록"). 그 단추가 로그인 문(M-01)과 로그인 뒤 이어 열기를 이미 갖고 있다. 화면이 만들어 넘긴다
   */
  alertAction: React.ReactNode;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  // 위로 굴리는 중 — 띠가 머리띠 아래로 내려앉는다(머리 주석)
  const [under, setUnder] = useState(false);
  // 포털은 브라우저에만 있다(document 가 필요하다). effect 에서 setState 로 켜지 않는 이유는
  // useGuestDevice 와 같다 — 서버 그림에서 false, 브라우저에서 true 를 돌려주면 그 자체가 답이고
  // 렌더를 한 번 더 돌 필요가 없다
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // **아래쪽 여백을 크게 편다.** "안 보인다" 만으로 켜면 화면 맨 위에서도 켜진다 —
    // 센티넬은 히어로 아래에 있어 그때도 화면 밖이기 때문이다(2026-09-22 실측, 처음부터 떠 있었다).
    // 그렇다고 boundingClientRect.top 을 보는 것으로는 모자랐다: 관찰기는 **상태가 바뀔 때만** 부르는데
    // 한 번에 크게 굴리면 "아래 밖" 에서 "위 밖" 으로 곧장 넘어가 둘 다 isIntersecting=false 라 안 불린다.
    // 뿌리를 아래로 길게 늘여 두면 "아래에 있다" 가 곧 교차 상태가 되고, 교차가 끊기는 순간은
    // 위로 지나간 경우 하나뿐이다 — 물음이 다시 하나가 된다.
    const io = new IntersectionObserver(([e]) => setOn(!e.isIntersecting), {
      rootMargin: `-${headerHeight()}px 0px ${ROOT_BOTTOM_MARGIN_PX}px 0px`,
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    // 방향만 본다 — 위치 판정은 위 관찰기가 맡는다. 마지막으로 방향을 정한 자리(anchor)에서 SLOP 넘게 움직였을 때만 바꾼다
    let anchor = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        if (y < anchor - DIRECTION_SLOP_PX) {
          setUnder(true);
          anchor = y;
        } else if (y > anchor + DIRECTION_SLOP_PX) {
          setUnder(false);
          anchor = y;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      {/* 흐름 안의 1px. -mt 로 자기 높이를 도로 먹는다. 그래도 부모(Page)의 flex gap 한 칸은 이 줄이 따로 먹어서
          히어로와 가격 비교 사이가 28px 두 번(56px)이 됐다(2026-11-11 사용자 "공백이 넓다"). -mb 로 그 한 칸(상세 Page gap 28)을 돌려준다 */}
      <div ref={sentinel} className="-mb-7 -mt-px h-px" aria-hidden="true" />
      {mounted &&
        createPortal(
          <div
            data-on={on}
            data-under={on && under}
            aria-hidden={!on}
            // z-50 은 머리띠(z-40) 위다. 배경은 머리띠와 같은 흰 판(2026-10-07) — 덮는 자리라 둘이 다르면 바뀌는 순간 색이 번쩍인다
            className="headbar fixed inset-x-0 top-0 z-50 h-[var(--header-h)] border-b border-line bg-surface"
          >
            <div className="mx-auto flex h-full w-full max-w-[var(--page-w)] items-center gap-3 px-5 sm:gap-4 sm:px-6">
              <Link
                href={ROUTES.home}
                aria-label={SITE.name}
                tabIndex={on ? 0 : -1}
                // 머리띠 아래로 내려앉았을 때는 바로 위에 머리띠 로고가 있어 걷는다
                className="press tap inline-flex shrink-0 items-center text-ink in-data-[under=true]:hidden"
              >
                <BrandSymbol size={24} />
              </Link>

              {coverUrl && (
                // 작은 커버 — 좁은 화면에서는 제목, 값 자리를 먼저 준다
                <span className="relative hidden aspect-[16/9] h-10 shrink-0 overflow-hidden rounded-[var(--radius-cover)] bg-surface-3 shadow-hair sm:block">
                  <CoverImage src={coverUrl} alt="" sizes="72px" />
                </span>
              )}
              {/* 제목과 값이 위아래로 선다 — 한 줄에 몰면 값이 제목 뒤로 밀려 좁은 화면에서 먼저 잘린다 */}
              <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                <Clamp lines={1} className="text-[14px] font-extrabold leading-tight tracking-[-0.035em] text-ink">
                  {title}
                </Clamp>
                <span className="flex min-w-0 items-center gap-2">
                  {price && (
                    <span className="flex shrink-0 items-baseline gap-1.5">
                      {/* 정가를 앞에 둔다 — 취소선이 먼저 읽혀야 그 다음 숫자가 "깎인 값" 으로 읽힌다 */}
                      {listPrice && <span className="text-[11.5px] text-dim-2 line-through">{listPrice}</span>}
                      <span className="text-[14px] font-extrabold tracking-[-0.03em] text-ink">{price}</span>
                      {/* 목록 카드와 같은 채운 배지(2026-10-27 사용자: "머리바의 할인 배지도 제대로") */}
                      <DiscountBadge pct={discountPct} size="sm" />
                      {storeLabel && <span className="whitespace-nowrap text-[12px] font-semibold text-mut">{storeLabel}</span>}
                    </span>
                  )}
                  {/* 할인이 끝나는 때 — 스크롤 중에도 "지금 사야 하나" 를 말한다. 좁은 화면에서는 값이 먼저라 접는다 */}
                  {discountPct ? (
                    <span className="hidden min-w-0 sm:flex">
                      <SaleBadge variant="inline" discountName={null} discountEndsAt={discountEndsAt} />
                    </span>
                  ) : null}
                </span>
              </span>

              {/* 띠가 숨은 동안에는 단추도 손이 닿지 않게(inert) — 안 보이는 단추에 탭 초점이 들어가면 안 된다 */}
              {/* 단추는 하나(머리 주석): 구매가 있으면 구매, 없으면 가격 알림 */}
              <span inert={!on} className="flex shrink-0 items-center gap-2">
                {buyUrl ? (
                  <a href={buyUrl} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "accent", size: "sm", className: "max-sm:hidden" })}>
                    {D.buyBarCta}
                    <span className="sr-only"> (새 창에서 열림)</span>
                  </a>
                ) : (
                  alertAction
                )}
              </span>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
