// 전시관리 뼈대 — 머리, 왼쪽 전시 그리드(조회 띠 없이), 오른쪽 폼 판. 실물: components/admin/effects-screen.
// 그리드는 fit 이 아니라 줄 수만큼 선다 — 지금 전시는 명예의 전당 1위 인트로 하나다
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminEffectsLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-20" />
      <MasterDetailSkeleton band={0} listWidth="440px" cols={3} rows={1} detail={{ action: true, sections: [[1, 2, 2]] }} />
    </SkeletonBody>
  );
}
