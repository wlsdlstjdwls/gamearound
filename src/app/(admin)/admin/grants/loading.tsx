// 프로그램별사용자권한관리 뼈대 — 머리, 조회조건 띠(상위메뉴, 이름, 계정), 왼쪽 좁은 프로그램 그리드(300px), 오른쪽 판 안 계정 권한 그리드.
// 실물: components/admin/grants/program-users-screen. 제 뼈대가 없을 때는 대시보드 뼈대(admin/loading)를 빌려 기둥 넷이 떴다.
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, GridSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

/** 관리자 계정 수 — 몇 명이다 */
const ACCOUNT_ROWS = 4;

export default function AdminGrantsLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-60" />
      <MasterDetailSkeleton band={3} listWidth="300px" cols={2} detail={{ body: <GridSkeleton rows={ACCOUNT_ROWS} cols={7} mobile={false} /> }} />
    </SkeletonBody>
  );
}
