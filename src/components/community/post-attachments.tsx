"use client";
// 글쓰기 첨부파일 — 본문 에디터 아래 파일 목록과 "파일 첨부" 단추. 툴바에 클립을 따로 두지 않았다 — 입구가 둘이면
// 올리는 중 표시가 한쪽에만 서고, 첨부는 본문 속 자리가 없는 것이라 본문 꾸미기 단추 줄과 섞일 까닭이 없다.
// 고르는 순간 하나씩 올리고, 다 올라간 파일만 목록에 선다. 등록 때 폼이 목록을 본문 끝 묶음으로 붙인다(post-media 의 attachmentsHtml).
// 목록에서 뺀 파일은 저장소에 남는다 — 글에 안 실리면 아무도 주소를 모른다(정리는 lib/community/media 머리 주석).
// 2026-12-03(사용자 "내 게임 등록 화면처럼, 이벤트들도"): 첨부 칸 전체가 끌어다 놓는 자리다. 받는 자리 모양과 손놀림은 인디 이미지 갤러리와
// 같은 한 벌(ui/file-drop) — 끌어다 놓는 동안 색만 바뀌고 문구는 그대로다. 단추는 점선 띠가 되어 "누르거나 끌어다 놓기" 를 함께 말한다.
// 2026-12-03 사용자 "파일첨부에 왜 드래그앤드랍 안 됨, 영역도 좁다": 받는 자리가 첨부 칸 안의 좁은 띠뿐이라 조금만 비껴 놓아도
//   브라우저가 파일을 새 탭으로 열었다. 이제 화면 어디에 놓아도 첨부로 받는다(창 전체에 귀를 댄다). 본문 에디터 위에 놓은 그림은
//   에디터가 본문에 넣고, 그림 아닌 파일은 에디터가 pickRef 로 이쪽에 넘긴다. 파일을 끄는 동안은 받는 자리가 크게 강조된다.
//   받는 자리는 늘 폭을 다 쓰는 큰 판이다 — 두 칸 격자의 한 칸이던 띠는 놓을 곳으로 보이지 않았다.
import { useEffect, useRef, useState } from "react";
import { uploadPostFile, type UploadedFile } from "@/components/community/post-media";
import { dropZoneClass } from "@/components/ui/file-drop";
import { FileTextIcon, SpinnerIcon, XIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { formatFileSize, POST_FILE_ACCEPT, POST_FILE_MAX, POST_FILE_MAX_BYTES } from "@/lib/community/media";
import { COMMUNITY_MESSAGES as M } from "@/lib/community/messages";
import { ToolIcon } from "@/components/community/rich-editor-icons";

type Props = {
  files: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
  onBusyChange: (busy: boolean) => void;
  onError: (message: string) => void;
  /** 폼이 쥐는 받기 함수 자리 — 본문 에디터에 놓인 그림 아닌 파일을 이리 보낸다 */
  pickRef?: React.RefObject<((files: File[]) => void) | null>;
};

/** 끄는 것이 파일인가(글자, 링크를 끄는 것과 가른다) */
const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");

/**
 * 창 어디에 놓아도 받는다. 본문 에디터 안에 놓은 것은 에디터가 맡으므로 여기서 다시 받지 않는다(두 번 올라간다).
 * enabled 가 거짓이어도 기본 동작(파일을 새 탭으로 열기)은 막는다 — 글을 쓰다 화면이 날아간다
 */
function useWindowFileDrop(onFiles: (files: File[]) => void, enabled: boolean): boolean {
  const [dragging, setDragging] = useState(false);
  const onFilesRef = useRef(onFiles);
  const enabledRef = useRef(enabled);
  useEffect(() => {
    onFilesRef.current = onFiles;
    enabledRef.current = enabled;
  });
  useEffect(() => {
    let depth = 0;
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth += 1;
      setDragging(true);
    };
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = 0;
      setDragging(false);
      e.preventDefault();
      const inEditor = e.target instanceof Element && e.target.closest(".rich-editor-area");
      if (inEditor || !enabledRef.current) return;
      onFilesRef.current(Array.from(e.dataTransfer?.files ?? []));
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, []);
  return dragging;
}

/** 파일 고르기 창 + 차례로 올리기 */
function usePicker({ files, onChange, onBusyChange, onError }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const pick = async (picked: File[]) => {
    const room = POST_FILE_MAX - files.length;
    if (room <= 0) return onError(M.fileLimit(POST_FILE_MAX));
    const take = picked.slice(0, room);
    if (take.length < picked.length) onError(M.fileLimit(POST_FILE_MAX));
    setBusy(take.length);
    onBusyChange(true);
    let next = files;
    for (const [i, f] of take.entries()) {
      try {
        next = [...next, await uploadPostFile(f)];
        onChange(next);
      } catch (e) {
        onError(e instanceof Error && e.message ? e.message : M.uploadFailed);
      }
      setBusy(take.length - i - 1);
    }
    onBusyChange(false);
  };
  const input = (
    <input
      ref={ref}
      type="file"
      accept={POST_FILE_ACCEPT}
      multiple
      hidden
      onChange={(e) => {
        const picked = Array.from(e.target.files ?? []);
        e.target.value = "";
        void pick(picked);
      }}
    />
  );
  return { open: () => ref.current?.click(), busy, input, pick };
}

export function PostAttachments(props: Props) {
  const { files, onChange, onError, pickRef } = props;
  const { open, busy, input, pick } = usePicker(props);
  const full = files.length >= POST_FILE_MAX;
  // 올리는 중에는 놓기를 받지 않는다 — 앞 묶음이 끝나기 전에 새 묶음이 같은 목록을 이어 쓰면 한쪽이 사라진다
  const take = (picked: File[]) => {
    if (busy > 0) return onError(M.attachmentBusy);
    void pick(picked);
  };
  const dragging = useWindowFileDrop(take, true);
  useEffect(() => {
    if (pickRef) pickRef.current = take;
  });
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-[12.5px] font-medium text-mut">
          {M.attachments} <span className="tabular-nums text-dim">{`${files.length}/${POST_FILE_MAX}`}</span>
        </span>
        <span className="min-w-0 flex-1 text-[12px] text-dim">{M.attachmentsHint(POST_FILE_MAX, formatFileSize(POST_FILE_MAX_BYTES))}</span>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {files.map((f, i) => (
          <li key={f.url} className="flex animate-scale-in min-w-0 items-center gap-3 rounded-[var(--radius-inset)] bg-surface-4 py-2 pl-3 pr-1 shadow-hair">
            <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-acc-soft text-acc">
              <FileTextIcon size={17} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13.5px] font-semibold text-ink">{f.name}</span>
              <span className="text-[11.5px] tabular-nums text-dim">{f.sizeLabel ?? formatFileSize(f.size)}</span>
            </span>
            <button
              type="button"
              aria-label={M.attachmentRemove(f.name)}
              onClick={() => onChange(files.filter((_, j) => j !== i))}
              className="press flex size-11 shrink-0 items-center justify-center rounded-lg text-dim transition-colors hover:bg-surface-2 hover:text-danger"
            >
              <XIcon size={16} />
            </button>
          </li>
        ))}
        {busy > 0 && (
          <li role="status" className="flex animate-fade-in items-center gap-3 rounded-[var(--radius-inset)] bg-surface-4 px-3 py-3 text-[13px] text-mut shadow-hair">
            <SpinnerIcon size={16} className="animate-spin" />
            {M.uploading} ({busy})
          </li>
        )}
      </ul>
      {!full && (
        <button type="button" onClick={open} className={dropZoneClass({ big: true, dragging, className: cn("w-full", dragging && "ring-4 ring-acc-soft") })}>
          <span className={cn("flex size-11 items-center justify-center rounded-full bg-surface text-acc shadow-hair transition-transform duration-base", dragging && "scale-125")}>
            <ToolIcon name="file" size={20} />
          </span>
          <span className="text-[14px] font-bold text-ink">{dragging ? M.attachmentDropNow : M.toolFile}</span>
          <span className="text-[12.5px] text-dim">{M.attachmentDrop}</span>
        </button>
      )}
      {input}
    </div>
  );
}
