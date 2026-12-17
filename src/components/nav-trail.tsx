"use client";
// 이 탭에서 바로 앞에 본 주소(경로 + 검색 조건) 하나를 기억한다. 루트 레이아웃에 하나 서고 화면에는 아무것도 그리지 않는다.
//
// 쓰는 곳: 게임 상세의 "게임 목록으로"(components/game-detail/back-to-list). 걸러 둔 목록에서 들어왔으면
// 그 목록으로 돌아가야 하는데(2026-12-17 사용자가 시안 1번을 골랐다), 서버는 직전 화면을 모른다 — Referer 는 클라이언트 이동에 안 실린다.
//
// 저장소(sessionStorage)를 쓰지 않는 이유: 새로고침, 공유 링크로 들어온 화면은 "돌아갈 목록이 없다" 가 맞는 답이다.
// 모듈 변수는 클라이언트 이동 동안만 살고 새로 열면 비므로, 그 경우 단추가 저절로 전체 목록으로 간다.
//
// 검색 조건까지 보려고 useSearchParams 를 쓴다 — 목록은 같은 경로 안에서 조건만 바뀐다. Suspense 로 감싸 정적 화면을 동적으로 만들지 않는다.
import { Suspense, useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";

let current: string | null = null;
let previous: string | null = null;
const listeners = new Set<() => void>();

function Recorder() {
  const path = usePathname();
  const params = useSearchParams();
  useEffect(() => {
    const qs = params.toString();
    const href = qs ? `${path}?${qs}` : path;
    if (href === current) return;
    previous = current;
    current = href;
    listeners.forEach((l) => l());
  }, [path, params]);
  return null;
}

export function NavTrail() {
  return (
    <Suspense fallback={null}>
      <Recorder />
    </Suspense>
  );
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** 바로 앞 화면의 주소. 이 탭에서 처음 연 화면이면 null */
export function usePreviousHref(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => previous,
    () => null,
  );
}
