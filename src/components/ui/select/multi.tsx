"use client";
// 여러 값을 고르는 드롭다운(2026-12-29 사용자 "장르나 기기는 여러개 선택이 안되네"). 목록 필터의 장르, 플랫폼이 쓴다.
//
// 하나를 고르는 ./core 와 따로 둔 이유: 동작이 반대다 — 저쪽은 고르면 닫히고 값이 하나로 바뀌지만, 여기는 골라도 열려 있고
// 줄마다 켜고 끈다. 한 부품에 갈래로 넣으면 키보드, 낭독기 속성(aria-multiselectable), 닫힘 규칙이 줄마다 if 로 갈린다.
// 겉모습(칸, 띄운 목록의 자리 재기, 바깥 누름)은 ./core 와 같은 수법이다. 목록을 body 로 띄우는 이유도 같다(./core 머리 주석).
//
// 고른 상태를 이 부품이 쥐지 않는다. 줄마다 "누르면 갈 주소" 를 받고, 켜짐은 부르는 쪽이 준 값을 그대로 그린다 —
// 목록 필터는 누른 순간 조건을 먼저 바꿔 다시 그려 주므로(game-filters/optimistic) 여기서 따로 낙관 상태를 두면 둘이 어긋난다.
// 색은 먹색만 쓴다(같은 날 사용자 "색상만 빼면 좋겠다") — 켠 줄은 채운 네모와 굵은 글자다.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CheckIcon } from "@/components/ui/icons";
import { Clamp } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { unzoom } from "@/lib/page-zoom";

export interface MultiSelectOption {
  value: string;
  label: string;
  checked: boolean;
  /** 누르면 갈 주소 — 이 값을 켜거나 끈 조건 */
  href: string;
}

/** 열린 목록의 최대 높이(px), 칸과 목록 사이 틈(px). ./core 와 같은 값이다 — 옆에 선 정렬 드롭다운과 같은 크기로 열려야 한다 */
const LIST_MAX_H = 300;
const LIST_GAP = 6;
/** 목록의 최소 폭(px). 칸이 "장르" 두 글자 폭이라 칸 폭을 따르면 목록이 글자 폭으로 쪼그라든다 */
const LIST_MIN_W = 180;

type Place = { left: number; top?: number; bottom?: number };

