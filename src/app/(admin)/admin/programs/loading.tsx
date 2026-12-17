// 프로그램관리 뼈대 — 머리, 조회조건 띠(상위메뉴, 이름, 노출, 사용), 폭 전체를 쓰는 검색 줄 달린 프로그램 그리드. 실물: components/admin/programs-screen.
// 제 뼈대가 없을 때는 대시보드 뼈대(admin/loading)를 빌려 기둥 넷이 떴다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, GridSkeleton, SearchBandSkeleton } from "@/components/admin/skeletons";
import { isMobileDevice } from "@/server/device";

/**
 * 그리드 몸통 위아래에 쌓인 높이(px): 머리 60 + 사이 16 + 조회 띠 66 + 검색 줄 49 + 그리드 머리 35 + 바닥 줄 28 + 상태줄 49.
 * 홀로 선 그리드라 실물은 채우지 않고 줄 수만큼 서지만, 프로그램이 서른 줄 남짓이라 늘 이 높이에 닿는다
 */
const FILL = 303;

export default async function AdminProgramsLoading() {
  const mobile = await isMobileDevice();
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-28" mobile={mobile} />
      <div className="flex flex-col gap-3">
        <SearchBandSkeleton items={4} mobile={mobile} />
        <GridSkeleton cols={6} search fill={FILL} mobile={mobile} />
      </div>
    </SkeletonBody>
  );
}
