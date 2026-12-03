"use client";
// 새 글 폼의 이미지 고르기(기획서 v2.0 S-23, 목업 indreg 의 "대표 이미지"). 고르기만 하고 올리지는 않는다 —
// 이미지는 글 id 가 Blob 경로에 박혀야 올릴 수 있어서(lib/indie/schemas 주석) 폼이 글을 저장한 뒤 ./upload-images 로 올린다.
//
// 2026-12-03 두 번째 손질(사용자 "이미지 고르기는 여전히 못생기고, 이미지 로딩도 없고"):
// - 비어 있을 때는 폭을 다 쓰는 점선 판 하나다(큰 아이콘, 끌어다 놓기 안내, 형식과 장 수). 썸네일 크기의 작은 칸은 단추로 읽히지 않았다
// - 고른 뒤에는 갤러리다: 대표(첫 장)가 두 칸 너비로 크게, 나머지가 옆에 작게, 끝에 같은 크기의 "더하기" 칸.
//   대표가 따로 크면 "첫 장이 대표" 를 글로 길게 말하지 않아도 된다. 다른 장은 "대표로" 한 번이면 앞으로 온다 — 다시 고르지 않아도 된다
// - 읽어 들이기 표시: 브라우저 안 파일은 한두 프레임이면 읽혀 반짝이는 자리(.skeleton)가 보이기도 전에 끝났다.
//   새로 든 장마다 막대가 차오르고 막이 걷히며 이미지가 뜬다(globals.css 의 .thumb-cover, .thumb-bar, .thumb-img — 타이머 없이 CSS 지연)
// - 끌어다 놓는 동안 이미지 칸 전체가 받는 자리다. 색만 파랗게 물들고 문구는 그대로 둔다 — 문구를 바꾸면 자식 요소를 넘나들 때마다
//   dragleave 가 터져 글이 깜빡였다(2026-12-03 사용자). 칸 밖으로 나갈 때만 물을 뺀다
// - 한 장 고른 뒤에도 더하기 자리는 갤러리 아래 폭 전체의 점선 띠다. 썸네일 한 칸 크기는 끌어다 놓기에 좁았다(같은 날 사용자)
// - 형식을 적지 않는다: 브라우저가 열 수 있는 이미지는 무엇이든 받아 올리기 전에 굽는다(lib/shops/photo-resize).
//   열지 못하는 파일(크롬의 HEIC 등)은 썸네일 자리에서 바로 알린다 — 저장한 뒤 올리다 실패하면 늦다
// - 글 저장 뒤 올리는 동안(disabled)은 장마다 어두운 막과 스피너. 몇 장째인지는 제출 단추가 말한다(post-form 의 imagesSending)
// 움직임 줄이기 설정은 전역 킬스위치가 끈다(지연까지 0 으로, globals.css).
import { useEffect, useMemo, useRef, useState } from "react";
import { ImageIcon, PlusIcon, SpinnerIcon, XIcon } from "@/components/ui/icons";
import { ImageViewer } from "@/components/ui/image-viewer";
import { cn } from "@/lib/cn";
import { stagger } from "@/lib/motion";
import { INDIE_IMAGE_MAX } from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M } from "@/lib/indie/messages";

/** 칸 비율 — 카드 커버(460×215)와 같다. 대표 칸도 같은 비율로 두 칸 너비라 높이도 두 줄만큼 선다(뒤 장이 하나뿐이어도 대표가 납작해지지 않는다) */
const COVER_RATIO = "aspect-[460/215]";

