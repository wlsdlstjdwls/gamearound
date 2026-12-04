"use client";
// 주소의 #자리로 한 번 더 내린다. 라우터의 해시 스크롤은 화면이 다 서기 전에 끝난다 —
// 수정 화면은 소개 칸이 적힌 글 높이만큼 늘어나고(post-form fitToContent) 위에 반려 사유 판이 서서,
// "다음에 할 일" 에서 #이미지로 건너오면 이미지 판이 아니라 소개 칸이 보였다(2026-12-04 사용자).
// 늘어난 뒤 다음 그림 틀에서 한 번만 내린다.
import { useEffect } from "react";

export function HashScroll({ ids }: { ids: readonly string[] }) {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!ids.includes(id)) return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [ids]);
  return null;
}
