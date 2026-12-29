// 잘린 글자(truncate / line-clamp)에 전체 문구를 보여주는 툴팁 + 잘림 감지 래퍼(Clamp).
// 네이티브 title 을 쓰지 않는 이유: 디자인 토큰을 못 쓰고, 뜨는 데 1초 넘게 걸리고, 터치에선 아예 안 뜬다.
// body 로 포털하는 이유: 카드, 메뉴가 overflow-hidden 이라 제자리에 그리면 말풍선이 잘린다.
// 스크린리더에는 감춘다(aria-hidden) — 잘림은 CSS 시각 처리라 전체 문구가 이미 DOM 에 있어 두 번 읽히기만 한다.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { InfoIcon } from "@/components/ui/icons";
import { unzoom } from "@/lib/page-zoom";

/** 열림 지연 — 목록 위를 스치듯 지나갈 때 말풍선이 줄줄이 뜨는 것을 막는다 */
const OPEN_DELAY_MS = 140;
/** 길게 누름 판정 — hover 가 없는 터치 기기에서 툴팁에 닿는 유일한 방법 */
const LONG_PRESS_MS = 420;
/** 트리거와 말풍선 사이 간격(px) */
const GAP = 8;
/** 화면 가장자리 최소 여백(px) */
const EDGE = 8;
/** 잘림 판정 오차 — 소수점 레이아웃에서 1px 미만 차이는 잘린 게 아니다 */
const OVERFLOW_SLACK = 1;

/**
 * 터치 기기에서 말풍선을 여는 방법. hover 가 없어 둘로 갈린다
 * (2026-09-22, 사용자 지적: "모바일에서 툴팁이 버튼눌러도 안나오네").
 *
 * "tap"   — 한 번 누르면 열고 다시 누르면 닫는다. **누르는 것 말고 할 일이 없는 요소**용(InfoTip 의 "i").
 * "press" — 길게 눌러야 연다. 한 번 누름이 이미 다른 뜻인 요소용(링크를 감싼 Clamp) —
 *           여기서 탭으로 열면 링크를 못 누른다.
 *
 * 기본이 "press" 인 이유: 잘린 글자(Clamp)가 이 훅의 주된 손님이고, 그쪽은 늘 무언가를 감싸고 있다.
 */
export type TooltipOpenBy = "tap" | "press";

type Pos = { top: number; left: number };

/** 기본은 위, 위쪽 공간이 모자라면 아래. 가로는 화면 안으로 밀어 넣는다(트리거 중앙 기준) */
function place(trigger: DOMRect, tip: DOMRect): Pos {
  const above = trigger.top - tip.height - GAP;
  const top = above < EDGE ? trigger.bottom + GAP : above;
  const half = tip.width / 2;
  const min = EDGE + half;
  const max = Math.max(min, window.innerWidth - EDGE - half);
  const left = Math.min(Math.max(trigger.left + trigger.width / 2, min), max);
  return { top, left };
}

/**
 * 트리거 요소에 붙일 핸들러와 말풍선 노드를 돌려준다.
 * enabled=false 면 아무 일도 하지 않는다 — 글자가 실제로 잘렸을 때만 켜기 위한 스위치.
 * content 를 주면 말풍선에 글자 대신 그것을 그린다(줄 맞춘 표처럼 글자로는 정렬이 안 되는 내용, wishlist/store-more).
 * 그때도 label 은 스크린리더용 같은 뜻의 글자로 넘긴다 — 말풍선은 aria-hidden 이다.
 * focusWithin: 손잡이가 링크, 단추를 **품은** 상자일 때(게임 카드). 상자를 탭 정지점으로 만들지 않고, 안의 링크가 초점을 받을 때 띄운다.
 */
