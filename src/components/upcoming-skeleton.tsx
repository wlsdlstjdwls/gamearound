// 출시예정 본문의 뼈대 — loading.tsx(다른 화면에서 들어올 때)와 다시 조회 중(PendingRegion)이 같이 쓴다.
// 실물(upcoming/page)의 본문은 게임 카드 격자 하나다(2026-12-30 보기를 하나로 합쳤다). 그 전의 월별 줄 뼈대는 같이 걷었다.
import { GameGridSkeleton } from "@/components/game-card-skeleton";

export function UpcomingSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-5">
      <GameGridSkeleton />
    </div>
  );
}

/** 결과 자리에 넘기는 스켈레톤(조건, 쪽을 바꾸는 동안) */
export function UpcomingPendingSkeleton() {
  return <UpcomingSkeleton />;
}
