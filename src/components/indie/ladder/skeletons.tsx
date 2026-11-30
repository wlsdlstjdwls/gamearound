// 인디게임 허브, 성장 사다리 뼈대(2026-11-30). 각 폴더의 loading.tsx 가 경로를 보고 고른다 —
// 허브는 /indie 의 loading 경계 안이라, 고르지 않으면 모든 인디 게임 목록의 카드 격자가 대신 떴다(뼈대는 실물과 같게).
// 높이는 실물 마디의 줄 높이를 따른다: 머리 설명 한 줄, 숫자 칸(88), 순위 줄(약 72), 카드, 흰 판 두 칸.
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { IndieCardSkeleton } from "@/components/indie/indie-card-skeleton";
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

const HEAD = (
  <div className="flex items-center justify-between gap-3">
    <Bone className="h-[18px] w-72 max-w-[60%]" />
    <Bone className="h-9 w-28 rounded-xl" />
  </div>
);

function SectionHeadBone() {
  return <Bone className="h-[22px] w-40" />;
}

export function IndieHubSkeleton() {
  return (
    <SkeletonPage gap={26}>
      {HEAD}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Bone key={i} className="h-[88px] rounded-[var(--radius-md)] sm:h-[92px]" />
        ))}
      </div>
      <div className="flex flex-col gap-2.5">
        <SectionHeadBone />
        {Array.from({ length: 5 }).map((_, i) => (
          <Bone key={i} className="h-[66px] rounded-[var(--radius-md)] sm:h-[78px]" />
        ))}
      </div>
      <div className="flex flex-col gap-2.5">
        <SectionHeadBone />
        <div className={HOME_GRID_CLASS}>
          {Array.from({ length: 3 }).map((_, i) => (
            <IndieCardSkeleton key={i} phoneRow />
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}

export function LadderSkeleton() {
  return (
    <SkeletonPage gap={24}>
      <Bone className="h-[18px] w-[min(560px,90%)]" />
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Bone key={i} className="h-[180px] rounded-[var(--radius-md)] lg:h-[120px]" />
        ))}
      </div>
    </SkeletonPage>
  );
}

/** 성장 사다리 한 줄(strip) 자리 — 머리 한 줄 + 칸 넷(좁은 폭 2열 두 줄 107, 넓은 폭 4열 90, 2026-11-30 실측) */
export function LadderStripSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <Bone className="h-[22px] w-32" />
        <Bone className="h-4 w-24" />
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Bone key={i} className="h-[107px] rounded-[var(--radius-md)] lg:h-[90px]" />
        ))}
      </div>
    </div>
  );
}
