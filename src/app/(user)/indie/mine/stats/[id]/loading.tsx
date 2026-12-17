// 통계 자세히 뼈대 — 실물(page.tsx)과 같은 차례: 제목 + 오른쪽 "통계로" 링크 + 설명 한 줄, 날짜별 막대 넷(넓은 화면 2열) 판,
// 순위 판(제목, 설명, 항목 넷의 이름 | 막대 | 순위), 유입 경로 판(제목, 경로 줄), 맨 아래 집계 시작 한 줄.
// 막대 그림은 실물 부품 옆의 DailyBarsSkeleton 을 쓴다. 잠금 판은 유료 상품을 숨긴 동안 서지 않는다(lib/payments/flags).
// 자기 게임이 있어야 열리는 화면이라 코드로만 맞췄다(2026-12-17). 예전 뼈대는 제목 + 회색 판 둘이었다.
import { DailyBarsSkeleton } from "@/components/indie/daily-bars";
import { sectionCardClass } from "@/components/ui/page";
import { Bone, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const CHARTS = 4; // 조회, 플레이하기, 찜, 댓글
const RANKS = 4; // 순위 판 항목(components/indie/rank-panel)
const SOURCES = 4; // 유입 경로 줄 — 첫 화면에 보이는 만큼
/** 유입 경로 막대 길이 — 많은 순으로 줄어든다 */
const SOURCE_W = ["w-[80%]", "w-[55%]", "w-[34%]", "w-[18%]"] as const;
/** 판 — components/indie/rank-panel 과 같은 면과 여백 */
const PANEL = "flex flex-col gap-4 rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair sm:p-5";

export default function IndieStatsDetailLoading() {
  return (
    <SkeletonPage gap={20}>
      <PageHeadSkeleton width="w-56" desc={1} action="w-14" />
      <div className={sectionCardClass("grid gap-6 md:grid-cols-2")}>
        {Array.from({ length: CHARTS }, (_, i) => (
          <DailyBarsSkeleton key={i} />
        ))}
      </div>
      <div className={PANEL}>
        <div className="flex flex-col gap-1">
          <Bone className="h-5 w-28" />
          <Bone className="h-3.5 w-64 max-w-full" />
        </div>
        <div className="flex flex-col gap-3.5">
          {Array.from({ length: RANKS }, (_, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[132px_minmax(0,1fr)_168px]">
              <Bone className="h-4 w-16" />
              <Bone className="col-span-2 row-start-2 h-2.5 rounded-full sm:col-span-1 sm:row-start-auto" />
              <Bone className="h-4 w-20 justify-self-end" />
            </div>
          ))}
        </div>
      </div>
      <div className={sectionCardClass("flex flex-col gap-3")}>
        <Bone className="h-5 w-24" />
        <div className="flex flex-col gap-2.5">
          {SOURCE_W.slice(0, SOURCES).map((w) => (
            <div key={w} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
              <Bone className="h-4 w-20" />
              <div className="h-2 overflow-hidden rounded-full">
                <Bone className={`h-full rounded-full ${w}`} />
              </div>
              <Bone className="h-4 w-10" />
            </div>
          ))}
        </div>
      </div>
      <Bone className="h-3.5 w-48" />
    </SkeletonPage>
  );
}
