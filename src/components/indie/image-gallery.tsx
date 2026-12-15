"use client";
// 인디 게임 이미지 갤러리 — 내 게임 등록 폼의 이미지 고르기(./image-picker)와 고치기 화면의 이미지 칸(./image-manager)이 같이 쓴다.
// 둘은 데이터가 다르다(등록은 아직 안 올린 File, 고치기는 이미 올린 주소). 보이는 모양과 손놀림은 하나여야 해서 화면 부분만 여기로 뺐다
// (2026-12-03 사용자 "내 게임 관리의 다음에 할 일 폼들도 내 게임 등록 화면처럼, 이미지도").
//
// 모양의 이유는 내 게임 등록에서 사용자 점검을 거치며 정해졌다(같은 날 커밋들):
// - 비어 있을 때는 폭을 다 쓰는 점선 판 하나(큰 아이콘, 끌어다 놓기 안내). 고른 뒤에는 모든 장이 같은 크기로 두 줄씩 선다
// - 어느 장이 대표인지는 첫 장의 "대표" 꼬리표가 말한다. 다른 장은 "대표로" 한 번이면 앞으로 온다. 누르면 크게 본다(ui/image-viewer)
// - 끌어다 놓는 동안 갤러리 전체가 받는 자리다(ui/file-drop). 한 장 이상이면 더하기 자리는 아래 폭 전체의 점선 띠다
// - 새로 든 장(fresh)은 막대가 차오르고 막이 걷히며 뜬다(globals.css 의 .thumb-cover, .thumb-bar, .thumb-img — 타이머 없이 CSS 지연).
//   브라우저 안 파일은 한두 프레임이면 읽혀 반짝이는 자리가 보이기도 전에 끝났기 때문이다. 이미 올린 장은 막 없이 반짝이는 자리 위에 바로 뜬다 —
//   화면을 열 때마다 가짜 막대를 보일 까닭이 없다
// - 올리는 중인 장(busy)은 어두운 막과 스피너. 그동안(locked)은 지우기, 대표로, 더하기를 막는다
// 움직임 줄이기 설정은 전역 킬스위치가 끈다(globals.css).
import { useRef, useState } from "react";
import { ImageIcon, PlusIcon, SpinnerIcon, XIcon } from "@/components/ui/icons";
import { ImageViewer } from "@/components/ui/image-viewer";
import { dropZoneClass, useFileDrop } from "@/components/ui/file-drop";
import { cn } from "@/lib/cn";
import { Spinner } from "@/components/ui/loader";
import { stagger } from "@/lib/motion";
import { INDIE_IMAGE_MAX } from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M } from "@/lib/indie/messages";

/** 칸 비율 — 카드 커버(460×215)와 같다. "대표로" 골랐을 때 목록 카드에서 어떻게 잘릴지 그대로 보인다 */
const COVER_RATIO = "aspect-[460/215]";

export type GalleryItem = {
  key: string | number;
  src: string;
  /** 같이 든 묶음 안 몇째 — 등장 어긋남(stagger)에 쓴다 */
  order: number;
  /** 방금 고른 장 — 읽어 들이기 막대를 보인다 */
  fresh: boolean;
  /** 올리는 중 */
  busy: boolean;
};

