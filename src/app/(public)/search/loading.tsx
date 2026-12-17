// 검색 결과 스켈레톤 — 제목("검색어" 검색 결과) + 건수, 오른쪽 정렬 칩 넷, 결과 격자.
//
// 실물(search/page)은 목록 화면과 달리 필터 기둥이 없고 홈과 같은 4열 격자(HOME_GRID_CLASS)를 쓴다.
// 제목과 정렬 칩이 한 줄에 서는 배치를 그대로 잡아야 결과가 올 때 격자가 아래로 밀리지 않는다.
// 결과 격자는 다시 조회 중 자리와 같은 뼈대(components/search/results-skeleton)다 — 좁은 화면 가로형 카드, sm 부터 세로 카드.
// 2026-12-17 정렬 칩을 넷으로(실물 SORTS: 출시일순, 관련도순, 할인율순, 가격순), 제목 줄을 실물 글자 높이로 맞췄다.
import { ChipBone, ChipTextBone, PageTitleBone } from "@/components/skeleton-parts";
import { SearchResultsSkeleton } from "@/components/search/results-skeleton";
import { SkeletonPage } from "@/components/ui/skeleton";

/** 정렬 칩 넷 — 고른 첫 칩(출시일순, 면 있는 알약)의 폭과 나머지 맨 글자 칩(관련도순, 할인율순, 가격순)의 글자 폭. 실물을 잰 값 */
const SORT_ON_W = "w-[66px]";
const SORT_REST_W = ["w-12", "w-12", "w-9"] as const;

export default function SearchLoading() {
  return (
    <SkeletonPage gap={22}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
        <PageTitleBone width="w-56" note="w-10" />
        <div className="flex gap-1">
          {/* 고른 칩(출시일순)만 면이고 나머지는 맨 글자 칩이다 */}
          <ChipBone w={SORT_ON_W} />
          {SORT_REST_W.map((w, i) => (
            <ChipTextBone key={i} w={w} />
          ))}
        </div>
      </div>
      <SearchResultsSkeleton />
    </SkeletonPage>
  );
}
