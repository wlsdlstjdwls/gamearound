// 출시예정 스켈레톤 — 실물(upcoming/page)의 마디 순서 그대로: 막대, 게임 카드 격자.
// 막대는 게임 목록과 같은 뼈대다(실물 막대가 같은 모양이라, 2026-12-30). 달 띠, 달 제목, 줄 목록 뼈대는 보기를 하나로 합치며 걷었다(page 머리 주석).
import { SkeletonPage } from "@/components/ui/skeleton";
import { GamesFilterBarSkeleton } from "@/app/(public)/games/skeletons";
import { UpcomingSkeleton } from "@/components/upcoming-skeleton";

export default function UpcomingLoading() {
  return (
    <SkeletonPage gap={20}>
      <GamesFilterBarSkeleton />
      <UpcomingSkeleton />
    </SkeletonPage>
  );
}
