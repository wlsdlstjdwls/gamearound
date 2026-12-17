// 명예의 전당 결과 자리의 스켈레톤 셋 — 이번 달 주목작(Ranking), 고른 달 TOP 10(Top10), 역대 선정작 목록.
// page.tsx 가 300줄에 닿아 옆 파일로 뒀다. 줄 하나의 꼴(RankRowSkeleton, HistoryRowSkeleton)은 실물 줄과 같은 파일(indie/fame-rows)에 산다.
//
// 다시 조회하는 동안 화면마다 그 결과 부품과 같은 꼴로 선다(ui/pending-swap, 2026-12-17 사용자 "각 화면별로 그 해당 컴포넌트에 맞게").
// 글자 줄마다 긴 막대를 깔지 않는다 — 로딩바처럼 보였다(같은 날 사용자). 덩어리(그림 면, 제목, 짧은 보조 줄)만 본뜬다.
// 1위 큰 판은 그림이 판 전체를 덮는 자리라 판 크기의 면 하나로 둔다.
import { HistoryRowSkeleton, RankRowSkeleton } from "@/components/indie/fame-rows";
import { Bone, repeat } from "@/components/ui/skeleton";
import { NavPickSkeleton } from "@/components/ui/nav-pending";
import { hallOfFamePath } from "@/lib/routes";
import { FAME_MESSAGES as M } from "@/lib/indie/fame";

/** 4~10위 줄 수 — 실물과 같다(10위까지 중 1~3위가 위 판에 선다) */
const REST_ROWS = 7;

/** 순위표, 역대 목록 줄 수 — 순위표는 10위까지, 역대는 한 화면 남짓 */
const TOP10_ROWS = 10;
const HISTORY_ROWS = 6;

/** 2, 3위 카드 자리 — 같은 판, 같은 커버 비율에 제목, 개발자 줄, 점수 줄, "자세히" 줄 */
function PodiumCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-panel)] bg-surface p-3.5 [box-shadow:var(--ring-hair)]">
      <Bone className="aspect-[460/215] w-full rounded-[var(--radius-cover)]" />
      <span className="flex min-w-0 flex-col gap-1">
        <Bone className="my-1 h-4 w-[58%]" />
        <Bone className="my-[3.5px] h-3 w-[42%]" />
      </span>
      <span className="mt-auto flex items-center gap-x-3 border-t border-line-soft pt-2.5">
        <Bone className="my-[5px] h-5 w-16" />
        <Bone className="h-3 w-12" />
        <Bone className="h-3 w-10" />
      </span>
      <Bone className="my-[3.5px] h-3 w-20" />
    </div>
  );
}

/** 이번 달 주목작(page 의 Ranking) 자리. 1위 큰 판 + 2, 3위 카드 격자, 4~10위 머리와 줄 */
export function RankingSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Bone className="min-h-[300px] rounded-[var(--radius-panel)] sm:min-h-[340px]" />
        <PodiumCardSkeleton />
        <PodiumCardSkeleton />
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-[18px] font-extrabold tracking-[-0.03em] text-ink">{M.restHead}</h2>
        <ol className="flex flex-col gap-2.5">{repeat(REST_ROWS, (i) => <RankRowSkeleton key={i} i={i} />)}</ol>
      </section>
    </div>
  );
}

/** 고른 달 TOP 10(page 의 Top10) 자리. 머리 줄(제목 + 되돌아가기 칩) 뒤로 1~10위 줄 */
export function Top10Skeleton() {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Bone className="my-[4.5px] h-[18px] w-48" />
        <Bone className="h-8 w-32 rounded-full" />
      </div>
      <ol className="flex flex-col gap-2.5">{repeat(TOP10_ROWS, (i) => <RankRowSkeleton key={i} i={i} />)}</ol>
    </section>
  );
}

/** 역대 선정작 목록 자리. 달마다 1위 카드 한 줄 */
export function HallHistorySkeleton() {
  return <ol className="flex flex-col gap-2.5">{repeat(HISTORY_ROWS, (i) => <HistoryRowSkeleton key={i} i={i} />)}</ol>;
}

/**
 * 결과 자리에 넘기는 스켈레톤. 탭(이번 달 주목작 | 역대 선정작)을 누른 동안은 가는 탭의 모양을 세운다(ui/nav-pending 의 NavPickSkeleton).
 * 그 밖의 이동(달 넘기기 등)은 지금 보이는 갈래의 모양이다
 */
export function HallPendingSkeleton({ pickedYm, tab }: { pickedYm: boolean; tab: string }) {
  return (
    <NavPickSkeleton group="tab" picks={[{ href: hallOfFamePath("month"), skeleton: <RankingSkeleton /> }, { href: hallOfFamePath("history"), skeleton: <HallHistorySkeleton /> }]}>
      {pickedYm ? <Top10Skeleton /> : tab === "history" ? <HallHistorySkeleton /> : <RankingSkeleton />}
    </NavPickSkeleton>
  );
}
