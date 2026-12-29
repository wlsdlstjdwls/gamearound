"use client";
// 주소의 #자리로 한 번 더 내린다. 라우터의 해시 스크롤은 화면이 다 서기 전에 끝난다 —
// 수정 화면은 소개 칸이 적힌 글 높이만큼 늘어나고(post-form fitToContent) 위에 반려 사유 판이 서서,
// "다음에 할 일" 에서 #이미지로 건너오면 이미지 판이 아니라 소개 칸이 보였다(2026-12-04 사용자).
//
// 내리는 때는 셋이다(2026-12-29 사용자 "댓글 화면으로 이동하는 게 어색하고 튕긴다").
// 1) 그리기 전(useLayoutEffect): 다음 그림 틀까지 미뤘더니 내용이 맨 위에서 한 틀 보인 뒤 아래로 뛰었다(실측: 맨 위 한 틀, 그다음 1,647px 점프).
//    그리기 전에 내려 두면 스켈레톤에서 바로 그 자리로 선다.
// 2) 다음 그림 틀: 글 높이만큼 늘어나는 칸처럼 첫 그림 뒤에 자라는 것을 따라간다(처음 이 부품을 만든 이유).
// 3) 그 뒤 잠깐: 늦게 오는 구역(Suspense 로 흘러오는 관련 소식 등)이 위에 끼면 자리가 밀린다 — 문서 높이가 바뀔 때마다 다시 맞춘다.
//    보는 사람이 직접 움직이면(휠, 터치, 키) 바로 손을 뗀다. 스크롤을 빼앗으면 그게 더 큰 튕김이다.
import { useEffect, useLayoutEffect } from "react";

/** 늦게 오는 구역을 따라가 주는 시간. 로컬 실측에서 스트리밍 구역은 1초 안팎에 왔다 — 넉넉히 두 배. 더 길면 읽기 시작한 사람의 화면을 건드린다 */
const FOLLOW_MS = 2500;
/** 보는 사람이 직접 움직였다는 신호들 */
const USER_MOVES = ["wheel", "touchstart", "keydown", "mousedown"] as const;

function target(ids: readonly string[]) {
  const id = decodeURIComponent(window.location.hash.slice(1));
  return ids.includes(id) ? document.getElementById(id) : null;
}

export function HashScroll({ ids }: { ids: readonly string[] }) {
  useLayoutEffect(() => {
    target(ids)?.scrollIntoView({ block: "start" });
  }, [ids]);

  useEffect(() => {
    if (!target(ids)) return;
    const jump = () => target(ids)?.scrollIntoView({ block: "start" });
    const frame = requestAnimationFrame(jump);
    const watch = new ResizeObserver(jump);
    watch.observe(document.body);
    const stop = () => {
      watch.disconnect();
      clearTimeout(timer);
      for (const name of USER_MOVES) window.removeEventListener(name, stop);
    };
    const timer = setTimeout(stop, FOLLOW_MS);
    for (const name of USER_MOVES) window.addEventListener(name, stop, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [ids]);
  return null;
}
