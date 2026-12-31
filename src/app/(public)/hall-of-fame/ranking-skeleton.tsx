// 명예의 전당 결과 자리의 스켈레톤 — 그 달 순위(page 의 Ranking). 달 줄에서 다른 달을 누른 동안과 첫 화면(loading)이 같이 쓴다.
// 줄 하나의 꼴(RankRowSkeleton)은 실물 줄과 같은 파일(indie/fame-rows)에 산다.
//
// 다시 조회하는 동안 화면마다 그 결과 부품과 같은 꼴로 선다(ui/pending-swap, 2026-12-17 사용자 "각 화면별로 그 해당 컴포넌트에 맞게").
// 글자 줄마다 긴 막대를 깔지 않는다 — 로딩바처럼 보였다(같은 날 사용자). 덩어리(그림 면, 제목, 짧은 보조 줄)만 본뜬다.
// 1위 큰 판은 그림이 판 전체를 덮는 자리라 판 크기의 면 하나로 둔다.
import { RankRowSkeleton } from "@/components/indie/fame-rows";
import { Bone, repeat } from "@/components/ui/skeleton";
import { FAME_MESSAGES as M } from "@/lib/indie/fame";

/** 4~10위 줄 수 — 실물과 같다(10위까지 중 1~3위가 위 판에 선다) */
const REST_ROWS = 7;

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

/** 그 달 순위(page 의 Ranking) 자리. 1위 큰 판 + 2, 3위 카드 격자, 4~10위 머리와 줄 */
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
