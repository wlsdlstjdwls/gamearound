// 수집이력조회 뼈대 — 머리, 조회조건 띠(스토어, 상태), 왼쪽 실행 그리드, 오른쪽 상세 판(실행, 발견, 오류 묶음). 실물: components/admin/sync-logs-screen.
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function SyncLogsLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-32" />
      <MasterDetailSkeleton listWidth="728px" cols={7} pager detail={{ action: true, sections: [[2, 2, 2], [2], [1]] }} />
    </SkeletonBody>
  );
}