export function MultiSelect({
  label,
  display,
  picked,
  options,
  clear,
  onNavigate,
  className,
}: {
  /** 낭독기가 읽을 칸 이름(장르, 플랫폼) */
  label: string;
  /** 칸에 보일 글자 — 고른 값의 요약. 부르는 쪽이 만든다(안 고름: "장르", 하나: "액션", 여럿: "액션 외 2개") */
  display: string;
  /** 하나라도 골랐다 — 칸 글자를 굵은 먹색으로 세운다 */
  picked: boolean;
  options: MultiSelectOption[];
  /** 맨 윗줄 "전체 ~". 누르면 고른 것을 다 푼다 */
  clear: { label: string; href: string };
  /** 주소로 가는 일을 대신 맡을 함수(game-filters/optimistic 의 navigate). 없으면 그냥 간다 */
  onNavigate?: (href: string) => void;
  className?: string;
}) {
  const id = useId();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // 키보드로 훑는 줄. 0 은 "전체" 줄, 1 부터 options
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const rowCount = options.length + 1;

  useLayoutEffect(() => {
    const button = buttonRef.current;
    if (!open || !button) return;
    const measure = (e?: Event) => {
      if (e && listRef.current?.contains(e.target as Node)) return;
      const r = button.getBoundingClientRect();
      const below = window.innerHeight - r.bottom;
      const up = below < LIST_MAX_H && r.top > below;
      // 오른쪽 끝에서 목록이 화면 밖으로 나가지 않게 왼쪽 자리를 당긴다
      const left = Math.max(LIST_GAP, Math.min(r.left, window.innerWidth - LIST_MIN_W - LIST_GAP));
      const next: Place = up ? { left, bottom: window.innerHeight - r.top + LIST_GAP } : { left, top: r.bottom + LIST_GAP };
      setPlace((prev) => (prev && prev.left === next.left && prev.top === next.top && prev.bottom === next.bottom ? prev : next));
    };
    measure();
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("resize", measure);
      setPlace(null);
    };
  }, [open]);

  // 바깥을 누르면 닫는다(mousedown, touchstart — ./core 와 같은 이유)
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !listRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [open]);

  // 키보드로 옮긴 줄만 보이는 곳으로 끌어온다 — 마우스가 지나간 줄까지 끌어오면 손으로 굴리는 스크롤과 싸운다
  const keyMoved = useRef(false);
  useEffect(() => {
    if (!open || !keyMoved.current) return;
    keyMoved.current = false;
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, activeIdx]);

  const go = (href: string) => {
    if (onNavigate) onNavigate(href);
    else router.push(href, { scroll: false });
  };
  /** 줄을 누른다. 골라도 닫지 않는다 — 여러 개를 이어서 고르는 자리다. "전체" 는 할 일이 끝난 것이라 닫는다 */
  const pick = (i: number) => {
    if (i === 0) {
      if (picked) go(clear.href);
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    go(options[i - 1].href);
  };

  const move = (to: number) => {
    keyMoved.current = true;
    setActiveIdx(Math.max(0, Math.min(rowCount - 1, to)));
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx(0);
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(activeIdx + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(activeIdx - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      move(0);
    } else if (e.key === "End") {
      e.preventDefault();
      move(rowCount - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(activeIdx);
    }
  };

  const row = (i: number, text: string, on: boolean) => (
    <li key={i === 0 ? "__all__" : options[i - 1].value}>
      <button
        type="button"
        role="option"
        aria-selected={on}
        data-active={i === activeIdx}
        // 칸에서 초점을 가져가지 않는다 — 키보드는 칸이 계속 받는다
        tabIndex={-1}
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={() => setActiveIdx(i)}
        onClick={() => pick(i)}
        className={cn(
          "tap flex w-full items-center gap-2.5 rounded-[var(--radius-inset)] px-2.5 py-2 text-left text-[14px] transition-colors duration-fast",
          on ? "font-semibold text-ink" : "text-ink-2",
          i === activeIdx && "bg-surface-2 text-ink",
        )}
      >
        <span aria-hidden className={cn("flex size-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] transition-colors duration-fast", on ? "border-ink bg-ink text-on-ink" : "border-line-strong bg-surface")}>
          <CheckIcon size={11} className={on ? "opacity-100" : "opacity-0"} />
        </span>
        <span className="min-w-0 flex-1 truncate">{text}</span>
      </button>
    </li>
  );

  const list = (
    <ul
      ref={listRef}
      role="listbox"
      aria-multiselectable="true"
      aria-labelledby={`${id}-label`}
      tabIndex={-1}
      style={place ? { position: "fixed", left: unzoom(place.left), top: place.top === undefined ? undefined : unzoom(place.top), bottom: place.bottom === undefined ? undefined : unzoom(place.bottom), minWidth: LIST_MIN_W, maxHeight: LIST_MAX_H } : undefined}
      className={cn("animate-scale-in z-50 overflow-y-auto overscroll-contain rounded-[var(--radius-md)] bg-surface p-1.5 shadow-3 ring-1 ring-line", place?.bottom !== undefined ? "origin-bottom" : "origin-top")}
    >
      {row(0, clear.label, !picked)}
      {options.map((o, i) => row(i + 1, o.label, o.checked))}
    </ul>
  );

  return (
    <div ref={rootRef} className={cn("relative flex flex-col", className)}>
      <span id={`${id}-label`} className="sr-only">
        {label}
      </span>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => {
          setActiveIdx(0);
          setOpen((v) => !v);
        }}
        onKeyDown={onKeyDown}
        className={cn(
          "press tap-inset flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] border bg-surface px-2.5 text-left text-[13.5px] transition-[border-color,color] duration-base",
          open ? "border-ink text-ink" : "border-transparent shadow-hair hover:text-ink",
          picked ? "font-bold text-ink" : cn("font-medium", !open && "text-ink-2"),
        )}
      >
        <span id={`${id}-value`} className="flex min-w-0 flex-1">
          <Clamp className="min-w-0">{display}</Clamp>
        </span>
        <svg aria-hidden viewBox="0 0 10 6" className={cn("w-2.5 shrink-0 transition-transform duration-base", open && "rotate-180", !picked && !open && "text-dim")}>
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && place && createPortal(list, document.body)}
    </div>
  );
}
