"use client";
// 홍보 글 이미지 칸 — 대표 이미지(첫 장)와 스크린샷. 고치기 화면(/indie/mine/[id])의 폼(./post-form) 안, 등록 화면 이미지 고르기와 같은 자리(소개 아래)에 선다.
//
// 모양과 손놀림은 내 게임 등록의 이미지 고르기와 같은 갤러리(./image-gallery)다(2026-12-03 사용자 "내 게임 등록 화면처럼, 이미지도").
// 다른 점은 고르는 순간 올린다는 것 — 글이 이미 있어 Blob 경로에 박을 id 가 있다. 올리는 길은 ./upload-images 한 벌(새 글 폼과 같이 쓴다).
// - 올리는 동안은 고른 장을 미리보기로 갤러리 끝에 먼저 세우고 장마다 "올리는 중" 막을 씌운다. 서버가 다시 그린 목록이 오면 그 자리를 넘겨받는다
//   (router.refresh 와 같은 전환 안에서 미리보기를 걷어, 사이에 빈 칸이 끼지 않는다)
// - 지우기, 대표로는 누른 순간 갤러리가 먼저 바뀐다(useOptimistic). 실패하면 전환이 끝날 때 저절로 되돌아가고 사유를 띄운다(AGENTS 6장)
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { makeIndieCoverAction, removeIndieImageAction } from "@/app/(user)/indie/actions";
import { ImageGallery, type GalleryItem } from "@/components/indie/image-gallery";
import { uploadIndieImages } from "@/components/indie/upload-images";
import { FormMessage } from "@/components/ui/form-message";
import { INDIE_IMAGE_MAX } from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M } from "@/lib/indie/messages";
import type { IndieImageDto } from "@/lib/indie/dto";

type Act = { kind: "remove" | "cover"; id: string };
type Upload = { key: number; src: string; order: number };

function applyAct(cur: IndieImageDto[], a: Act): IndieImageDto[] {
  if (a.kind === "remove") return cur.filter((x) => x.id !== a.id);
  return [...cur.filter((x) => x.id === a.id), ...cur.filter((x) => x.id !== a.id)];
}

export function IndieImageManager({ postId, images, label }: { postId: string; images: IndieImageDto[]; label?: string | null }) {
  const router = useRouter();
  const [shown, apply] = useOptimistic(images, applyAct);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const nextKey = useRef(0);
  // 올리는 동안 세운 미리보기 주소는 걷을 때 풀어 준다
  useEffect(() => () => uploads.forEach((u) => URL.revokeObjectURL(u.src)), [uploads]);

  async function onAdd(files: File[], overflow: boolean) {
    setError(overflow ? M.imageFull(INDIE_IMAGE_MAX) : null);
    if (files.length === 0) return;
    setUploads(files.map((f, i) => ({ key: nextKey.current++, src: URL.createObjectURL(f), order: i })));
    const failed = await uploadIndieImages(postId, files);
    if (failed) setError(failed);
    start(() => {
      router.refresh();
      setUploads([]);
    });
  }

  function run(a: Act, fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      apply(a);
      const r = await fn().catch(() => ({ ok: false, error: M.imageFailed }));
      if (!r.ok) setError(r.error ?? M.imageFailed);
      router.refresh();
    });
  }

  // 이미 올린 장은 화면을 열 때 차례로 떠오르게 순번을 그대로 쓴다. 새로 든 장은 묶음 안 순번
  const items: GalleryItem[] = [
    ...shown.map((img, i) => ({ key: img.id, src: img.url, order: i, fresh: false, busy: false })),
    ...uploads.map((u) => ({ key: `up-${u.key}`, src: u.src, order: u.order, fresh: true, busy: true })),
  ];

  return (
    <div className="flex flex-col gap-3">
      <ImageGallery
        items={items}
        label={label}
        locked={uploads.length > 0}
        onAdd={(files, overflow) => void onAdd(files, overflow)}
        onRemove={(i) => {
          const img = shown[i];
          if (img) run({ kind: "remove", id: img.id }, () => removeIndieImageAction(postId, img.id));
        }}
        onCover={(i) => {
          const img = shown[i];
          if (img) run({ kind: "cover", id: img.id }, () => makeIndieCoverAction(postId, img.id));
        }}
      />
      {error && (
        <FormMessage tone="error" replayKey={error}>
          {error}
        </FormMessage>
      )}
    </div>
  );
}
