"use client";
// 주소로 고르는 칩(탭, 정렬, 국가, 쪽 번호)이 누른 순간 켜지게 하는 공용 틀.
//
// 왜 필요한가(2026-10-12, 사용자: "토글은 빨라야 한다, 화면도 먼저 반영해줘야지", "다른 곳도 확인해 줘").
// 이 칩들은 상태가 주소(searchParams)에 있다. 같은 경로 안 이동이라 loading.tsx 가 뜨지 않고,
// 서버가 새 화면을 줄 때까지(로컬은 몇 초) 칩도 목록도 그대로라 단추가 죽은 것처럼 보였다.
//
// 수법은 목록 필터(game-filters/optimistic)와 같다: 누르면 useOptimistic 에 "어느 무리의 어느 칩" 을 넣고
// 같은 전환 안에서 router.push 한다. 전환이 끝나면 낙관 값은 저절로 사라지고 서버 값(active)이 다시 말한다.
//   - NavPendingScope: 화면 하나를 감싸는 틀. 없으면 NavChip 은 평범한 링크 칩처럼 동작한다(깨지지 않는다)
//   - NavChip: ChipLink 대신 쓰는 칩. group 이 같은 칩끼리 하나만 켜진다
//   - PendingRegion: 결과 자리. 기다리는 동안 흐리게, 느리면 뼈대로(ui/pending-swap) — 옛 목록이 새 조건의 결과처럼 보이면 안 된다
// 무리 이름(group)이 필요한 이유: 한 화면에 고르는 줄이 둘(예: 탭과 쪽 번호)이면 한쪽을 누를 때 다른 줄까지 꺼지면 안 된다.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useOptimistic, useTransition, type ComponentProps } from "react";
import { chipClass, type ChipSize } from "@/components/ui/chip";
import { isPlainClick } from "@/components/ui/chip-nav";
import { useRoutePending } from "@/components/ui/route-pending";
import { segmentClass } from "@/components/ui/segment";
import { PendingSwap } from "@/components/ui/pending-swap";

type Picked = { group: string; href: string } | null;

type Scope = { picked: Picked; pending: boolean; go: (group: string, href: string, scroll: boolean) => void };

const ScopeContext = createContext<Scope | null>(null);

export function NavPendingScope({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useOptimistic<Picked>(null);
  const go = (group: string, href: string, scroll: boolean) =>
    startTransition(() => {
      setPicked({ group, href });
      router.push(href, { scroll });
    });
  return <ScopeContext.Provider value={{ picked, pending, go }}>{children}</ScopeContext.Provider>;
}

type NavChipProps = Omit<ComponentProps<typeof Link>, "className" | "href" | "onClick"> & {
  href: string;
  /** 같은 무리에서 하나만 켜진다. 켜짐이 없는 칩(이전, 다음)도 무리를 적어 둔다 — 누르면 그 무리의 켜짐이 옮겨 가야 한다 */
  group: string;
  /** 서버가 말하는 켜짐 */
  active?: boolean;
  size?: ChipSize;
  className?: string;
  compact?: boolean;
  outline?: boolean;
  /** 고른 칩을 먹색 면으로(chipClass 의 ink) */
  ink?: boolean;
  /** 알약 대신 각진 네모(chipClass 의 square) */
  square?: boolean;
  /** 쪽 번호처럼 문서 맨 위로 가야 하는 이동. 거르는 칩은 제자리(false) */
  scroll?: boolean;
  /** aria-current 값. 쪽 번호는 "page", 나머지는 "true" */
  current?: "page" | "true";
};

export function NavChip({ href, group, active = false, size, className, compact, outline, ink, square, scroll = false, current = "true", children, ...rest }: NavChipProps) {
  const scope = useContext(ScopeContext);
  const mine = scope?.picked?.group === group;
  const on = mine ? scope?.picked?.href === href : active;
  return (
    <Link
      href={href}
      scroll={scroll}
      aria-current={on ? current : undefined}
      onClick={(e) => {
        if (!scope || !isPlainClick(e)) return;
        e.preventDefault();
        scope.go(group, href, scroll);
      }}
      className={chipClass({ active: on, size, className, compact, outline, ink, square })}
      {...rest}
    >
      {children}
    </Link>
  );
}

/**
 * 반씩 나눈 각진 탭(ui/segment)의 NavChip — 같은 무리에서 하나만 켜지고, 누른 순간 켜짐이 옮겨 간다(규약 6).
 * 찜 목록의 "찜한 게임 | 최근 본 게임" 탭이 쓴다(2026-12-17 사용자 "각지게 구분되게"). 감싸는 줄은 SEGMENT_ROW
 */
export function NavSegment({ href, group, active = false, children, ...rest }: Omit<ComponentProps<typeof Link>, "className" | "href" | "onClick"> & { href: string; group: string; active?: boolean }) {
  const scope = useContext(ScopeContext);
  const mine = scope?.picked?.group === group;
  const on = mine ? scope?.picked?.href === href : active;
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={on ? "page" : undefined}
      onClick={(e) => {
        if (!scope || !isPlainClick(e)) return;
        e.preventDefault();
        scope.go(group, href, false);
      }}
      className={segmentClass(on)}
      {...rest}
    >
      {children}
    </Link>
  );
}

