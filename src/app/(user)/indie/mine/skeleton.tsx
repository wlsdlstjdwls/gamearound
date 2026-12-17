// 내 게임 관리(/indie/mine)의 판 격자와 그 스켈레톤. 실물(page.tsx), 다시 조회 중 자리(PendingRegion), loading.tsx 가 같이 쓴다.
// page.tsx 안에 두던 것을 뺀 이유: 라우트 page 파일은 컴포넌트를 내보낼 수 없어 loading.tsx 가 손으로 회색 판을 다시 그렸고,
// 그 판들이 실물 부품(현재 단계, 이번 주 조회, 다음에 할 일)과 모양이 달랐다(2026-12-17).
import { NEWS_BOX } from "@/components/community/news-blocks";
import { DailyBarsSkeleton } from "@/components/indie/daily-bars";
import { MyBadgesSkeleton } from "@/components/indie/ladder/my-badges";
import { NextActionsSkeleton } from "@/components/indie/ladder/next-actions";
import { StageCardSkeleton } from "@/components/indie/ladder/stage-card";
import { MineRowSkeleton } from "@/components/indie/mine-row";
import { Bone } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

/** 왼쪽 판 기둥 + 오른쪽 360px 기둥. 실물과 스켈레톤이 같은 값을 써야 결과가 와도 기둥 폭이 바뀌지 않는다 */
export const MINE_GRID = "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]";

/**
 * 게임 고르기 탭 아래 자리의 스켈레톤. 판마다 제 부품 옆의 *Skeleton 을 실물과 같은 자리에 세운다:
 * 왼쪽 현재 단계 판, 이번 주 조회 막대, 통계 단추 | 오른쪽 다음에 할 일, 내 배지 | 아래 고른 게임 한 줄
 */
export function MineSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className={MINE_GRID}>
        <div className="flex min-w-0 flex-col gap-5">
          <StageCardSkeleton />
          <div className={cn(NEWS_BOX, "flex flex-col gap-2 p-4 sm:p-5")}>
            <DailyBarsSkeleton />
          </div>
          <Bone className="h-10 w-32 self-start rounded-[var(--radius-sm)]" />
        </div>
        <div className="flex flex-col gap-5">
          <NextActionsSkeleton />
          <MyBadgesSkeleton />
        </div>
      </div>
      <MineRowSkeleton />
    </div>
  );
}
