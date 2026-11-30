// 플레이테스트 뼈대 — 실물(page.tsx, 2026-11-30 기획안 v0.3 화면 2)과 같은 순서:
// 머리(설명 + "테스트 모집하기", menuScreen leadRow) | 왼쪽: 거르기 칩 셋, 카드 2열 | 오른쪽(340): 모집하기 판, 방금 올라온 피드백.
// 카드 아래 모집 이름, 막대, "피드백 | 마감" 줄은 카드 뼈대에 붙여 그린다. 맨 위 광고 마디는 걸린 것이 있을 때만 서서 그리지 않는다.
import { IndieCardSkeleton } from "@/components/indie/indie-card-skeleton";
import { Bone, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const SKELETON_CARDS = 4; // 2열 두 줄

export default function PlaytestsLoading() {
  return (
    <SkeletonPage gap={22}>
      <PageHeadSkeleton menuScreen leadRow leadLines={2} width="w-36" desc={1} action="w-[112px]" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex gap-1.5">
            <Bone className="h-8 w-14 rounded-full" />
            <Bone className="h-8 w-16 rounded-full" />
            <Bone className="h-8 w-[72px] rounded-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: SKELETON_CARDS }).map((_, i) => (
              <IndieCardSkeleton key={i} />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2.5">
          <Bone className="h-[22px] w-40" />
          <Bone className="h-[236px] rounded-[var(--radius-md)]" />
        </div>
      </div>
    </SkeletonPage>
  );
}
