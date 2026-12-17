// 사용자별프로그램관리 뼈대 — 머리, 조회조건 띠(대상 계정, 복사할 계정, 복사 단추), 그 아래 네 칸: 메뉴 나무 판(250px), 권한 없는 프로그램 판,
// 부여, 회수 단추, 권한 있는 프로그램 판(480px). 실물: components/admin/grants/user-programs-screen. 두 목록과 나무는 화면 바닥까지 같은 높이로 선다.
// 제 뼈대가 없을 때는 대시보드 뼈대(admin/loading)를 빌려 기둥 넷이 떴다.
import { Bone, SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, GridSkeleton, PaneSkeleton, SearchBandSkeleton } from "@/components/admin/skeletons";
import { isMobileDevice } from "@/server/device";

/** 판 안 그리드 몸통 위아래에 쌓인 높이(px): 머리 60 + 사이 16 + 조회 띠 66 + 판 제목 띠 45 + 판 여백 22 + 그리드 머리 35 + 바닥 줄 28 + 상태줄 49 */
const FILL = 321;
/** 메뉴 나무 줄 수 — 상위메뉴와 그 아래 칸 */
const TREE_ROWS = 12;
/** 조회 띠 둘째 칸(복사할 계정)은 고정 폭 224px 이다 */
const BAND_WIDTHS = ["sm:w-44", "sm:w-56"];

export default async function AdminUserProgramsLoading() {
  const mobile = await isMobileDevice();
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-52" mobile={mobile} />
      <div className="flex flex-col gap-3">
        <SearchBandSkeleton items={2} widths={BAND_WIDTHS} mobile={mobile}>
          <Bone className="h-8 w-14" />
        </SearchBandSkeleton>
        <div className="grid items-start gap-3 lg:grid-cols-[250px_minmax(0,1fr)_auto_480px]">
          <PaneSkeleton className="lg:self-stretch">
            {Array.from({ length: TREE_ROWS }, (_, i) => (
              <Bone key={i} className={i % 4 === 0 ? "h-5 w-24" : "ml-4 h-4 w-28"} />
            ))}
          </PaneSkeleton>
          <PaneSkeleton>
            <GridSkeleton cols={3} check fill={FILL} mobile={mobile} />
          </PaneSkeleton>
          <div className="flex flex-row justify-center gap-2 lg:flex-col lg:self-center">
            <Bone className="size-10" />
            <Bone className="size-10" />
          </div>
          <PaneSkeleton>
            <GridSkeleton cols={3} check fill={FILL} mobile={mobile} />
          </PaneSkeleton>
        </div>
      </div>
    </SkeletonBody>
  );
}
