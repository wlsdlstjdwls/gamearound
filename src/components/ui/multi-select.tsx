"use client";
// 여러 개를 고르는 셀렉트 박스 — 내 게임 등록의 플랫폼, 장르(2026-12-15 사용자 "플랫폼, 장르는 일단 셀렉 박스로 고를 수 있게 해줘").
// 칩 줄은 장르 스무 개 남짓이 서너 줄을 먹었다. 칸 하나에 고른 이름을 쉼표로 적고, 누르면 체크 목록이 펼쳐진다.
//
// 생김새는 한 개 고르는 셀렉트(ui/select 의 sm)와 같다: 36px 칸, 4px 모서리, 펼침 그림.
// 하나 고르는 셀렉트와 달리 목록은 고를 때마다 닫히지 않는다 — 여러 개를 연달아 고르는 자리다. 바깥을 누르거나 Esc 로 닫는다.
// 고른 값은 name 으로 감춘 input 여러 개에 실린다(서버 액션이 FormData.getAll 로 읽는다).
// 목록은 칸 아래에 바로 붙인다(띄우지 않는다) — 폼 한가운데라 잘릴 상자가 없고, ui/select 의 자리 재기까지 옮길 까닭이 없다.
import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { Clamp } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";

/** 목록 최대 높이 — 장르처럼 긴 목록은 이 안에서 굴린다(ui/select 의 LIST_MAX_H 와 같은 생각) */
const LIST_MAX_H = 288;

export function MultiSelect({
  name,
  label,
  placeholder,
  options,
  values,
  onToggle,
  className,
}: {
  name: string;
  /** 낭독기 이름. 화면의 이름표는 바깥(FormChipRow)이 그린다 */
  label: string;
  /** 아무것도 고르지 않았을 때 칸에 서는 흐린 글자 */
  placeholder: string;
  options: readonly { value: string; label: string }[];
  values: ReadonlySet<string>;
  onToggle: (value: string) => void;
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const picked = options.filter((o) => values.has(o.value));

  // 바깥을 누르면 닫는다 — mousedown, touchstart 로 듣는다(ui/select 와 같은 이유)
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (open) {
        // 시트(<dialog>) 안이면 시트까지 닫히지 않게 여기서 멈춘다(ui/select 와 같은 이유)
        e.preventDefault();
        e.stopPropagation();
      }
      setOpen(false);
      return;
    }
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Tab") {
      setOpen(false);
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const o = options[active];
      if (o) onToggle(o.value);
      return;
    }
    const move = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (move !== 0) {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, Math.max(0, i + move)));
    }
  };

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      {picked.map((o) => (
        <input key={o.value} type="hidden" name={name} value={o.value} />
      ))}
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={picked.length > 0 ? `${label}: ${picked.map((o) => o.label).join(", ")}` : label}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onKeyDown}
        className={cn(
          "tap-inset press flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] border bg-surface px-2.5 text-left text-[13.5px] transition-[border-color,color,box-shadow] duration-base",
          open ? "border-acc text-ink shadow-[0_0_0_3px_var(--acc-glow)]" : "border-line-strong text-ink-2 hover:border-acc hover:text-ink",
        )}
      >
        <span className="flex min-w-0 flex-1 font-medium">
          {picked.length > 0 ? <Clamp className="min-w-0">{picked.map((o) => o.label).join(", ")}</Clamp> : <span className="text-dim">{placeholder}</span>}
        </span>
        <svg aria-hidden viewBox="0 0 10 6" className={cn("w-2.5 shrink-0 transition-transform duration-base", open && "rotate-180 text-acc")}>
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-multiselectable
          aria-label={label}
          style={{ maxHeight: LIST_MAX_H }}
          className="animate-scale-in absolute left-0 right-0 top-full z-50 mt-1 origin-top overflow-y-auto overscroll-contain rounded-[var(--radius-md)] bg-surface p-1 shadow-3 ring-1 ring-line"
        >
          {options.map((o, i) => {
            const on = values.has(o.value);
            return (
              <li key={o.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  data-active={i === active}
                  tabIndex={-1}
                  onMouseEnter={() => setActive(i)}
                  // 누른 뒤에도 초점은 칸에 둔다 — 키보드로 이어 고를 수 있고, 목록이 닫히지 않는다
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setActive(i);
                    onToggle(o.value);
                    buttonRef.current?.focus();
                  }}
                  className={cn(
                    "tap flex w-full items-center gap-2 rounded-[var(--radius-inset)] px-2 py-1.5 text-left text-[13.5px] transition-colors duration-fast",
                    on ? "font-semibold text-ink" : "text-ink-2",
                    i === active && "bg-surface-2",
                  )}
                >
                  {/* 네모 체크 — 여러 개 고르는 목록임을 모양으로 말한다(한 개 고르는 셀렉트는 끝에 체크 하나다) */}
                  <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center rounded-[3px] border", on ? "border-ink bg-ink text-on-ink" : "border-line-strong bg-surface")}>
                    {on && <CheckIcon size={11} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
