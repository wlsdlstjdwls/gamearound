"use client";
// 이미지 크게 보기 — 썸네일을 누르면 화면 가운데에 원래 비율로 띄운다(2026-12-03 사용자 "이미지 누르면 확대도 되서 보이면 좋겠는데").
// <dialog> + showModal() 을 쓴다(ui/confirm-dialog, ui/sheet 와 같은 판단): 포커스 가두기, 뒤 화면 비활성화, Esc 닫기를 브라우저가 한다.
// 여러 장이면 좌우 단추와 방향키로 넘긴다. 막(바깥)을 누르면 닫힌다. 화면에 화살표 글자를 쓰지 않는 규칙(AGENTS 4장) 때문에 넘기기는 아이콘이다.
// 등장은 scale-in(globals.css), 움직임 줄이기 설정은 전역 킬스위치가 끈다.
import { useEffect, useRef } from "react";
import { ChevronLeftIcon, XIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export type ImageViewerMessages = { close: string; prev: string; next: string; counter: (n: number, total: number) => string };

const NAV_BUTTON = "press absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-ink/60 text-on-ink backdrop-blur transition-colors duration-fast hover:bg-ink/80 focus-visible:ring-2 focus-visible:ring-on-ink focus-visible:outline-none";

export function ImageViewer({
  images,
  index,
  onIndex,
  onClose,
  messages: m,
}: {
  images: readonly { src: string; alt: string }[];
  /** 띄울 장. null 이면 닫힌다 */
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  messages: ImageViewerMessages;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null && images[index] !== undefined;
  const total = images.length;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  const go = (step: number) => index !== null && total > 1 && onIndex((index + step + total) % total);
  const shown = open ? images[index] : null;

  return (
    <dialog
      ref={ref}
      aria-label={shown?.alt}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      // 넓은 화면은 문서 전체가 zoom 1.1 이라 100vw, 100dvh 가 화면보다 1.1배 컸다(globals.css 의 --page-zoom). 화면 단위를 그 배율로 나눈다
      className="m-0 h-[calc(100dvh/var(--page-zoom))] max-h-none w-[calc(100vw/var(--page-zoom))] max-w-none bg-transparent p-0 backdrop:bg-ink/85 backdrop:backdrop-blur-sm"
    >
      {shown && (
        <div className="pointer-events-none flex h-full w-full items-center justify-center p-4 sm:p-12">
          {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안 미리보기(blob:) 와 이미 올린 주소를 같이 받는다. 원래 크기로 보여 주는 자리라 최적화 변환을 안 거친다 */}
          <img key={shown.src} src={shown.src} alt={shown.alt} className="pointer-events-auto max-h-full max-w-full animate-scale-in rounded-[var(--radius-sm)] object-contain shadow-3" />
        </div>
      )}
      <button type="button" onClick={onClose} aria-label={m.close} className={cn(NAV_BUTTON, "top-4 right-4 translate-y-0")}>
        <XIcon size={18} aria-hidden />
      </button>
      {total > 1 && index !== null && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label={m.prev} className={cn(NAV_BUTTON, "left-3 sm:left-5")}>
            <ChevronLeftIcon size={20} aria-hidden />
          </button>
          <button type="button" onClick={() => go(1)} aria-label={m.next} className={cn(NAV_BUTTON, "right-3 sm:right-5")}>
            <ChevronLeftIcon size={20} className="rotate-180" aria-hidden />
          </button>
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-ink/60 px-3 py-1 text-[12.5px] font-semibold tabular-nums text-on-ink backdrop-blur">{m.counter(index + 1, total)}</span>
        </>
      )}
    </dialog>
  );
}
