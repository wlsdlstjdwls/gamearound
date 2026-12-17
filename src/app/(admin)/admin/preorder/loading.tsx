// 예약특전관리 뼈대 — 머리, 조회조건 띠(상태, 제목), 왼쪽 체크 그리드와 처리 띠, 오른쪽 상세 판(글, 연결, 특전 묶음). 실물: components/admin/preorder-screen.
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminPreorderLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-28" />
      <MasterDetailSkeleton listWidth="620px" cols={5} approval reason={false} pager detail={{ action: true, sections: [[1, 2], [1, 2], [1]] }} />
    </SkeletonBody>
  );
}
