// 수집현황 뼈대 — 머리(제목, 24시간 요약 두 줄, 수집이력조회 단추와 저장소 단추), 조회조건 띠, 왼쪽 스토어 그리드, 오른쪽 상세 판. 실물: app/(admin)/admin/sync/page, components/admin/sync-screen.
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminOverviewLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-20" note="w-64" actions={["w-28", "w-24"]} />
      <MasterDetailSkeleton listWidth="700px" cols={7} detail={{ action: true, sections: [[2, 2, 2], [1], [2, 2]] }} />
    </SkeletonBody>
  );
}
