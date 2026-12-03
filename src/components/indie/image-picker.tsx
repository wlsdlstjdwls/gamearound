"use client";
// 새 글 폼의 이미지 고르기(기획서 v2.0 S-23, 목업 indreg 의 "대표 이미지"). 고르기만 하고 올리지는 않는다 —
// 이미지는 글 id 가 Blob 경로에 박혀야 올릴 수 있어서(lib/indie/schemas 주석) 폼이 글을 저장한 뒤 ./upload-images 로 올린다.
// 보이는 모양과 손놀림은 고치기 화면(./image-manager)과 같은 갤러리(./image-gallery)다. 이 파일은 고른 File 을 갤러리 칸으로 바꾸는 일만 한다.
// 글 저장 뒤 올리는 동안(disabled)은 장마다 어두운 막과 스피너. 몇 장째인지는 제출 단추가 말한다(post-form 의 imagesSending)
import { useEffect, useMemo, useRef, useState } from "react";
import { ImageGallery } from "@/components/indie/image-gallery";

export function IndieImagePicker({ files, onChange, disabled }: { files: File[]; onChange: (files: File[]) => void; disabled?: boolean }) {
  // 미리보기 주소는 고른 파일이 바뀔 때만 새로 만들고, 바뀌면 옛 주소를 풀어 준다(안 풀면 고를 때마다 메모리에 쌓인다)
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  // 파일마다 "같이 고른 묶음 안 몇째" — 등장 어긋남에 쓴다
  const [batchOrder, setBatchOrder] = useState<ReadonlyMap<File, number>>(new Map());
  // 칸 열쇠는 고를 때 붙인 번호다. 예전에는 이름, 시각, 크기로 지어 같은 파일을 두 번 고르면 열쇠가 겹쳤고(2026-12-03 "same key" 오류),
  // 그래서 같은 파일을 막았더니 "동일한 이미지가 안 올라간다" 가 됐다(같은 날 사용자). 같은 파일도 고를 때마다 새 File 객체라 객체마다 번호를 단다
  const [ids, setIds] = useState<ReadonlyMap<File, number>>(new Map());
  const nextId = useRef(0);

  function add(images: File[]) {
    if (images.length === 0) return;
    const fresh = images.map((f) => [f, nextId.current++] as const);
    setIds((cur) => new Map([...cur, ...fresh]));
    setBatchOrder((cur) => new Map([...cur, ...images.map((f, i) => [f, i] as const)]));
    onChange([...files, ...images]);
  }

  return (
    <ImageGallery
      items={files.map((f, i) => ({ key: ids.get(f) ?? `${f.name}-${f.lastModified}`, src: previews[i], order: batchOrder.get(f) ?? 0, fresh: true, busy: Boolean(disabled) }))}
      onAdd={add}
      onRemove={(i) => onChange(files.filter((_, j) => j !== i))}
      onCover={(i) => onChange([files[i], ...files.filter((_, j) => j !== i)])}
      locked={disabled}
    />
  );
}