/**
 * 그 무리에서 방금 누른 주소(서버 답을 기다리는 동안만). 칩 밖의 표시(예: 이전, 다음 화살표 사이의 달 이름)가
 * 고른 값을 먼저 그릴 때 쓴다(AGENTS 6장). 틀 밖이거나 누른 것이 없으면 undefined
 */
export function useNavPicked(group: string): string | undefined {
  const scope = useContext(ScopeContext);
  return scope?.picked?.group === group ? scope.picked.href : undefined;
}

/**
 * 링크 모양이 아닌 자리(시트 안 격자 칸 등)가 NavChip 과 같은 무리(group)로 갈 때 — 고른 값이 useNavPicked 에 바로 잡혀
 * 같은 무리의 이름표가 먼저 바뀐다(출시 예정 달 시트, 2026-11-20). 틀 밖이면 undefined
 */
export function useNavGroupGo(group: string): ((href: string) => void) | undefined {
  const scope = useContext(ScopeContext);
  return scope ? (href) => scope.go(group, href, false) : undefined;
}

/**
 * 탭, 보기 전환처럼 결과 모양 자체가 바뀌는 이동에서 스켈레톤을 고른다 — 지금 화면이 아니라 **가는 화면**의 모양이 서야 한다
 * (2026-12-17 실측: 찜 목록에서 "최근 본 게임" 탭을 누르면 찜 카드 스켈레톤이 섰다). 그 무리에서 방금 누른 주소가 picks 에 있으면 그 스켈레톤,
 * 아니면 children(지금 화면 모양). 주소로 고르는 이유: 서버 컴포넌트가 함수를 넘길 수 없다
 */
export function NavPickSkeleton({ group, picks, children }: { group: string; picks: { href: string; skeleton: React.ReactNode }[]; children: React.ReactNode }) {
  const picked = useNavPicked(group);
  const hit = picked === undefined ? undefined : picks.find((p) => p.href === picked);
  return <>{hit ? hit.skeleton : children}</>;
}

/**
 * 링크가 아닌 자리(드롭다운, 입력칸)가 같은 틀 안에서 주소로 갈 때. 결과 자리(PendingRegion)가 같이 흐려진다.
 * 틀 밖이면 undefined — 부르는 쪽이 평범한 이동으로 내려간다.
 */
export function useNavPendingGo(): ((href: string) => void) | undefined {
  const scope = useContext(ScopeContext);
  return scope ? (href) => scope.go("", href, false) : undefined;
}

/**
 * 결과 자리. 누를 수는 있다(가려 막지 않는다) — 기다리는 동안 다른 칩으로 바꿔 누를 수 있어야 한다.
 * 틀 안 칩의 이동뿐 아니라 화면 밖 메뉴(하위 메뉴 띠, 게시판 보조 칩)의 이동에도 흐려진다(ui/route-pending)
 */
/** skeleton: 그 화면 결과 부품과 같은 꼴의 스켈레톤(부품 옆의 *Skeleton). 느릴 때 옛 결과 자리에 선다(ui/pending-swap) */
export function PendingRegion({ className, skeleton, children }: { className?: string; skeleton: React.ReactNode; children: React.ReactNode }) {
  const scopePending = useContext(ScopeContext)?.pending ?? false;
  const routePending = useRoutePending();
  const pending = scopePending || routePending;
  // 머리띠 아래 파란 진행 띠(PendingBar)는 걷었다(2026-12-17 사용자 "별로야, 쓰지 말자"). 대신 결과 자리에 뼈대가 선다(같은 날 사용자가 스켈레톤을 골랐다).
  // 스켈레톤은 화면마다 그 결과 부품에 맞춰 따로 그린 것을 받는다(2026-12-17 사용자 "각 화면별로 그 해당 컴포넌트에 맞게")
  return (
    <PendingSwap pending={pending} skeleton={skeleton} className={className}>
      {children}
    </PendingSwap>
  );
}
