// 결제/환불관리 뼈대 — 머리, 숫자 칸 넷, 조회조건 띠(상태, 할 일, 검색어), 결제 그리드(폭 전체), 그 아래 고른 결제의 묶음 둘(결제, 환불).
// 실물: app/(admin)/admin/payments/page(gap-5), components/admin/payments-screen. 목록, 상세가 나란히 서지 않고 위아래로 쌓인다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, GridSkeleton, SearchBandSkeleton, SectionsSkeleton, StatTilesSkeleton } from "@/components/admin/skeletons";
import { isMobileDevice } from "@/server/device";

/** 한 쪽 20줄(paging 20) 가운데 첫 화면에 보이는 만큼 */
const ROWS = 8;
/** 결제 그리드 값 칸 수 */
const COLS = 8;

export default async function AdminPaymentsLoading() {
  const mobile = await isMobileDevice();
  return (
    <SkeletonBody className="gap-5">
      <AdminHeadSkeleton width="w-36" mobile={mobile} />
      <StatTilesSkeleton />
      <div className="flex flex-col gap-3">
        <SearchBandSkeleton items={3} mobile={mobile} />
        <GridSkeleton rows={ROWS} cols={COLS} pager mobile={mobile} />
        <SectionsSkeleton sections={[[2, 2, 2, 2], [2, 1, 2]]} />
      </div>
    </SkeletonBody>
  );
}
