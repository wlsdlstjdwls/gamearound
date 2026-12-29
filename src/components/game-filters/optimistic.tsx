"use client";
// 필터를 누른 순간 화면 먼저 — 칩, 드롭다운, 걸린 조건, 내 취향이 새 조건으로 곧장 바뀌고 목록은 뒤에서 따라온다.
//
// 2026-10-12 사용자: "토글은 빨라야 한다, 조회는 좀 느려도", "화면도 먼저 반영해줘야지, 필터 아래 걸린 조건도 보이잖아".
// 필터의 상태는 전부 주소에 있어서, 서버가 새 주소로 다시 그려 줄 때까지 아무것도 안 바뀌었다(로컬은 그게 몇 초다).
//
// 수법: 누르면 그 주소를 lib/games/read-query 로 읽어 useOptimistic 에 넣고, 같은 전환(startTransition) 안에서
// router.push 한다. 전환이 끝나면(서버가 새 화면을 주면) 낙관 값은 저절로 서버 값으로 돌아간다 — 따로 되돌릴 일이 없다.
// 서버와 같은 읽기 함수를 쓰므로 둘이 다른 말을 하지 않는다.
//
// 링크는 그대로 링크다(새 탭 열기, 미리 받기, 낭독기의 "링크"). 평범한 왼쪽 클릭만 가로챈다(chip-nav 의 isPlainClick).
// 목록은 기다리는 동안 흐리게 둔다(PendingResults) — 옛 목록이 새 조건의 결과처럼 보이면 안 된다.
import { PendingSwap } from "@/components/ui/pending-swap";
import { createContext, useContext, useEffect, useOptimistic, useRef, useState, useTransition, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { isPlainClick } from "@/components/ui/chip-nav";
import { queryFromHref } from "@/lib/games/read-query";
import type { GamesQuery } from "@/lib/games-query";

type FilterState = {
  query: GamesQuery;
  pending: boolean;
  /** 주소로 간다. over 는 주소만으로는 모르는 결과(취향을 켜면 서버가 취향 조건을 얹는다)를 먼저 그릴 때.
   *  replace 는 기록을 쌓지 않고 지금 칸을 덮는다 — 검색어 입력처럼 멈출 때마다 가는 이동(bar 의 submit) */
  navigate: (href: string, over?: GamesQuery, opts?: { replace?: boolean }) => void;
  /** 조건은 곧장 바꿔 그리고, 주소로 가는 일(조회)은 잠깐 뒤로 미룬다. 그 사이 또 부르면 앞의 것은 버리고 마지막 것만 간다 */
  navigateLater: (href: string) => void;
};

/**
 * 여러 개 고르는 드롭다운에서 마지막으로 누른 뒤 조회까지 기다리는 시간(ms).
 * 2026-12-29 사용자 "누를 때마다 조회하는 건가, 무리는 없으려나" 에 "마지막으로 누른 뒤 잠깐(0.5초쯤) 기다렸다 조회" 를 골랐다.
 * 장르 셋을 이어 고르면 중간 조합 둘까지 조회했고, 조합마다 캐시 칸이 달라 매번 DB 까지 갔다. 체크와 칸 글자는 기다리지 않고 바로 바뀐다
 */
const PICK_SETTLE_MS = 500;

const FilterContext = createContext<FilterState | null>(null);

export function FilterStateProvider({ filter, children }: { filter: GamesQuery; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useOptimistic(filter);
  // 미뤄 둔 이동. useOptimistic 은 전환이 도는 동안만 값을 쥐어서, 아직 떠나지 않은 조건은 여기에 따로 쥔다
  const [held, setHeld] = useState<GamesQuery | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropHeld = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHeld(null);
  };
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const navigate = (href: string, over?: GamesQuery, opts?: { replace?: boolean }) => {
    // 미뤄 둔 것이 있으면 버린다 — 누른 주소는 이미 그 조건 위에서 만들어진 것이라(막대가 쥔 값으로 다시 그린다) 잃는 것이 없다
    dropHeld();
    startTransition(() => {
      setQuery(over ?? queryFromHref(href));
      if (opts?.replace) router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    });
  };

  const navigateLater = (href: string) => {
    if (timer.current) clearTimeout(timer.current);
    setHeld(queryFromHref(href));
    timer.current = setTimeout(() => navigate(href), PICK_SETTLE_MS);
  };

  // 미뤄 둔 동안도 "기다리는 중" 이다 — 결과 수와 목록은 아직 옛 조건의 것이라 흐려야 한다
  return <FilterContext.Provider value={{ query: held ?? query, pending: pending || held !== null, navigate, navigateLater }}>{children}</FilterContext.Provider>;
}

/** 지금 그릴 조건. 제공자 밖(목록 화면의 loading.tsx 뼈대)에서는 받은 값을 그대로 쓴다 */
export function useFilterQuery(fallback: GamesQuery): GamesQuery {
  return useContext(FilterContext)?.query ?? fallback;
}

/**
 * 링크의 onClick. 제공자 밖이면 아무것도 안 해서 링크가 평소대로 간다.
 * 평범한 클릭만 가로챈다 — 새 탭 열기는 이 화면을 바꾸지 않는다.
 */
export function useFilterClick(): (href: string, over?: GamesQuery) => ((e: MouseEvent) => void) | undefined {
  const ctx = useContext(FilterContext);
  return (href, over) =>
    ctx
      ? (e) => {
          if (!isPlainClick(e)) return;
          e.preventDefault();
          ctx.navigate(href, over);
        }
      : undefined;
}

/** 드롭다운처럼 링크가 아닌 자리 — 제공자가 있으면 먼저 그리고, 없으면 그냥 간다 */
export function useFilterNavigate(): FilterState["navigate"] | undefined {
  return useContext(FilterContext)?.navigate;
}

/** 여러 개 고르는 드롭다운용 — 조건은 바로 그리고 조회는 마지막으로 누른 뒤 잠깐 있다가 한 번만 간다 */
export function useFilterNavigateLater(): FilterState["navigateLater"] | undefined {
  return useContext(FilterContext)?.navigateLater;
}

/** 새 조건의 결과를 기다리는 중인가. 막대 안 결과 수가 옛 값인 동안 흐려지는 데 쓴다(bar) */
export function useFilterPending(): boolean {
  return useContext(FilterContext)?.pending ?? false;
}

/**
 * 목록 자리 — 새 조건의 결과가 오기 전까지 옛 목록을 흐리게 두고, 느리면 그 화면의 스켈레톤으로 바꾼다(ui/pending-swap).
 * 머리띠 아래 파란 진행 띠는 걷었다(2026-12-17 사용자 "별로야, 쓰지 말자"), 같은 날 다시 조회 중 표시로 스켈레톤을 골랐다
 */
export function PendingResults({ className, skeleton, children }: { className?: string; skeleton: React.ReactNode; children: React.ReactNode }) {
  const pending = useContext(FilterContext)?.pending ?? false;
  // 스켈레톤은 부르는 화면이 제 결과 부품에 맞춰 그려 넘긴다(games/skeletons 의 GamesResultsSkeleton) — 이 파일은 클라이언트라 서버 부품을 직접 들이지 않는다
  return (
    <PendingSwap pending={pending} skeleton={skeleton} className={className}>
      {children}
    </PendingSwap>
  );
}
