// 매출현황 뼈대 — 머리(집계 기준 글), 조회 띠(기간, 빠른 기간), 숫자 칸 넷, 순매출 그래프 판, 일별 표와 상품별 표. 실물: components/admin/stats/sales-screen.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, StatsSkeleton } from "@/components/admin/skeletons";

export default function AdminStatsSalesLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-20" note="w-48" />
      <StatsSkeleton kind="sales" />
    </SkeletonBody>
  );
}
