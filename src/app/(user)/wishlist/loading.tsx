// 찜 목록 뼈대 — 실물(page.tsx)과 같은 차례: 머리(제목은 메뉴 화면이라 감춤) 왼쪽 "찜한 게임 | 최근 본 게임" 각진 탭 둘,
// 오른쪽 정렬 칩 둘(좁은 화면은 탭 아래로 내려간다), 그 아래 "게임" 칸 머리와 찜 카드 격자.
// 탭은 찜한 게임 쪽으로 그린다 — 주소에 탭 값이 없으면 찜한 게임이 열린다(page 의 RECENT_TAB 주석).
// 카드 격자는 다시 조회 중 자리와 같은 WishlistGridSkeleton 이다(격자, 판, 표지 값을 실물과 같이 쓴다).
// 2026-12-17: 예전 뼈대는 제목 + "N개 중 M개 할인 중" 줄 + 가로 줄 목록이라 탭이 생긴 지금 실물과 머리부터 달랐다.
import { SEGMENT_ROW } from "@/components/ui/segment";
import { Bone, ChipsSkeleton, SkeletonPage } from "@/components/ui/skeleton";
import { WishlistGridSkeleton } from "@/components/wishlist/item-skeleton";

/** 탭 칸 수(찜한 게임, 최근 본 게임) */
const TABS = 2;
/** 정렬 칩 수(할인순, 추가순 — page 의 SORTS) */
const SORT_CHIPS = 2;

export default function WishlistLoading() {
  return (
    <SkeletonPage gap={26}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        {/* 탭 칸은 ui/segment 의 segmentClass 와 같은 높이 44, 모서리 4px */}
        <div className={`${SEGMENT_ROW} w-full sm:w-[360px]`}>
          {Array.from({ length: TABS }).map((_, i) => (
            <Bone key={i} className="h-11 rounded-[4px]" />
          ))}
        </div>
        <ChipsSkeleton count={SORT_CHIPS} className="shrink-0" />
      </div>
      <WishlistGridSkeleton />
    </SkeletonPage>
  );
}
