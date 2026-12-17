// 알림템플릿관리 뼈대 — 머리, 조회조건 띠, 왼쪽 템플릿 그리드, 오른쪽 상세 판(묶음 둘 + 미리 보기 기둥). 실물: components/admin/notify/templates-screen.
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminNotifyTemplatesLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-36" />
      <MasterDetailSkeleton band={4} listWidth="520px" cols={4} detail={{ action: true, aside: true, sections: [[1, 2, 1, 2, 1], [1]] }} />
    </SkeletonBody>
  );
}
