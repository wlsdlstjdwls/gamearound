// 검색 결과(app/(public)/search/page)를 다시 조회하는 동안의 스켈레톤 — 정렬 칩을 눌렀을 때 결과 자리(PendingRegion)에 선다.
// 실물처럼 칸 하나에 두 카드를 두고 폭으로 하나만 세운다: 좁은 화면은 가로형 카드, sm 부터는 세로 카드(lib/games/grid 의 SEARCH_CARD_*).
// 결과 아래 "찾는 게임이 없나요" 상자는 그리지 않는다 — 한 화면 분량의 카드 아래라 기다리는 동안 눈에 닿지 않는다.
import { GameCardSkeleton, GAME_GRID_SKELETON_COUNT } from "@/components/game-card-skeleton";
import { GameListCardSkeleton } from "@/components/game-list-card-skeleton";
import { repeat } from "@/components/ui/skeleton";
import { HOME_GRID_CLASS, SEARCH_CARD_PHONE, SEARCH_CARD_WIDE } from "@/lib/games/grid";

export function SearchResultsSkeleton() {
  return (
    <div aria-hidden className={HOME_GRID_CLASS}>
      {repeat(GAME_GRID_SKELETON_COUNT, (i) => (
        <div key={i}>
          <div className={SEARCH_CARD_PHONE}>
            <GameListCardSkeleton release />
          </div>
          <div className={SEARCH_CARD_WIDE}>
            <GameCardSkeleton />
          </div>
        </div>
      ))}
    </div>
  );
}
