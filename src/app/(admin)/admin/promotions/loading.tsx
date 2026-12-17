// 광고노출관리 뼈대 — 머리, 조회조건 띠(자리, 상태, 출처, 대상게임), 왼쪽 체크 그리드와 회수 띠, 오른쪽 상세 판. 실물: components/admin/promotions-screen.
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminPromotionsLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-28" />
      <MasterDetailSkeleton band={4} listWidth="720px" cols={6} approval reason={false} pager detail={{ action: true, sections: [[1, 2, 2], [2, 2]] }} />
    </SkeletonBody>
  );
}
