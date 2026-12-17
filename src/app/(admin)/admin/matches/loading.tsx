// 스토어매칭승인관리 뼈대 — 머리(건수, 유사도 기준 글), 조회조건 띠, 왼쪽 체크 그리드와 처리 띠, 오른쪽 상세 판. 실물: components/admin/matches-screen.
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminMatchesLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-44" note="w-72" />
      <MasterDetailSkeleton listWidth="560px" cols={4} approval reason={false} pager detail={{ sections: [[1, 2], [1, 2]] }} />
    </SkeletonBody>
  );
}
