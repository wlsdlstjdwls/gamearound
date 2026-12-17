// 이용현황 뼈대 — 머리(집계 기준 글), 조회 띠(기간, 빠른 기간), 숫자 칸 넷, 그래프 셋 판, 유입, 인기 게임 표와 일별 표. 실물: components/admin/stats/usage-screen.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, StatsSkeleton } from "@/components/admin/skeletons";

export default function AdminStatsUsageLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-20" note="w-48" />
      <StatsSkeleton kind="usage" />
    </SkeletonBody>
  );
}