export function useTooltip<T extends HTMLElement>(
  label: string,
  enabled: boolean,
  openBy: TooltipOpenBy = "press",
  content?: React.ReactNode,
  focusWithin = false,
) {
  const ref = useRef<T | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const openRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const close = useCallback(() => {
    clearTimer();
    openRef.current = false;
    setOpen(false);
    setPos(null);
  }, [clearTimer]);

  /** 지연 없이 곧바로 연다. 탭에는 setTimeout(0) 도 늦다 — 같은 탭의 pointerup 이 먼저 와 타이머를 지운다 */
  const openNow = useCallback(() => {
    if (!enabled) return;
    clearTimer();
    openRef.current = true;
    setOpen(true);
  }, [clearTimer, enabled]);

  const openAfter = useCallback(
    (delay: number) => {
      if (!enabled) return;
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        openRef.current = true;
        setOpen(true);
      }, delay);
    },
    [clearTimer, enabled],
  );

  useEffect(() => clearTimer, [clearTimer]);

  // 잘림이 사라지면(창이 넓어지는 등) 떠 있던 말풍선도 같이 사라져야 한다 — 상태를 지우는 대신 파생값으로 끈다
  const visible = open && enabled;

  // 위치는 열린 직후 한 번만 잰다. 스크롤, 리사이즈, Esc, 바깥 누름이면 따라다니지 않고 닫는다.
  useEffect(() => {
    if (!visible) return;
    const el = ref.current;
    const tip = tipRef.current;
    if (el && tip) setPos(place(el.getBoundingClientRect(), tip.getBoundingClientRect()));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [visible, close]);

  // 키보드 사용자: 잘린 글자를 감싼 링크, 버튼이 포커스를 받을 때 함께 띄운다.
  // 감싼 요소가 없으면(그냥 텍스트) 잘렸을 때만 스스로 포커스를 받게 한다.
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    if (focusWithin) {
      // 안의 단추(찜 하트)에 초점이 갈 때는 띄우지 않는다 — 말풍선은 카드(링크)의 설명이다
      const showIn = (e: FocusEvent) => {
        if ((e.target as HTMLElement).closest("a")) openAfter(0);
      };
      el.addEventListener("focusin", showIn);
      el.addEventListener("focusout", close);
      return () => {
        el.removeEventListener("focusin", showIn);
        el.removeEventListener("focusout", close);
      };
    }
    const host = el.closest<HTMLElement>("a, button, [tabindex]");
    const target = host ?? el;
    if (!host) el.tabIndex = 0;
    const show = () => openAfter(0);
    target.addEventListener("focus", show);
    target.addEventListener("blur", close);
    return () => {
      target.removeEventListener("focus", show);
      target.removeEventListener("blur", close);
      if (!host) el.removeAttribute("tabindex");
    };
  }, [enabled, openAfter, close, focusWithin]);

  const triggerProps = {
    ref,
    onPointerEnter: (e: React.PointerEvent<T>) => {
      if (e.pointerType === "mouse") openAfter(OPEN_DELAY_MS);
    },
    onPointerLeave: close,
    onPointerCancel: close,
    onPointerDown: (e: React.PointerEvent<T>) => {
      // 마우스는 올리기만 해도 이미 봤다 — 누름은 닫는 뜻이다
      if (e.pointerType === "mouse") {
        close();
        return;
      }
      // 터치는 요소 성격에 따라 갈린다(TooltipOpenBy). 탭으로 여는 자리는 한 번 더 누르면 닫는다 —
      // 바깥 누름은 document 가 받지만 자기 자신은 그 그물에 안 걸린다(ref.contains 가 참이라 그냥 지나간다)
      if (openBy === "tap") {
        if (openRef.current) close();
        else openNow();
        return;
      }
      openAfter(LONG_PRESS_MS);
    },
    onPointerUp: () => {
      if (!openRef.current) clearTimer();
    },
  };

  const tooltip =
    visible && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={tipRef}
            aria-hidden
            // z: 헤더 드롭다운(z-50)보다 위. 위치를 재기 전 한 프레임은 감춰 둔다(측정용으로만 그린다)
            className={cn(
              // whitespace-pre-line: 줄바꿈이 든 문구(InfoTip 이 여러 사실을 줄로 나눠 넘긴다)를 그대로 편다.
              // 한 줄짜리 문구에는 아무 영향이 없다
              "pointer-events-none fixed z-[60] max-w-[280px] -translate-x-1/2 whitespace-pre-line rounded-[var(--radius-inset)] bg-ink px-2.5 py-1.5 text-[12px] font-medium leading-[1.6] text-on-ink shadow-2",
              pos ? "animate-fade-in" : "invisible",
            )}
            // 잰 값은 확대가 걸린 화면 좌표라 배율로 나눈다(lib/page-zoom). 안 나누면 넓은 화면에서 칸에서 비껴 뜬다
            style={{ top: unzoom(pos?.top ?? 0), left: unzoom(pos?.left ?? 0) }}
          >
            {content ?? label}
          </div>,
          document.body,
        )
      : null;

  return { triggerProps, tooltip };
}

export type ClampLines = 1 | 2 | 3;

// 여러 줄 자르기에는 block 을 섞지 않는다(2026-10-08 실측). line-clamp 는 display:-webkit-box 로 서는데,
// cn 은 단순 이어 붙이기라 같이 붙은 block 이 생성 CSS 순서로 이겨 2, 3줄 자르기가 사이트 전체에서 안 먹었다
// (실행 로그의 에러 맛보기가 한 줄에 열 줄씩 늘어났다). 한 줄 truncate 는 block 위에서만 선다.
const LINE_CLASS: Record<ClampLines, string> = {
  1: "block truncate",
  2: "line-clamp-2",
  3: "line-clamp-3",
};

