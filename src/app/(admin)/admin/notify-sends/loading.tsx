// 알림발송관리 뼈대 — 머리, 조회조건 띠(기간, 상태, 수단, 템플릿), 왼쪽 검색 줄 달린 발송 이력 그리드, 오른쪽 상세 판. 실물: components/admin/notify/sends-screen.
// 머리, 조회 띠, 그리드, 상세 판의 모양은 공통 뼈대(components/admin/skeletons)가 실물 껍데기를 따라 그린다. 여기는 이 화면의 값(목록 폭, 칸 수, 묶음)만 적는다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminNotifySendsLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-32" />
      <MasterDetailSkeleton band={4} bandWidths={["sm:w-[380px]"]} listWidth="620px" cols={5} search pager detail={{ sections: [[2, 2, 2]] }} />
    </SkeletonBody>
  );
}
