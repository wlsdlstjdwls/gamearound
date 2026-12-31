// 명예의 전당 뼈대 — 머리(이름표, 제목, 설명), 달 줄, 그 달 순위, 각주.
// 달 줄은 실물과 같은 칸 값(indie/fame-months 의 FameMonthsSkeleton), 순위는 다시 조회 중 자리와 같은 뼈대(ranking-skeleton)를 쓴다 —
// 실물 격자, 판 클래스를 같이 쓰는 쪽이라 손으로 다시 그린 것보다 정확하다(2026-12-17).
// 확정된 달이 없으면 실물은 달 줄을 세우지 않지만 뼈대는 내용을 모르고 서야 해서 자주 서는 모양(달 줄 있음)을 그린다. "내 게임은 지금" 줄은 개발자 본인에게만 서서 그리지 않는다.
import { SkeletonPage } from "@/components/ui/skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";
import { FameMonthsSkeleton } from "@/components/indie/fame-months";
import { RankingSkeleton } from "@/app/(public)/hall-of-fame/ranking-skeleton";

export default function HallOfFameLoading() {
  return (
    <SkeletonPage gap={20}>
      <ScreenIntroSkeleton action={false} narrowLeadLines={0} />
      <FameMonthsSkeleton />
      <RankingSkeleton />
    </SkeletonPage>
  );
}
