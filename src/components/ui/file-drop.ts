// 파일을 끌어다 놓는 자리 한 벌 — 인디 이미지 갤러리(indie/image-gallery)와 글쓰기 첨부(community/post-attachments)가 같이 쓴다(AGENTS 3장).
//
// 끌어다 놓는 동안은 색만 바꾸고 문구는 그대로 둔다. 문구를 바꾸면 자식 요소를 넘나들 때마다 dragleave 가 터져 글이 깜빡였다
// (2026-12-03 사용자, 내 게임 등록 이미지). 그래서 자리 밖으로 나갈 때만(relatedTarget 이 자리 바깥) 물을 뺀다.
// 훅이라 클라이언트 컴포넌트에서만 부른다. 모양 값(dropZoneClass)은 문자열이라 서버 화면이 읽어도 되게 "use client" 를 붙이지 않는다(AGENTS 6장).
import { useState } from "react";
import { cn } from "@/lib/cn";

type DropProps = {
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
};

/** enabled 가 거짓이면(올리는 중, 꽉 참) 받지 않는다 — 놓아도 브라우저가 파일을 새 탭으로 열지 않게 기본 동작만 막는다 */
export function useFileDrop(onFiles: (files: File[]) => void, enabled = true): { dragging: boolean; dropProps: DropProps } {
  const [dragging, setDragging] = useState(false);
  const dropProps: DropProps = {
    onDragOver: (e) => {
      e.preventDefault();
      if (enabled && !dragging) setDragging(true);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (e) => {
      e.preventDefault();
      setDragging(false);
      if (enabled) onFiles(Array.from(e.dataTransfer.files));
    },
  };
  return { dragging, dropProps };
}

/**
 * 점선 받는 자리. big 은 비어 있을 때 폭을 다 쓰는 판(큰 아이콘, 안내), 아니면 목록 아래 한 줄 띠다.
 * 썸네일 한 칸 크기의 작은 자리는 단추로 읽히지 않고 끌어다 놓기에도 좁았다(2026-12-03 사용자)
 */
export function dropZoneClass({ big, dragging, className }: { big: boolean; dragging: boolean; className?: string }): string {
  return cn(
    "press group flex cursor-pointer items-center justify-center rounded-[var(--radius-md)] border-2 border-dashed text-center transition-colors duration-fast has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none",
    big ? "flex-col gap-1.5 px-4 py-8" : "min-h-16 flex-wrap gap-x-3 gap-y-1 px-4 py-3",
    dragging ? "border-acc bg-acc-soft" : "border-line-strong bg-surface-2/60 hover:border-acc hover:bg-acc-soft",
    className,
  );
}
