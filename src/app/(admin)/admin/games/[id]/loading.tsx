// 게임 수정 뼈대 — 머리(게임 이름, 공개 화면 링크), 게임 묶음, 탭 여섯, 첫 탭(값 수정)의 왼쪽 그리드와 오른쪽 상세 판.
// 실물: components/admin/game-screen(index, fields-tab). 메뉴 표에 없는 화면이라 머리에 메뉴 위치 글이 없다.
import { Bone, SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, FormSectionSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

/** 탭 수 — 값 수정, 플랫폼, 참조, 별칭, 업그레이드, 이력 */
const TABS = 6;
/**
 * 그리드 위에 더 쌓인 높이(px): 게임 묶음 199(머리 41 + 줄 셋 136 + 여백 22) + 사이 12 + 탭 줄 41 + 탭 판 위아래 여백과 테두리 25.
 * 조회 띠가 없는 대신 이만큼이 그리드를 줄인다(skeletons/screens 의 extraFill)
 */
const ABOVE_GRID = 277;

export default function AdminGameLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-56" path={false} actions={["w-20"]} />
      <div className="flex flex-col gap-3">
        <FormSectionSkeleton rows={[1, 1, 2]} />
        <div className="flex min-w-0 flex-col">
          {/* 폴더 탭 — 고른 첫 탭만 흰 면이 판과 이어진다(screen/layout 의 ScreenTabs) */}
          <div className="flex gap-1 overflow-hidden border-b border-line-strong px-1 pt-px">
            {Array.from({ length: TABS }, (_, i) => (
              <div key={i} className={i === 0 ? "-mb-px flex h-10 shrink-0 items-center border border-line-strong border-b-surface bg-surface px-4" : "-mb-px flex h-10 shrink-0 items-center border border-line border-b-line-strong bg-surface-2 px-4"}>
                <Bone className="h-3.5 w-12" />
              </div>
            ))}
          </div>
          <div className="rounded-b-xl border border-t-0 border-line-strong bg-surface p-2.5 sm:p-3">
            <MasterDetailSkeleton band={0} listWidth="520px" cols={3} extraFill={ABOVE_GRID} detail={{ sections: [[2, 1, 1, 1]] }} />
          </div>
        </div>
      </div>
    </SkeletonBody>
  );
}