/**
 * 정해진 줄 수로 자르고, 실제로 잘렸을 때만 전체 문구 툴팁을 붙인다.
 * 글자를 그대로 넘기면 그것이 곧 말풍선 문구다. 조각을 넘길 때는 text 로 문구를 따로 준다 —
 * 노드에서 글자를 긁어내지 않는다(중첩이 깊어지면 무엇이 읽히는지 부르는 쪽이 알 수 없다).
 */
export function Clamp({
  lines = 1,
  className,
  text,
  always = false,
  quiet = false,
  children,
}: {
  lines?: ClampLines;
  className?: string;
  /**
   * 말풍선에 띄울 글자. 조각(ReactNode)을 넘길 때만 필요하다 —
   * 글자 하나만 색을 달리 주려고 span 으로 쪼갠 줄(카드의 장르)이 그 경우다.
   */
  text?: string;
  /** 안 잘려도 말풍선을 띄운다 — 화면에는 줄인 모양(딱지)만 두고 전체 뜻은 말풍선으로 줄 때(관리자 그리드의 진행상태 칸) */
  always?: boolean;
  /** 잘려도 말풍선을 띄우지 않는다 — 바깥 말풍선이 전체 문구를 이미 담을 때(게임 카드의 제목). 둘이 겹쳐 뜨면 안 된다 */
  quiet?: boolean;
  children: React.ReactNode;
}) {
  const [clipped, setClipped] = useState(false);
  const label = text ?? (typeof children === "string" ? children : "");
  const { triggerProps, tooltip } = useTooltip<HTMLSpanElement>(label, !quiet && (clipped || always) && label.length > 0);
  const { ref } = triggerProps;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 한 줄 자르기는 글자 실제 폭(Range)을 상자 폭과 견준다. scrollWidth 는 정수로 반올림돼 1px 미만으로 넘친 글자를
    // "안 잘림" 으로 읽었다 — 화면엔 말줄임표가 찍혔는데 말풍선이 안 떴다(2026-10-30 관리자 셀렉트 "진행 ..." 실측 40/39)
    const inlineOverflow = () => {
      if (lines !== 1) return false;
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().width > el.getBoundingClientRect().width + 0.5;
    };
    const check = () =>
      setClipped(
        el.scrollHeight > el.clientHeight + OVERFLOW_SLACK || el.scrollWidth > el.clientWidth + OVERFLOW_SLACK || inlineOverflow(),
      );
    check();
    // 폭이 바뀌면(반응형, 사이드바 접힘) 잘림 여부도 바뀐다
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, children, lines]);

  return (
    <>
      <span {...triggerProps} className={cn(LINE_CLASS[lines], className)}>
        {children}
      </span>
      {tooltip}
    </>
  );
}

/**
 * 값 줄 옆의 작은 "i" — 누르거나 올리면 딸린 사실을 말풍선으로 편다(2026-09-22, 사용자 지정).
 *
 * 왜 필요한가: 상세의 값 줄이 "출시 2018년 12월 7일 (금) | 평균 4.8점 | 1.4천명" 처럼 길어지면서
 * 정작 큰 글씨(값)보다 회색 줄이 먼저 눈에 걸렸다. 이 사실들은 **살지 정한 다음에 확인하는 값**이라
 * 늘 펴 둘 필요가 없다. 자리를 비우되 버리지는 않는 방법이 말풍선이다.
 *
 * label 은 줄바꿈으로 여러 사실을 담을 수 있다(말풍선이 pre-line 이다).
 * button 으로 세우는 이유: 포커스와 포인터 이벤트를 둘 다 받아야 키보드, 터치 양쪽에서 열린다.
 *
 * **터치에서는 탭으로 연다**(2026-09-22, 사용자 지적: "모바일에서 툴팁이 버튼눌러도 안나오네").
 * 길게 누름만 받던 시절에는 보통 탭이 pointerup 에서 타이머째 지워져 아무 일도 일어나지 않았다.
 * 이 버튼은 눌러서 할 일이 말풍선 하나뿐이라 탭을 양보할 곳이 없다 — Clamp 와 갈리는 지점이 여기다.
 */
export function InfoTip({ label, className }: { label: string; className?: string }) {
  const { triggerProps, tooltip } = useTooltip<HTMLButtonElement>(label, label.length > 0, "tap");
  if (!label) return null;
  return (
    <>
      <button
        type="button"
        // 스크린리더에는 말풍선 대신 글자를 그대로 준다 — 말풍선은 시각 처리라 aria-hidden 이다
        aria-label={label}
        className={cn(
          "press inline-flex size-[18px] shrink-0 items-center justify-center rounded-full text-dim-2 transition-colors duration-base hover:text-ink focus-visible:text-ink",
          className,
        )}
        {...triggerProps}
      >
        <InfoIcon size={14} />
      </button>
      {tooltip}
    </>
  );
}
