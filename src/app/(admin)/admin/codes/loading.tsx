// 공통코드관리 뼈대 — 머리, 조회조건 띠(그룹명, 사용여부), 왼쪽 그룹 그리드, 오른쪽 상세 판(그룹 묶음, 코드 그리드, 코드 묶음).
// 실물: components/admin/codes-screen(GroupForm, CodeList, CodeForm). 상세 몸통에 그리드가 끼어 몸통을 통째로 넘긴다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, FormSectionSkeleton, GridSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

/** 고른 그룹의 코드 줄 수 — 그룹 하나에 코드가 너댓 개다 */
const CODE_ROWS = 5;

export default function AdminCodesLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-32" />
      <MasterDetailSkeleton
        listWidth="480px"
        cols={4}
        detail={{
          body: (
            <div className="flex flex-col gap-3">
              <FormSectionSkeleton rows={[1, 1, 2, 2]} />
              {/* 상세 안 그리드는 휴대폰에서 그려지지 않는다(상세가 시트로 빠진다) */}
              <GridSkeleton rows={CODE_ROWS} cols={5} search mobile={false} />
              <FormSectionSkeleton rows={[1, 2, 2, 1]} index={1} />
            </div>
          ),
        }}
      />
    </SkeletonBody>
  );
}
