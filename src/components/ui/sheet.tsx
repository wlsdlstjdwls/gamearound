"use client";
// 시트 — 모바일은 바닥에서 올라오는 바텀시트(기본), 데스크톱은 가운데 팝업. 마크업 하나로 둘을 낸다.
// side="right" 면 대신 오른쪽에서 나오는 서랍이 된다(전체 메뉴). 다른 것은 미는 축뿐이라
// 판을 따로 만들지 않는다 — 막, 포커스 가두기, 배경 스크롤 잠금, 화면 이동 시 닫기를 두 벌 갖지 않기 위해서다.
//
// 동작은 fitin-app 의 common_bottom_sheet 를 그대로 옮겼다(2026-09-15): 손잡이/머리를 끌어내려 닫기,
// 끌린 만큼 막이 옅어지기, 임계값을 넘지 못하면 제자리로, 열린 직후 유령 클릭 차단, 배경 스크롤 잠금.
// 옮기면서 바꾼 것 둘:
//   - 애니메이션 라이브러리(motion/react)를 들이지 않는다. 손가락을 따라가는 transform 만 JS 가 쓰고,
//     등장/퇴장/되돌림은 globals.css 의 키프레임과 --duration-* 토큰이 맡는다.
//   - 자체 포털 대신 <dialog> + showModal() 을 쓴다. 포커스 가두기, 뒤 화면 비활성화, 최상위 레이어를
//     브라우저가 해 주므로 그 셋을 손으로 다시 만들지 않는다.
//
// 내용(children)은 열기 전에도 DOM 에 있다 — 서버에서 그린 것을 그대로 받으므로 열 때 기다림이 없다.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { XIcon } from "@/components/ui/icons";

/** 지금 열린 시트 수와, 첫 시트가 열리기 전의 html overflow(스크롤 잠금, 아래 useEffect) */
let openSheets = 0;
let savedOverflow = "";

/** 데스크톱 팝업으로 바뀌는 폭. globals.css 의 .sheet 미디어 쿼리와 같은 값이어야 한다 */
const DESKTOP_MIN_WIDTH = 640;

/**
 * 끌어내려 닫는 임계값. 둘 중 하나만 넘으면 닫는다 —
 * 천천히 많이 내린 손과 빠르게 튕긴 손이 둘 다 "닫아라" 이기 때문이다.
 */
const DRAG_CLOSE_OFFSET_PX = 100;
/** px/ms. 500px/s 를 ms 단위로 옮긴 값이다 */
const DRAG_CLOSE_VELOCITY = 0.5;

/** 막이 완전히 투명해지는 지점 — 화면 높이의 이만큼을 내렸을 때 */
const OVERLAY_FADE_RATIO = 0.6;

/**
 * 열린 직후 막 클릭을 무시하는 시간(ms).
 * 버튼을 누른 그 탭이 합성 click 으로 막까지 전달돼 열자마자 닫히는 일을 막는다.
 */
const GHOST_CLICK_BLOCK_MS = 400;

/** 등장(slow 360ms)이 끝나고 조금 더 기다렸다 제스처를 받는다 — 올라오는 중에 잡히면 좌표가 튄다 */
const INTERACTABLE_DELAY_MS = 500;

/** 퇴장 transition 이 끝났다는 신호가 오지 않을 때를 위한 보험(ms). --duration-base 220ms + 여유 */
const EXIT_FALLBACK_MS = 320;

