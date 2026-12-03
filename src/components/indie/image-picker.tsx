"use client";
// 새 글 폼의 이미지 고르기(기획서 v2.0 S-23, 목업 indreg 의 "대표 이미지"). 고르기만 하고 올리지는 않는다 —
// 이미지는 글 id 가 Blob 경로에 박혀야 올릴 수 있어서(lib/indie/schemas 주석) 폼이 글을 저장한 뒤 ./upload-images 로 올린다.
// 고친 화면의 이미지 칸(./image-manager)과 같은 크기, 같은 "첫 장이 대표" 규칙으로 보여 준다 — 올린 뒤 그 칸에서 같은 순서로 다시 만난다.
//
// 2026-12-03(사용자 "이미지 고르기 버튼도 안 예쁘고, 모션도 없고, 이미지 로딩도 안 보인다"):
// - 고르기 칸은 회색 글자 버튼이 아니라 이미지 한 장 크기의 점선 빈자리다. 아이콘, 글, 남은 장 수가 들고, 파일을 끌어다 놓을 수 있다
// - 고른 이미지는 하나씩 떠오른다(scale-in + stagger). 같이 고른 묶음 안에서만 어긋나게 한다 — 목록 순번으로 늦추면 뒤에 더한 장일수록 이유 없이 늦게 뜬다
// - 큰 이미지는 읽는 데 시간이 걸려 빈칸이 먼저 보였다. 다 읽을 때까지 반짝이는 자리(.skeleton)를 깔고, 읽으면 스르륵 뜬다
// - 글을 저장한 뒤 이미지를 올리는 동안(disabled)은 장마다 어두운 막과 스피너를 얹는다. 몇 장째인지는 제출 단추가 말한다(post-form 의 imagesSending)
// 움직임 줄이기 설정은 전역 킬스위치(globals.css)가 끈다.
import { useEffect, useMemo, useRef, useState } from "react";
import { ImageIcon, SpinnerIcon, XIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { stagger } from "@/lib/motion";
import { INDIE_IMAGE_MAX } from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M } from "@/lib/indie/messages";

/** 작은 이미지 한 칸 — image-manager 와 같은 크기(카드 커버 가로 비율) */
const THUMB_W = 160;
const THUMB_H = Math.round((THUMB_W * 215) / 460);

function Thumb({ file, src, index, order, disabled, onRemove }: { file: File; src: string; index: number; order: number; disabled?: boolean; onRemove: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const label = index === 0 ? M.imageCover : `${M.imagesTitle} ${index + 1}`;
  return (
    <li className="animate-scale-in [animation-delay:var(--stagger)]" style={{ ...stagger(order), width: THUMB_W }} title={file.name}>
      <div className="relative overflow-hidden rounded-[var(--radius-sm)] shadow-hair" style={{ width: THUMB_W, height: THUMB_H }} aria-busy={!loaded || disabled}>
        {!loaded && <span className="skeleton absolute inset-0" aria-label={M.imageLoading} role="img" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안 미리보기(blob: 주소)라 next/image 최적화가 닿지 않는다 */}
        <img src={src} alt={label} onLoad={() => setLoaded(true)} className={cn("h-full w-full object-cover", loaded ? "animate-fade-in" : "opacity-0")} />
        {index === 0 && loaded && <span className="absolute top-1.5 left-1.5 rounded-full bg-acc px-2 py-0.5 text-[11px] font-bold text-white shadow-hair">{M.imageCover}</span>}
        {disabled && (
          <span className="absolute inset-0 flex animate-fade-in items-center justify-center gap-1.5 bg-ink/55 text-[12px] font-semibold text-white">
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
          // 누르는 영역은 44px(AGENTS 6장), 보이는 동그라미는 이미지를 덜 가리게 작게. 칸 모서리에 걸친다
          className="press absolute -mt-[calc(var(--thumb-h)+1rem)] ml-[calc(var(--thumb-w)-1.75rem)] flex h-11 w-11 items-center justify-center"
          style={{ "--thumb-h": `${THUMB_H}px`, "--thumb-w": `${THUMB_W}px` } as React.CSSProperties}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line-strong bg-bg text-ink shadow-hair">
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
  // 미리보기 주소는 고른 파일이 바뀔 때만 새로 만들고, 바뀌면 옛 주소를 풀어 준다(안 풀면 고를 때마다 메모리에 쌓인다)
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  // 파일마다 "같이 고른 묶음 안 몇째" — 등장 어긋남에 쓴다
  const [batchOrder, setBatchOrder] = useState<ReadonlyMap<File, number>>(new Map());
  const room = INDIE_IMAGE_MAX - files.length;

  function add(picked: File[]) {
    const images = picked.filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (images.length === 0) return;
    setBatchOrder((cur) => new Map([...cur, ...images.map((f, i) => [f, i] as const)]));
    onChange([...files, ...images]);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12.5px] font-medium text-mut">{M.imagesTitle}</span>
      <p className="text-[12.5px] leading-[1.6] text-dim">{M.imagesLead}</p>
      <ul className="relative flex flex-wrap gap-3 pt-1">
        {files.map((f, i) => (
          <Thumb
            key={`${f.name}-${f.lastModified}-${f.size}`}
            file={f}
            src={previews[i]}
            index={i}
            order={batchOrder.get(f) ?? 0}
            disabled={disabled}
            onRemove={() => onChange(files.filter((_, j) => j !== i))}
          />
        ))}
        {room > 0 && !disabled && (
          <li>
            <label
              className={cn(
                "press group flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-dashed text-center transition-colors duration-fast has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink",
                dragging ? "border-acc bg-acc-soft" : "border-line-strong bg-surface hover:border-acc hover:bg-acc-soft",
              )}
              style={{ width: THUMB_W, height: THUMB_H }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                add(Array.from(e.dataTransfer.files));
              }}
            >
              <span className={cn("flex size-7 items-center justify-center rounded-full bg-acc-soft text-acc transition-transform duration-fast group-hover:scale-110", dragging && "scale-110")}>
                <ImageIcon size={16} aria-hidden />
              </span>
              <span className="text-[13px] font-bold text-acc">{M.imagePick}</span>
              <span className="text-[11px] text-dim">
                {M.imageDrop} | {M.imageCount(files.length, INDIE_IMAGE_MAX)}
              </span>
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
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}
