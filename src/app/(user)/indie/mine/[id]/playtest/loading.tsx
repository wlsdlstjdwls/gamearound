// 플레이테스트 관리 뼈대 — 실물(page.tsx)과 같은 차례: 머리(제목, 설명, 오른쪽 "내 게임 통계로"), 모집 판, 접힌 지난 모집 띠.
// 모집 판은 가장 흔한 첫 화면인 "새 모집 열기" 폼 모양이다: 판 제목, 모집 이름 칸, 상세 칸, 인원 칸과 기간 칩이 나란한 줄, 꽉 찬 단추.
// 2026-12-03 사용자 "스켈레톤이 화면과 다르다": 같은 높이의 회색 판 둘이라 폼이 뜨는 순간 화면이 통째로 바뀌어 보였다.
import { FieldSkeleton, TextareaSkeleton } from "@/components/ui/form-skeleton";
import { sectionCardClass } from "@/components/ui/page";
import { Bone, ChipsSkeleton, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

/** 모집 기간 칩 수(7일, 14일, 30일 — lib/indie/playtest 의 PLAYTEST_DAY_OPTIONS) */
const DAY_CHIPS = 3;

export default function IndiePlaytestLoading() {
  return (
    <SkeletonPage gap={20} width="tight">
      <PageHeadSkeleton width="w-56" desc={1} action="w-24" />
      <div className={sectionCardClass("flex flex-col gap-5")}>
        <Bone className="h-[22px] w-32" />
        <FieldSkeleton label="w-16" />
        <TextareaSkeleton label="w-16" height="h-[150px]" />
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-x-6">
          <FieldSkeleton label="w-16" />
          <div className="flex flex-col gap-1.5">
            <Bone className="h-4 w-16" />
            <ChipsSkeleton count={DAY_CHIPS} />
          </div>
        </div>
        <Bone className="h-[46px] w-full rounded-[var(--radius-sm)]" />
      </div>
      <Bone className="h-14 w-full rounded-[var(--radius-panel)]" />
    </SkeletonPage>
  );
}
