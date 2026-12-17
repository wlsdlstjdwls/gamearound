// 멤버십회원관리 뼈대 — 머리(결제/환불관리로 가는 단추), 숫자 칸 넷, 조회조건 띠, 왼쪽 회원 그리드, 오른쪽 상세(이름 줄 + 묶음 셋).
// 실물: app/(admin)/admin/memberships/page(gap-5), components/admin/memberships-screen. 그리드는 fit 이 아니라 회원 수만큼 선다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton, StatTilesSkeleton } from "@/components/admin/skeletons";

/** 시범 단계라 가입자는 몇 줄이다 */
const ROWS = 4;

export default function AdminMembershipsLoading() {
  return (
    <SkeletonBody className="gap-5">
      <AdminHeadSkeleton width="w-36" actions={["w-28"]} />
      <StatTilesSkeleton />
      <MasterDetailSkeleton cols={4} rows={ROWS} pager detail={{ title: false, name: true, sections: [[2], [2, 2], [2, 1, 2]] }} />
    </SkeletonBody>
  );
}
