// 명예의 전당 뼈대 — 기본 화면(이번 달 주목작)을 닮게: 머리(이름표, 제목, 설명, 단추), 탭 둘 + 달 고르기, 결과 자리, 각주.
// 결과 자리는 다시 조회 중 자리와 같은 뼈대(ranking-skeleton 의 RankingSkeleton: 1위 큰 판, 2, 3위 카드, 4~10위 줄)를 쓴다 —
// 실물 줄 격자, 판 클래스를 같이 쓰는 쪽이라 손으로 다시 그린 것보다 정확하다(2026-12-17).
// 탭은 각진 네모(NavChip square)라 알약으로 그리지 않는다. "내 게임은 지금" 줄은 개발자 본인에게만 서서 그리지 않는다.
import { Bone, SkeletonPage } from "@/components/ui/skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";
import { RankingSkeleton } from "@/app/(public)/hall-of-fame/ranking-skeleton";

export default function HallOfFameLoading() {
  return (
    <SkeletonPage gap={20}>
      <ScreenIntroSkeleton />
      {/* 탭과 달 고르기(page 의 NavPendingScope 첫 줄). 좁은 화면은 흰 판 하나에 반반 탭(회색 받침) + 판 폭 달 줄, 넓은 화면은 판 없이 한 줄 */}
      <div className="flex flex-col gap-1.5 rounded-[var(--radius-panel)] bg-surface p-1.5 shadow-hair md:flex-row md:items-center md:justify-between md:gap-3 md:bg-transparent md:p-0 md:shadow-none">
        <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-md)] bg-surface-2 p-1 md:flex md:gap-1.5 md:bg-transparent md:p-0">
          <Bone className="h-[37px] rounded-[var(--radius-sm)] md:h-[34px] md:w-[104px]" />
          <span className="flex h-[37px] items-center justify-center md:h-[34px] md:w-[86px]">
            <Bone className="h-3.5 w-16" />
          </span>
        </div>
        {/* 달 고르기(indie/month-stepper) — 이전, 달 이름 + 이번 달 딱지, 다음 */}
        <div className="flex h-10 items-center justify-between gap-3 px-3 md:h-11 md:w-[257px] md:rounded-full md:bg-surface md:shadow-hair">
          <Bone className="size-4" />
          <Bone className="h-5 w-32" />
          <Bone className="size-4" />
        </div>
      </div>
      <RankingSkeleton />
      <Bone className="my-[3px] h-3 w-80 max-w-full" />
    </SkeletonPage>
  );
}