function Tile({ item, index, locked, onRemove, onCover, onView }: { item: GalleryItem; index: number; locked: boolean; onRemove: () => void; onCover: () => void; onView: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState(false);
  const cover = index === 0;
  const label = cover ? M.imageCover : `${M.imagesTitle} ${index + 1}`;
  const still = locked || item.busy;
  return (
    <li className="group relative animate-scale-in [animation-delay:var(--stagger)]" style={stagger(item.order)}>
      <div className={cn("relative w-full overflow-hidden rounded-[var(--radius-md)] bg-surface-3 shadow-hair", COVER_RATIO)} aria-busy={!loaded || item.busy}>
        {/* 사진 자리라 문구 없이 동그라미만(components/ui/loader) */}
        {!loaded && (
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element -- 고른 파일(blob:)과 올린 주소를 한 칸에 그린다. blob: 은 next/image 최적화가 닿지 않는다 */}
        <img
          src={item.src}
          alt={label}
          onLoad={() => setLoaded(true)}
          onError={() => setBroken(true)}
          className={cn("absolute inset-0 h-full w-full object-cover transition-transform duration-base group-hover:scale-[1.03]", item.fresh && "thumb-img")}
        />
        <button type="button" onClick={onView} aria-label={M.imageView(index + 1)} className="absolute inset-0 cursor-zoom-in focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none focus-visible:ring-inset" />
        {item.fresh && (
          <span className="thumb-cover absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-2" role="status" aria-label={M.imageLoading}>
            <SpinnerIcon size={cover ? 22 : 16} className="text-acc" aria-hidden />
            <span className="h-1 w-1/2 overflow-hidden rounded-full bg-line">
              <span className="thumb-bar block h-full rounded-full bg-acc" />
            </span>
          </span>
        )}
        {broken && <span className="absolute inset-0 flex items-center justify-center bg-danger-soft px-2 text-center text-[12px] font-semibold text-danger">{M.imageBroken}</span>}
        {cover && <span className="pointer-events-none absolute top-2 left-2 rounded-[var(--radius-badge)] bg-acc px-2 py-0.5 text-[11.5px] font-bold text-on-ink shadow-hair">{M.imageCover}</span>}
        {!cover && !still && (
          <button
            type="button"
            onClick={onCover}
            className="press absolute bottom-1.5 left-1.5 rounded-[var(--radius-badge)] bg-ink/70 px-2.5 py-1 text-[11.5px] font-semibold text-on-ink opacity-0 backdrop-blur transition-opacity duration-fast group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
          >
            {M.imageMakeCover}
          </button>
        )}
        {item.busy && (
          <span className="absolute inset-0 flex animate-fade-in items-center justify-center gap-1.5 bg-ink/55 text-[12px] font-semibold text-on-ink">
            <SpinnerIcon size={16} aria-hidden />
            {M.imageSendingOne}
          </span>
        )}
      </div>
      {!still && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${M.imageRemove} ${index + 1}`}
          // 누르는 영역은 44px(AGENTS 6장), 보이는 동그라미는 이미지를 덜 가리게 작게. 칸 모서리 안쪽에 앉는다
          className="press absolute -top-1 -right-1 flex h-11 w-11 items-center justify-center"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-on-ink backdrop-blur transition-colors duration-fast hover:bg-danger">
            <XIcon size={14} aria-hidden />
          </span>
        </button>
      )}
    </li>
  );
}

export function ImageGallery({
  items,
  onAdd,
  onRemove,
  onCover,
  locked = false,
  label = M.imagesTitle,
  max = INDIE_IMAGE_MAX,
}: {
  items: GalleryItem[];
  /** 이미지 파일만, 남은 자리만큼 잘라 넘긴다. overflow: 자리보다 많이 골랐다 */
  onAdd: (files: File[], overflow: boolean) => void;
  onRemove: (index: number) => void;
  onCover: (index: number) => void;
  locked?: boolean;
  /** 이름표 줄 왼쪽 글자. 바깥 머리가 이미 "이미지" 라고 말하면 null 로 걷는다 */
  label?: string | null;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const room = max - items.length;
  const accepts = !locked && room > 0;

  function add(picked: File[]) {
    const images = picked.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return;
    onAdd(images.slice(0, Math.max(room, 0)), images.length > room);
  }
  const { dragging, dropProps } = useFileDrop(add, accepts);

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      multiple
      className="sr-only"
      onChange={(e) => {
        add(Array.from(e.currentTarget.files ?? []));
        if (inputRef.current) inputRef.current.value = "";
      }}
    />
  );

  return (
    <div className="flex flex-col gap-1.5" {...dropProps}>
      {/* 이름표 줄 오른쪽에 비율 안내(2026-12-03 사용자 "이미지 타이틀 옆이나 맨 오른쪽에, | 쓰지 말고 자연스럽게") */}
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        {label && <span className="text-[12.5px] font-medium text-mut">{label}</span>}
        <span className="text-[12px] text-dim">{M.imageDropHint}</span>
      </span>
      {items.length === 0 ? (
        <label className={dropZoneClass({ big: true, dragging })}>
          <span className={cn("flex size-12 items-center justify-center rounded-full bg-surface text-acc shadow-hair transition-transform duration-base group-hover:-translate-y-0.5", dragging && "-translate-y-0.5 scale-110")}>
            <ImageIcon size={22} aria-hidden />
          </span>
          <span className="mt-1 text-[14px] font-bold text-ink">{M.imageDrop}</span>
          {fileInput}
        </label>
      ) : (
        <>
          <ul className="grid gap-2.5 pt-1 sm:grid-cols-2">
            {items.map((item, i) => (
              <Tile key={item.key} item={item} index={i} locked={locked} onRemove={() => onRemove(i)} onCover={() => onCover(i)} onView={() => setViewing(i)} />
            ))}
          </ul>
          {accepts && (
            <label className={dropZoneClass({ big: false, dragging, className: "mt-1" })}>
              <span className="flex items-center gap-1.5 text-[13.5px] font-bold text-acc">
                <PlusIcon size={16} className={cn("transition-transform duration-base", dragging && "scale-125")} aria-hidden />
                {M.imageMore}
              </span>
              <span className="text-[12px] text-dim">{M.imageDrop}</span>
              <span className="text-[12px] font-semibold tabular-nums text-mut">{M.imageCount(items.length, max)}</span>
              {fileInput}
            </label>
          )}
        </>
      )}
      <ImageViewer
        images={items.map((it, i) => ({ src: it.src, alt: i === 0 ? M.imageCover : `${M.imagesTitle} ${i + 1}` }))}
        index={viewing}
        onIndex={setViewing}
        onClose={() => setViewing(null)}
        messages={M.imageViewer}
      />
    </div>
  );
}
