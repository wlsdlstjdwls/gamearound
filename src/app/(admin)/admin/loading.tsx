// 대시보드(업무 현황판) 뼈대 — 머리(기준 시각 글), 상위메뉴 기둥, 추이 그래프 판. 실물: app/(admin)/admin/page, components/admin/work-board, dashboard-trends.
// 기둥 수, 줄 수는 실물과 같다(workBoardShape). 프로그램관리에서 숨긴 화면의 줄은 판에서 빠지므로 뼈대도 같은 설정을 읽는다. 레이아웃이 이미 읽은 캐시라 기다림이 없다.
// 휴대폰은 실물이 할 일, 현황 두 판으로 접는다(work-board 의 MobileBoard) — 할 일 줄 수는 건수에 따라 달라 흔한 수로 세운다.
// /admin 아래 제 뼈대가 없는 화면도 이 경계를 받는다 — 새 화면을 만들면 그 폴더에 loading.tsx 를 같이 둔다.
import { Bone, SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, TrendChartSkeleton } from "@/components/admin/skeletons";
import { workBoardShape } from "@/components/admin/work-board";
import { getProgramSettings } from "@/server/services/admin-programs";
import { isMobileDevice } from "@/server/device";
import { panelClass } from "@/components/ui/page";

/** 휴대폰 판 둘(할 일, 현황)의 줄 수 */
const MOBILE_SHAPE = [3, 4];
/** 추이 그래프 수와 높이(dashboard-trends 의 CHART_HEIGHT 120px) */
const TREND_CHARTS = 3;

/** 기둥(상위메뉴) 하나 — 번호 배지 + 이름, 그 아래 줄들. 줄은 마우스 기기 36px 에 사이 2px, 터치 기기 40px 에 사이 4px */
function ColumnBone({ lines, numbered }: { lines: number; numbered: boolean }) {
  return (
    <div className={panelClass("flex flex-col gap-2 p-3")}>
      <div className="flex h-5 items-center gap-2 px-1">
        {numbered && <Bone className="size-5" />}
        <Bone className="h-4 w-20" />
      </div>
      <div className="flex flex-col gap-1 [@media(pointer:fine)]:gap-0.5">
        {Array.from({ length: lines }, (_, j) => (
          <Bone key={j} className="h-10 [@media(pointer:fine)]:h-9" />
        ))}
      </div>
    </div>
  );
}

export default async function AdminBoardLoading() {
  const [settings, mobile] = await Promise.all([getProgramSettings(), isMobileDevice()]);
  const shape = workBoardShape(settings);
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-24" path={false} note="w-40" mobile={mobile} />
      {mobile ? (
        <div className="flex flex-col gap-3">
          {MOBILE_SHAPE.map((lines, i) => (
            <ColumnBone key={i} lines={lines} numbered={false} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shape.map((lines, i) => (
            <ColumnBone key={i} lines={lines} numbered />
          ))}
        </div>
      )}
      <div className={panelClass("flex flex-col gap-2 p-3")}>
        <div className="flex items-center justify-between gap-2 px-1">
          <Bone className="h-4 w-24" />
          <Bone className="h-3.5 w-16" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: TREND_CHARTS }, (_, i) => (
            <TrendChartSkeleton key={i} height="h-[120px]" />
          ))}
        </div>
      </div>
    </SkeletonBody>
  );
}