function Thumb({ src, index, order, disabled, onRemove, onCover, onView }: { src: string; index: number; order: number; disabled?: boolean; onRemove: () => void; onCover: () => void; onView: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState(false);
  const cover = index === 0;
  const label = cover ? M.imageCover : `${M.imagesTitle} ${index + 1}`;
  return (
    <li className={cn("group relative animate-scale-in [animation-delay:var(--stagger)]", cover && "col-span-2 row-span-2")} style={stagger(order)}>
      <div className={cn("relative w-full overflow-hidden rounded-[var(--radius-md)] bg-surface-3 shadow-hair", COVER_RATIO)} aria-busy={!loaded || disabled}>
        {!loaded && <span className="skeleton absolute inset-0" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안 미리보기(blob: 주소)라 next/image 최적화가 닿지 않는다 */}
        <img src={src} alt={label} onLoad={() => setLoaded(true)} onError={() => setBroken(true)} className="thumb-img absolute inset-0 h-full w-full object-cover transition-transform duration-base group-hover:scale-[1.03]" />
        {/* 누르면 크게 본다(ui/image-viewer). 칸 전체가 단추 — 대표로, 지우기 단추는 그 위에 따로 앉는다 */}
        <button type="button" onClick={onView} aria-label={M.imageView(index + 1)} className="absolute inset-0 cursor-zoom-in focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none focus-visible:ring-inset" />
        {/* 읽어 들이기 — 막대가 차면 막이 걷힌다 */}
        <span className="thumb-cover absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-2" role="status" aria-label={M.imageLoading}>
          <SpinnerIcon size={cover ? 22 : 16} className="text-acc" aria-hidden />
          <span className="h-1 w-1/2 overflow-hidden rounded-full bg-line">
            <span className="thumb-bar block h-full rounded-full bg-acc" />
          </span>
        </span>
        {broken && <span className="absolute inset-0 flex items-center justify-center bg-danger-soft px-2 text-center text-[12px] font-semibold text-danger">{M.imageBroken}</span>}
        {cover && <span className="pointer-events-none absolute top-2 left-2 rounded-[var(--radius-badge)] bg-acc px-2 py-0.5 text-[11.5px] font-bold text-on-ink shadow-hair">{M.imageCover}</span>}
        {!cover && !disabled && (
          <button
            type="button"
            onClick={onCover}
            className="press absolute bottom-1.5 left-1.5 rounded-[var(--radius-badge)] bg-ink/70 px-2.5 py-1 text-[11.5px] font-semibold text-on-ink opacity-0 backdrop-blur transition-opacity duration-fast group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
          >
            {M.imageMakeCover}
          </button>
        )}
        {disabled && (
          <span className="absolute inset-0 flex animate-fade-in items-center justify-center gap-1.5 bg-ink/55 text-[12px] font-semibold text-on-ink">
            <SpinnerIcon size={16} aria-hidden />
            {M.imageSendingOne}
          </span>
        )}
      </div>
      {!disabled && (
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

export function IndieImagePicker({ files, onChange, disabled }: { files: File[]; onChange: (files: File[]) => void; disabled?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  // 미리보기 주소는 고른 파일이 바뀔 때만 새로 만들고, 바뀌면 옛 주소를 풀어 준다(안 풀면 고를 때마다 메모리에 쌓인다)
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  // 파일마다 "같이 고른 묶음 안 몇째" — 등장 어긋남에 쓴다
  const [batchOrder, setBatchOrder] = useState<ReadonlyMap<File, number>>(new Map());
  const room = INDIE_IMAGE_MAX - files.length;

  // 같은 파일을 또 고르면 건너뛴다(2026-12-03 사용자 "same key 오류"). 열쇠를 이름, 시각, 크기로 지었는데 같은 파일을 두 번 고르면
  // 열쇠가 겹쳐 React 가 칸을 잃었다. 같은 이미지를 두 장 올릴 까닭도 없다
  const fileKey = (f: File) => `${f.name}-${f.lastModified}-${f.size}`;
  function add(picked: File[]) {
    const have = new Set(files.map(fileKey));
    const images: File[] = [];
    for (const f of picked) {
      if (!f.type.startsWith("image/") || have.has(fileKey(f)) || images.length >= room) continue;
      have.add(fileKey(f));
      images.push(f);
    }
    if (images.length === 0) return;
    setBatchOrder((cur) => new Map([...cur, ...images.map((f, i) => [f, i] as const)]));
    onChange([...files, ...images]);
  }

  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      if (!dragging) setDragging(true);
    },
    // 안쪽 요소로 넘어갈 때도 dragleave 가 온다 — 칸 밖으로 나갈 때만 끈다
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      add(Array.from(e.dataTransfer.files));
    },
  };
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
  const zone = (big: boolean) =>
    cn(
      "press group flex cursor-pointer items-center justify-center rounded-[var(--radius-md)] border-2 border-dashed text-center transition-colors duration-fast has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink",
      big ? "flex-col gap-1.5 px-4 py-8" : "min-h-16 flex-wrap gap-x-3 gap-y-1 px-4 py-3",
      dragging ? "border-acc bg-acc-soft" : "border-line-strong bg-surface-2/60 hover:border-acc hover:bg-acc-soft",
    );

  return (
    <div className="flex flex-col gap-1.5" {...(disabled ? {} : dropProps)}>
      <span className="text-[12.5px] font-medium text-mut">{M.imagesTitle}</span>
      {files.length === 0 ? (
        <label className={zone(true)}>
          <span className={cn("flex size-12 items-center justify-center rounded-full bg-surface text-acc shadow-hair transition-transform duration-base group-hover:-translate-y-0.5", dragging && "-translate-y-0.5 scale-110")}>
            <ImageIcon size={22} aria-hidden />
          </span>
          <span className="mt-1 text-[14px] font-bold text-ink">{M.imageDrop}</span>
          <span className="text-[12px] text-dim">{M.imageDropHint(INDIE_IMAGE_MAX)}</span>
          {fileInput}
        </label>
      ) : (
        <>
          <p className="text-[12.5px] text-dim">{M.imagesLead}</p>
          <ul className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
            {files.map((f, i) => (
              <Thumb
                key={fileKey(f)}
                src={previews[i]}
                index={i}
                order={batchOrder.get(f) ?? 0}
                disabled={disabled}
                onRemove={() => onChange(files.filter((_, j) => j !== i))}
                onCover={() => onChange([f, ...files.filter((_, j) => j !== i)])}
                onView={() => setViewing(i)}
              />
            ))}
          </ul>
          {room > 0 && !disabled && (
            <label className={cn(zone(false), "mt-1")}>
              <span className="flex items-center gap-1.5 text-[13.5px] font-bold text-acc">
                <PlusIcon size={16} className={cn("transition-transform duration-base", dragging && "scale-125")} aria-hidden />
                {M.imageMore}
              </span>
              <span className="text-[12px] text-dim">{M.imageDrop}</span>
              <span className="text-[12px] font-semibold tabular-nums text-mut">{M.imageCount(files.length, INDIE_IMAGE_MAX)}</span>
              {fileInput}
            </label>
          )}
        </>
      )}
      <ImageViewer
        images={previews.map((src, i) => ({ src, alt: i === 0 ? M.imageCover : `${M.imagesTitle} ${i + 1}` }))}
        index={viewing}
        onIndex={setViewing}
        onClose={() => setViewing(null)}
        messages={M.imageViewer}
      />
    </div>
  );
}
