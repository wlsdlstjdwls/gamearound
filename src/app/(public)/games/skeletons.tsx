// 게임 목록의 거르기 막대 자리 잡기. 2026-12-15 전에는 카드 격자, 결과 수, 막대 모양의 회색 뼈대(스켈레톤)를 세웠는데
// 기다리는 표시는 이제 결과 자리의 돌아가는 동그라미 하나다(components/ui/loader, 2026-12-14 사용자 확정).
// 2026-12-17 조건을 바꿔 다시 조회하는 동안만 결과 자리에 스켈레톤이 선다(사용자가 스켈레톤을 골랐다) — 아래 GamesResultsSkeleton.
import { BoneLine, GameGridSkeleton } from "@/components/game-card-skeleton";

/** 막대가 늦게 오면 결과가 한 줄만큼 밀려 내려간다 — 자리만 비워 둔다. 높이는 실물 막대(game-filters/bar)의 너비별 높이다 */
export function FilterBarHold() {
  return <div aria-hidden className="h-9 sm:h-[112px] lg:h-16" />;
}

/**
 * 조건을 바꿔 다시 조회하는 동안의 결과 자리(page 의 PendingResults). 실물 Results 와 같은 두 칸이다:
 * 오른쪽 끝 건수 제목(15px, 넓은 화면 17px 굵은 숫자)과 카드 격자. 틈(gap-6)도 실물 감싸개와 같다.
 * 쪽 번호는 그리지 않는다 — 한 화면 분량 카드 아래라 기다리는 동안 눈에 닿지 않는다
 */
export function GamesResultsSkeleton() {
  return (
    <div aria-hidden className="flex min-w-0 flex-col gap-6">
      <div className="flex justify-end">
        <BoneLine box="h-[23px] sm:h-[26px]" bone="h-4 w-20 sm:h-[17px] sm:w-24" />
      </div>
      <GameGridSkeleton />
    </div>
  );
}
