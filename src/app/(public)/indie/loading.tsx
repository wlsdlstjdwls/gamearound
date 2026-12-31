"use client";
// 인디 게임 화면 뼈대 — 이번 달 1위 판과 새로 나온 게임 줄, 필터 막대, 인디 카드 격자(1, 2, 3, 4열, 좁은 화면은 가로 줄 카드).
// 맨 위 한 줄은 실물과 같은 값(components/indie/spotlight 의 IndieSpotlightSkeleton)을 쓴다. 순위가 빈 달에는 실물이 그 줄을 세우지 않지만
//   뼈대는 내용을 모르고 서야 해서 자주 서는 모양 하나를 그린다. 명예의 전당 안내 판은 화면에서 걷혀(2026-12-30) 뼈대에서도 뺐다.
// 카드 한 장의 뼈대는 다시 조회 중 자리와 같이 쓴다(components/indie/indie-card 의 IndieCardSkeleton).
// 게임 상세는 이 경계 안이라 경로를 보고 그 뼈대를 고른다(components/indie/detail-skeleton)
import { usePathname } from "next/navigation";
import { IndieSpotlightSkeleton } from "@/components/indie/spotlight";
import { IndieDetailSkeleton } from "@/components/indie/detail-skeleton";
import { ROUTES } from "@/lib/routes";
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { IndieCardSkeleton } from "@/components/indie/indie-card";
import { Bone, repeat, SkeletonPage } from "@/components/ui/skeleton";

const SKELETON_CARDS = 8; // 4열 두 줄 — 첫 화면만 채우면 된다
export default function IndieLoading() {
  const pathname = usePathname();
  // 게임 상세(/indie/<slug>)도 이 경계 안이다 — 바깥에서 바로 들어오면 이 경계가 먼저 서서 목록 격자가 떴다(2026-12-17)
  if (pathname !== ROUTES.indie) return <IndieDetailSkeleton />;
  return (
    <SkeletonPage gap={20}>
      <IndieSpotlightSkeleton />
      {/* 필터 막대(indie/list-filter-bar): 폭을 다 쓰는 검색 한 줄(좁은 화면은 걷는다), 그 아래 장르, 플랫폼 칸과 오른쪽 결과 수, 정렬 */}
      <div className="flex flex-col gap-3">
        <Bone className="h-10 w-full rounded-xl max-tab:hidden" />
        <div className="flex items-center gap-2">
          <Bone className="h-9 w-[72px] rounded-[var(--radius-sm)]" />
          <Bone className="h-9 w-[84px] rounded-[var(--radius-sm)]" />
          <Bone className="ml-auto h-3.5 w-10" />
          <Bone className="h-3.5 w-14" />
        </div>
      </div>
      <div className={HOME_GRID_CLASS}>
        {repeat(SKELETON_CARDS, (i) => (
          <IndieCardSkeleton key={i} phoneRow />
        ))}
      </div>
    </SkeletonPage>
  );
}
