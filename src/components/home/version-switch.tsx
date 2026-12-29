"use client";
// 홈 버전 고르기 — 기존 히어로(검색 홈)와 새 히어로(이야기 홈)를 탭으로 오가며 견주는 **임시 장치**다(2026-12-29 사용자: "나중엔 없앨 거, 임시로").
//
// 부품은 둘이다. HomeVersionTabs 는 머리띠(site-header)에 서고, HomeVersionView 는 홈 본문에서 고른 쪽만 세운다.
// 탭을 본문 위에 뒀다가 머리띠로 올렸다(같은 날 사용자 "헤더 쪽으로 옮겨줘, 메인 화면 딱 보게") — 본문이 바로 내용으로 시작한다.
// 둘은 떨어져 있어도 같은 저장소(localStorage)를 구독해 함께 바뀐다.
// 탭은 평소 안 보이고, 본문에 HomeVersionView 가 서 있을 때만 CSS 가 켠다(globals.css 의 data-home-version-view 규칙) —
// 홈이 아닌 화면과, 이야기 홈에 세울 게임이 모자라 검색 홈만 서는 날에는 탭이 뜨지 않는다.
//
// 고른 값은 브라우저에 둔다. 주소(searchParams)나 쿠키로 두면 홈이 정적 판에서 풀려 방문마다 DB 를 깨운다.
// 두 히어로는 서버가 다 그려 내려보내고 본문에서 하나만 세운다. 숨겨만 두면 안 된다 — 검색 홈의 검색칸([data-hero-search])이
// 문서에 있는 동안 머리띠 검색칸이 걷힌다.
// 검색 홈을 골라 둔 사람은 첫 그림에서 이야기 홈이 잠깐 보였다 바뀐다(서버는 고른 값을 모른다). 임시 장치라 받아들인다.
//
// 걷는 순서: (1) app/(public)/(home)/page 에서 HomeVersionView 를 빼고 남길 히어로만 둔다 (2) site-header 에서 HomeVersionTabs 를 뺀다
// (3) 이 파일과 globals.css 의 data-home-version-view 규칙을 지운다 (4) lib/home/talk 의 HomeVersion, HOME_VERSION_KEY,
// HOME_VERSION_DEFAULT, readHomeVersion 과 그 테스트, lib/home/messages 의 version* 문구를 지운다
// (5) 검색 홈을 버린다면 components/home/hero 의 HomeHero 와 hero* 문구도 지운다(HomeSearchForm 은 이야기 홈이 쓴다).
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { HOME_MESSAGES as M } from "@/lib/home/messages";
import { HOME_VERSION_DEFAULT, HOME_VERSION_KEY, readHomeVersion, type HomeVersion } from "@/lib/home/talk";

/** 같은 탭에서 고른 것을 알리는 신호 이름. storage 이벤트는 다른 탭에만 온다 */
const CHANGE_EVENT = "home-version-change";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function read(): HomeVersion {
  try {
    return readHomeVersion(window.localStorage.getItem(HOME_VERSION_KEY));
  } catch {
    // 저장소가 막힌 브라우저(비공개 창 일부)에서는 기본 쪽만 보인다
    return HOME_VERSION_DEFAULT;
  }
}

function choose(v: HomeVersion): void {
  try {
    window.localStorage.setItem(HOME_VERSION_KEY, v);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function useHomeVersion(): HomeVersion {
  return useSyncExternalStore(subscribe, read, () => HOME_VERSION_DEFAULT);
}

const OPTIONS: readonly { value: HomeVersion; label: string }[] = [
  { value: "new", label: M.versionNew },
  { value: "old", label: M.versionOld },
];

/**
 * 머리띠에 서는 탭. 네모난 칸 둘이 붙은 모양이다(2026-12-29 사용자 "탭 네모낳게 구분되게끔") — 알약 칩(ui/chip)을 쓰지 않고 칸 사이 금으로 가른다.
 * 기본은 숨김(hidden)이고 CSS 가 홈에서만 켠다(머리말)
 */
export function HomeVersionTabs() {
  const version = useHomeVersion();
  return (
    <div data-home-version-tabs role="group" aria-label={M.versionLabel} className="hidden shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-line-strong bg-surface">
      {OPTIONS.map((o, i) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={version === o.value}
          onClick={() => choose(o.value)}
          className={cn(
            "press tap-inset h-9 px-2.5 text-[13.5px] font-semibold",
            i > 0 && "border-l border-line-strong",
            version === o.value ? "bg-ink text-on-ink" : "text-mut hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 홈 본문에서 고른 쪽만 세운다. data-home-version-view 는 머리띠 탭을 켜는 표시다 */
export function HomeVersionView({ next, legacy }: { next: React.ReactNode; legacy: React.ReactNode }) {
  const version = useHomeVersion();
  return (
    // key: 고른 쪽이 바뀌면 새로 세워 페이드로 들인다 — 툭 바뀌지 않게
    <div data-home-version-view key={version} className="animate-fade-in">
      {version === "old" ? legacy : next}
    </div>
  );
}
