// 게임 목록 스켈레톤 — 위 막대(검색칸, 셀렉트 셋, 장르 칩 줄), 결과 수, 4열 타일 격자. games/page 와 같은 모양이다.
//
// 없을 때는 루트 스켈레톤(홈 모양)을 빌려 썼다. 경계 둘(이 파일과 페이지 안 Suspense)이 다른 모양이면
// 다른 화면에서 들어올 때마다 본문이 오며 화면이 통째로 다시 짜인다. 2026-11-16 가로 목록 카드에서 세로 타일로 바꿨다.
//
// 맨 위 빈 칸(높이 0): 실물 머리(PageHead menuScreen)는 제목을 감추고 껍데기를 contents 로 풀려 하지만, 같은 상자에 flex 도 붙어 있어
// 높이 0 짜리 칸으로 남고 페이지 틈(gap) 한 칸을 먹는다(2026-12-17 1280, 390 실측: 막대가 틈 하나만큼 내려와 있다). 뼈대도 같은 칸을 둬야 막대가 안 튄다.
// (list) 묶음 안인 이유(2026-12-17): games/ 바로 밑이면 이 뼈대가 상세(games/[slug])와 가격 변동 화면까지 감싸는 바깥 경계라,
// 다른 화면에서 상세로 들어갈 때 상세 뼈대보다 목록 뼈대(막대, 카드 격자)가 먼저 떴다(390, 1280 실측). (home) 과 같은 처리다.
import { GameGridSkeleton } from "@/components/game-card-skeleton";
import { SkeletonPage } from "@/components/ui/skeleton";
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { FilterBarSkeleton, ResultCountSkeleton } from "@/app/(public)/games/skeletons";

const SKELETON_CARDS = 12; // 1, 2, 3, 4열 모두 줄이 꽉 차는 수 — 실물 한 장(GAMES_PAGE_SIZE 24)의 첫 화면만 채우면 된다

export default function GamesLoading() {
  return (
    <SkeletonPage gap={18}>
      <div aria-hidden />
      <FilterBarSkeleton />
      <div className="flex flex-col gap-6">
        <ResultCountSkeleton />
        <GameGridSkeleton count={SKELETON_CARDS} gridClass={HOME_GRID_CLASS} />
      </div>
    </SkeletonPage>
  );
}
