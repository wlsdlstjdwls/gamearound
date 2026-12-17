// 관리자 영역 폴백 뼈대 — 관리자 레이아웃 바로 아래 경계. /admin 아래는 admin/loading(대시보드)과 화면마다의 뼈대가 더 가까워 여기를 쓰지 않고,
// 입점승인관리(/shops/admin)와 /admin 사이를 오갈 때처럼 (admin) 바로 아래 칸이 바뀌는 이동에서만 뜬다.
//
// 없을 때 무슨 일이 벌어졌냐면: 관리자 화면은 전부 force-dynamic 이라 메뉴를 누르면 서버가
// 다 그릴 때까지 아무 일도 일어나지 않았고, 가장 가까운 로딩 경계가 루트(app/loading.tsx)라
// 마침내 뜨는 것도 메뉴까지 통째로 지운 홈 모양 스켈레톤이었다. 이 파일이 관리자 레이아웃 곁((admin))에 있으면
// 경계가 본문으로 내려온다 — 메뉴는 그대로 있고 본문만 바뀐다.
//
// 모양은 관리 화면에서 가장 흔한 꼴 — 머리, 조회조건 띠, 왼쪽 그리드, 오른쪽 상세 판(components/admin/screen/layout 머리 주석).
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton />
      <MasterDetailSkeleton listWidth="560px" cols={4} pager detail={{ sections: [[1, 2], [1, 2]] }} />
    </SkeletonBody>
  );
}