export function Sheet({
  label,
  title,
  titleSlot,
  actions,
  children,
  triggerClassName,
  unstyledTrigger = false,
  side = "bottom",
  size = "auto",
  fit = false,
  stage = false,
  flatHeader = false,
  open: openProp,
  onOpenChange,
}: {
  /**
   * 여는 버튼에 적을 말. **바깥에서 여는 시트(open 을 준 경우)에는 주지 않는다** —
   * 그때는 이 시트가 버튼을 그리지 않는다.
   */
  label?: React.ReactNode;
  /** 시트 머리에 적을 제목. 스크린 리더가 읽는 이름이기도 하다 */
  title: string;
  /**
   * 머리에 제목 대신 그릴 모양(2026-11-23, 업데이트 노트의 "날짜 제목 버전" — 셋이 같은 글자면 어디까지가 날짜고 버전인지 안 갈렸다).
   * 낭독기는 여전히 title 을 읽는다. 주지 않으면 title 글자 그대로다
   */
  titleSlot?: React.ReactNode;
  /**
   * 머리 오른쪽, 닫기 버튼 앞에 서는 행동(2026-10-12, 할 일 고치기 팝업의 저장).
   * 본문 바닥에 붙인 저장 줄은 긴 메모 아래로 밀려 스크롤해야 보였고, 좁은 화면에서는 화면 아래 한 줄을 늘 먹었다.
   * 머리는 스크롤과 상관없이 늘 보인다. 폼 밖이므로 제출 버튼은 form 속성으로 폼을 가리킨다
   */
  actions?: React.ReactNode;
  children: React.ReactNode;
  triggerClassName?: string;
  /**
   * 여는 버튼에서 공용 버튼 모양을 벗긴다(triggerClassName 만 입는다).
   * 필요한 이유: cn 은 단순 이어붙이기라 buttonClass 의 h-8, px-3.5 를 뒤에서 덮어쓸 수 없다.
   * 헤더 햄버거처럼 정사각 아이콘 칸이어야 하는 자리는 아예 처음부터 다른 모양이다.
   */
  unstyledTrigger?: boolean;
  /** 어느 쪽에서 나오는가. 모양은 globals.css 의 .sheet[data-side="right"] 가 맡는다 */
  side?: "bottom" | "right";
  /**
   * 넓은 화면에서의 판 폭. 기본은 내용이 정한다(auto, 상한 620).
   * `wide` 는 폭을 **고정**한다 — 입력이 주인공인 시트(할 일 추가, 할 일 고치기)가 쓴다.
   * 내용이 정하는 폭은 입력칸 하나짜리 폼을 340px 로 눌러, 카드 안에서 쓰던 때와 다를 바가 없어진다.
   * 좁은 화면에서는 어느 쪽이든 화면 폭을 다 쓰므로 이 값이 하는 일이 없다.
   */
  size?: "auto" | "wide";
  /**
   * 오른쪽 서랍의 높이를 내용에 맞춘다(위에 붙고 아래는 비운다). 항목 몇 줄뿐인 서랍(계정 시트)이 화면 끝까지 서면
   * 아래가 통째로 빈 판으로 남는다(2026-11-20 점검: 로그인 전 계정 시트는 단추 둘과 줄 하나뿐이었다). 바닥 시트는 원래 내용 높이라 하는 일이 없다
   */
  fit?: boolean;
  /**
   * 무대 시트(2026-12-14, 도감 팩 열기와 카드 크게 보기). 판 높이를 화면에 맞춰 **고정**하고 본문은 스크롤하지 않는다 —
   * 안에서 카드가 화면 높이에 맞춰 스스로 줄어든다. 내용 높이를 따르던 때는 카드가 판보다 길어 단추가 스크롤 아래로 밀렸다(사용자 "불필요 스크롤").
   * 본문 여백도 빼서 무대가 판 끝까지 깔린다
   */
  stage?: boolean;
  /**
   * 머리 밑 구분선을 없애고 제목 덩어리(titleSlot)를 위에 맞춰 세운다(2026-12-17, 로그인 팝업 시안 1).
   * 구분선이 있으면 제목 밑 줄에 첫 입력 칸 이름표가 바로 붙어 답답했다. 제목 밑에 설명 한 줄을 두는 팝업이 쓴다
   */
  flatHeader?: boolean;
  /**
   * 바깥이 여닫는 모드. 주면 이 시트는 **버튼을 그리지 않고** 이 값만 따른다.
   *
   * 왜 필요한가: 여는 자리가 버튼이 아닌 시트가 있다(할 일 카드는 카드 전체가 여는 자리다).
   * 시트가 제 버튼을 직접 그리는 구조만 두면 그런 자리는 시트를 못 쓰고, 그러면 <dialog> 의
   * 포커스 가두기, 배경 스크롤 잠금, 끌어내려 닫기, 화면 이동 시 닫기를 두 벌 갖게 된다.
   */
  open?: boolean;
  /** 안에서 닫혔을 때(X, Esc, 막 클릭, 끌어내리기) 바깥에 알린다 */
  onOpenChange?: (open: boolean) => void;
}) {
  // 미는 방향. 바닥 시트는 아래로, 오른쪽 서랍은 오른쪽으로 — 나온 방향으로 되돌려 보내는 것이 닫기다
  const axis = side === "right" ? "x" : "y";
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  /**
   * 스스로 여닫을 때의 상태. 바깥이 여닫는 모드에서는 openProp 이 곧 답이라 이 값을 보지 않는다 —
   * 같은 사실을 두 곳에 두면 둘이 어긋나고, 맞추려고 effect 안에서 setState 를 하게 된다.
   */
  const [selfOpen, setSelfOpen] = useState(false);
  const open = openProp ?? selfOpen;
  const titleId = useId();

  // 열린 시각과 제스처 허용 여부 — 리렌더를 일으키지 않아야 해서 ref 로 둔다
  const openedAtRef = useRef(0);
  const interactableRef = useRef(false);
  const closingRef = useRef(false);
  /** 이번 닫힘이 Esc(키보드)였나 — 닫힌 뒤 초점 처리가 갈린다(onClose) */
  const closedByKeyRef = useRef(false);
  // 드래그 한 번의 상태. 포인터가 눌린 동안만 채워진다
  const dragRef = useRef<{ startY: number; lastY: number; lastAt: number; velocity: number } | null>(null);

  const isDesktop = () => typeof window !== "undefined" && window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`).matches;

  /** 판과 막에 걸어 둔 인라인 스타일을 지운다 — 다음에 열 때 CSS 등장 애니메이션이 다시 살아야 한다 */
  const resetStyles = useCallback(() => {
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (panel) {
      panel.style.transition = "";
      panel.style.transform = "";
      panel.style.opacity = "";
      delete panel.dataset.dragging;
    }
    if (overlay) {
      overlay.style.transition = "";
      overlay.style.opacity = "";
      delete overlay.dataset.dragging;
    }
  }, []);

  /** 퇴장 모션을 보여 준 뒤 실제로 닫는다. 두 번 불려도 한 번만 닫는다 */
  const close = useCallback(() => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!dialog || closingRef.current) return;
    closingRef.current = true;

    const finish = () => {
      resetStyles();
      dialog.close();
    };

    if (!panel || !overlay) {
      finish();
      return;
    }

    const ease = "var(--duration-base) var(--ease-standard)";
    // 등장 애니메이션을 끄고 인라인 값이 자리를 갖게 한다. 막에도 반드시 걸어야 한다 —
    // 애니메이션(fill: both)이 살아 있으면 opacity 인라인 값이 통째로 무시된다(globals.css 주석)
    panel.dataset.dragging = "true";
    overlay.dataset.dragging = "true";
    // 애니메이션을 뗀 상태를 여기서 한 번 확정시킨다(강제 리플로우).
    // 없으면 안 된다: 전환은 "바뀌기 전 값" 과 "바뀐 뒤 값" 을 같은 스타일 계산에서 비교하는데,
    // 같은 틱에 목표값까지 적으면 바뀌기 전 값을 아직 애니메이션이 쥐고 있어 전환이 아예 시작되지 않는다.
    // 그래서 닫기가 모션 없이 대기 시간만 기다렸다 툭 사라졌다(2026-09-16 실측: 판도 막도 제자리).
    void panel.offsetHeight;
    panel.style.transition = `transform ${ease}, opacity ${ease}`;
    overlay.style.transition = `opacity ${ease}`;
    overlay.style.opacity = "0";
    if (isDesktop() && side !== "right") {
      // 가운데 팝업은 아래로 내려가는 대신 그 자리에서 물러난다 — 바닥과 이어져 있지 않은 판이다
      panel.style.opacity = "0";
      panel.style.transform = "scale(0.97)";
    } else {
      const box = panel.getBoundingClientRect();
      panel.style.transform = axis === "x" ? `translateX(${box.width}px)` : `translateY(${box.height}px)`;
    }

    // transitionend 가 오지 않는 경우(모션 축소, 탭 전환)를 위해 시간으로도 끝낸다
    const timer = window.setTimeout(finish, EXIT_FALLBACK_MS);
    panel.addEventListener(
      "transitionend",
      () => {
        window.clearTimeout(timer);
        finish();
      },
      { once: true },
    );
  }, [resetStyles, axis, side]);

  /** 판을 실제로 띄운다. DOM 만 건드린다 — 상태는 부르는 쪽이 정한다 */
  const showDialog = useCallback(() => {
    closingRef.current = false;
    interactableRef.current = false;
    openedAtRef.current = Date.now();
    resetStyles();
    dialogRef.current?.showModal();
    // showModal 은 안쪽 첫 포커스 대상에 포커스를 준다 — 그게 닫기(X)라 열자마자 X 에 링이 서고
    // 스크린 리더도 시트 이름 대신 "닫기" 를 먼저 읽는다. 판 자체를 받게 해 둘 다 막는다.
    // 포커스를 아예 놓지는 않는다 — <dialog> 의 포커스 가두기와 Esc 는 안쪽에 포커스가 있어야 산다
    panelRef.current?.focus({ preventScroll: true });
  }, [resetStyles]);

  const openSheet = () => {
    showDialog();
    setSelfOpen(true);
  };

  /*
   * 바깥이 여닫는 모드. 실제 여닫기는 여전히 이 안에서 한다 — <dialog> 의 showModal 과 퇴장 모션은
   * DOM 을 직접 만져야 하고, 그 일을 바깥으로 넘기면 부르는 자리마다 같은 코드를 갖게 된다.
   * 여기서는 DOM 만 맞춘다(상태는 openProp 이 이미 쥐고 있다). 마지막으로 반영한 값을 ref 로 들고
   * 달라질 때만 움직인다 — 매 렌더마다 showModal 을 다시 부르면 등장 모션이 처음부터 다시 돈다.
   */
  const appliedRef = useRef(false);
  useEffect(() => {
    if (openProp === undefined || openProp === appliedRef.current) return;
    appliedRef.current = openProp;
    if (openProp) showDialog();
    else close();
  }, [openProp, showDialog, close]);

  // 안에 있는 링크를 눌러 화면이 바뀌면 같이 닫는다. 소프트 내비게이션이라 시트는 그대로 떠 있고,
  // 바뀐 화면이 그 뒤에 가려진 채 남는다 — 누른 사람 눈에는 아무 일도 안 일어난 것으로 보인다.
  // 첫 렌더의 경로는 건너뛴다(열지도 않았는데 닫을 일이 없다)
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    if (pathnameRef.current === pathname) return;
    pathnameRef.current = pathname;
    if (open) close();
  }, [pathname, open, close]);

  // 등장이 끝난 뒤에야 제스처를 받는다
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      interactableRef.current = true;
    }, INTERACTABLE_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      interactableRef.current = false;
    };
  }, [open]);

  // 열려 있는 동안 뒤 화면이 스크롤되지 않게 한다 — showModal 은 클릭만 막고 휠은 막지 않는다.
  // **html 만** 잠근다. html 의 overflow 는 뷰포트로 올라가 페이지 스크롤을 막고 스크롤 위치도 그대로 둔다.
  // body 까지 hidden 을 걸면 안 된다 — html 이 이미 visible 이 아니면 body 의 값은 뷰포트로 안 올라가고
  // body 자신이 스크롤 상자가 된다. 그러면 sticky 머리바(site-header)가 스크롤 0 인 body 에 붙어
  // 제자리(문서 맨 위)로 돌아가서, 스크롤을 내린 채 시트를 열면 헤더가 화면 밖으로 사라졌다(2026-09-30 실측:
  // scrollY 1500 에서 헤더 top -1500). 예전에 있던 body position: fixed 묶기도 같은 결과라 뺐다.
  // 시트 안 스크롤이 뒤로 번지는 건 본문 칸의 overscroll-contain 이 막는다.
  // 잠금은 열린 시트 수로 센다 — 시트 안에 시트가 열리면 저마다 "이전 값" 을 기억했다가 닫히는 순서에 따라 hidden 을 되돌려 놓아
  // 다 닫은 뒤에도 화면이 안 굴러갔다(2026-11-23 사용자 "끄고 나면 원래 화면 스크롤도 안 됨")
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    if (openSheets === 0) savedOverflow = html.style.overflow;
    openSheets += 1;
    html.style.overflow = "hidden";
    return () => {
      openSheets -= 1;
      if (openSheets === 0) html.style.overflow = savedOverflow;
    };
  }, [open]);

  /** 이번 축의 좌표. 아래 세 함수는 이 값 하나만 보고 움직인다 */
  const pos = (e: React.PointerEvent) => (axis === "x" ? e.clientX : e.clientY);

  const beginDrag = (e: React.PointerEvent) => {
    if (!interactableRef.current || (isDesktop() && side !== "right") || closingRef.current) return;
    // 머리의 단추(actions 의 삭제 등), 입력칸 위에서 누른 것은 끌기가 아니다 — 여기서 포인터를 잡으면 click 이 머리로 가 단추가 안 눌렸다
    // (2026-11-04 업무 일정 서랍의 휴지통 실측). 닫기 단추는 따로 막아 두어 그동안 드러나지 않았다
    if ((e.target as Element).closest("button, a, input, select, textarea, [role='button']")) return;
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!panel || !overlay) return;
    dragRef.current = { startY: pos(e), lastY: pos(e), lastAt: e.timeStamp, velocity: 0 };
    panel.dataset.dragging = "true";
    // 손가락을 따라 막이 옅어지려면 막도 애니메이션을 놓아야 한다(close 와 같은 이유)
    overlay.dataset.dragging = "true";
    panel.style.transition = "";
    overlay.style.transition = "";
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!drag || !panel || !overlay) return;
    // 나온 방향으로만 끌린다 — 시트는 화면 가장자리에 붙어 있고 그 너머로 갈 자리가 없다
    const dy = Math.max(0, pos(e) - drag.startY);
    const dt = e.timeStamp - drag.lastAt;
    if (dt > 0) drag.velocity = (pos(e) - drag.lastY) / dt;
    drag.lastY = pos(e);
    drag.lastAt = e.timeStamp;

    panel.style.transform = axis === "x" ? `translateX(${dy}px)` : `translateY(${dy}px)`;
    const span = axis === "x" ? panel.getBoundingClientRect().width / OVERLAY_FADE_RATIO : window.innerHeight * OVERLAY_FADE_RATIO;
    overlay.style.opacity = String(Math.max(0, 1 - dy / span));
  };

  const endDrag = () => {
    const drag = dragRef.current;
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    dragRef.current = null;
    if (!drag || !panel || !overlay) return;

    const dy = Math.max(0, drag.lastY - drag.startY);
    if (drag.velocity > DRAG_CLOSE_VELOCITY || (dy > DRAG_CLOSE_OFFSET_PX && drag.velocity >= 0)) {
      close();
      return;
    }
    // 제자리로. 되돌림은 튕기지 않는 곡선을 쓴다 — 던진 손에 스프링을 물리면 판이 가장자리를 친다
    const back = "var(--duration-base) var(--ease-standard)";
    panel.style.transition = `transform ${back}`;
    overlay.style.transition = `opacity ${back}`;
    panel.style.transform = axis === "x" ? "translateX(0)" : "translateY(0)";
    overlay.style.opacity = "1";
  };

  return (
    <>
      {/* 바깥이 여닫는 모드에서는 버튼을 그리지 않는다 — 여는 자리는 이미 바깥에 있다 */}
      {openProp === undefined && (
        <button
          type="button"
          className={unstyledTrigger ? cn("press", triggerClassName) : buttonClass({ variant: "secondary", size: "sm", className: triggerClassName })}
          onClick={openSheet}
        >
          {label}
        </button>
      )}

      <dialog
        ref={dialogRef}
        className="sheet"
        data-side={side}
        data-size={size}
        data-fit={fit || undefined}
        data-stage={stage || undefined}
        aria-labelledby={titleId}
        // 시트 안에 시트가 열린 경우(업데이트 노트 전체 보기 안의 글 상세) 안쪽 dialog 의 close, cancel 이 React 나무를 타고 바깥 시트까지 올라와
        // Esc 한 번에 둘 다 닫혔다(2026-11-23 사용자). 이 시트의 일만 하고 위로 보내지 않는다
        onClose={(e) => {
          e.stopPropagation();
          // 마우스(닫기 단추, 막)로 닫았으면 브라우저가 여는 단추로 돌려준 초점을 푼다 — 돌려받은 초점에 고리가 그려져
          // "팝업 닫으면 전체보기 버튼에 테두리가 생김"(2026-11-23 사용자). Esc 로 닫은 키보드 사용자에게는 초점을 그대로 둔다
          if (!closedByKeyRef.current) requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur?.());
          closedByKeyRef.current = false;
          appliedRef.current = false;
          setSelfOpen(false);
          onOpenChange?.(false);
        }}
        // Esc 는 브라우저가 곧장 닫아 버린다 — 막고 우리 퇴장 모션을 태운다
        onCancel={(e) => {
          e.preventDefault();
          e.stopPropagation();
          closedByKeyRef.current = true;
          close();
        }}
      >
        <div
          ref={overlayRef}
          className="sheet__overlay"
          onPointerDown={(e) => {
            if (e.target !== e.currentTarget) return;
            beginDrag(e);
          }}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            // 열자마자 도착하는 유령 클릭은 버린다
            if (Date.now() - openedAtRef.current < GHOST_CLICK_BLOCK_MS) return;
            close();
          }}
        />

        {/* 포커스 링은 globals.css 의 .sheet__panel:focus-visible 가 뗀다 — 유틸리티 outline-none 으로는 못 덮는다 */}
        <div ref={panelRef} tabIndex={-1} className="sheet__panel">
          {/* 손잡이 — 바 옆 빈 자리까지 한 줄 전체가 끌리는 영역이다 */}
          <div className="sheet__grip-row shrink-0 pb-3 pt-3.5" onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
            <div className="sheet__grip" aria-hidden />
          </div>

          <div
            className={cn(
              "sheet__header flex shrink-0 justify-between gap-3 px-4",
              flatHeader ? "items-start pb-3 sm:pt-4" : "items-center border-b border-line pb-3 sm:py-3",
            )}
            onPointerDown={beginDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {/* 행동이 함께 서면 제목은 한 줄로 자른다 — 꺾이면 머리가 두 줄이 되어 본문을 먹는다. 전체 제목은 본문 첫 칸에 있다 */}
            <h2 id={titleId} className={cn("min-w-0 text-[15px] font-bold tracking-[-0.02em] text-ink", actions != null && "truncate")}>
              {titleSlot ?? title}
            </h2>
            {actions && <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>}
            <button
              type="button"
              onClick={close}
              // 좁은 화면에서는 손가락이 닿는 넓이가 곧 크기다(44px). 넓은 화면은 조밀한 36px 그대로 둔다
              className="press inline-flex size-11 shrink-0 items-center justify-center rounded-full text-mut outline-none hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ink sm:size-9"
            >
              <XIcon size={18} />
              <span className="sr-only">닫기</span>
            </button>
          </div>

          <div className={stage ? "flex min-h-0 flex-1 flex-col overflow-hidden" : cn("flex-1 overflow-y-auto overscroll-contain px-4 pb-5", flatHeader ? "pt-3" : "pt-1")}>{children}</div>
        </div>
      </dialog>
    </>
  );
}
