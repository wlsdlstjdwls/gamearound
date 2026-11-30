"use client";
// 인디 목록 뼈대 — 제목과 설명, 명예의 전당 안내 판, 검색칸 줄, 인디 카드 격자(1, 2, 3, 4열, 목업처럼 넓은 화면 한 줄 넷).
// 높이는 2026-11-20 실측(390px: 설명 21, 안내 판 106 / 1440px: 머리 63, 안내 판 67, 검색칸 40, 틈 20). 단계 칩은 화면에서 걷혀(2026-11-16) 뼈대에서도 뺐다
// 카드 한 장의 뼈대는 슈퍼루키, 플레이테스트와 같이 쓴다(components/indie/indie-card-skeleton).
// 허브(/indie/hub)는 이 경계 안이라 경로를 보고 허브 뼈대를 고른다(2026-11-30, components/indie/ladder/skeletons 머리 주석)
import { usePathname } from "next/navigation";
import { IndieHubSkeleton } from "@/components/indie/ladder/skeletons";
import { ROUTES } from "@/lib/routes";
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { IndieCardSkeleton } from "@/components/indie/indie-card-skeleton";
import { Bone, SkeletonPage } from "@/components/ui/skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";

const SKELETON_CARDS = 8; // 4열 두 줄 — 첫 화면만 채우면 된다

export default function IndieLoading() {
  const pathname = usePathname();
  if (pathname === ROUTES.indieHub) return <IndieHubSkeleton />;
  return (
    <SkeletonPage gap={20}>
      {/* 머리는 허브와 같은 꼴(이름표, 제목, 설명, 단추) — 2026-11-30 실물 따라 바꿨다 */}
      <ScreenIntroSkeleton />
      <Bone className="h-[106px] rounded-[var(--radius-md)] sm:h-[67px]" />
      {/* 검색칸 줄 — 좁은 화면(650 이하)은 화면처럼 걷는다(머리띠 칸이 인디를 찾는다, components/search-box) */}
      <div className="flex justify-end max-tab:hidden">
        <Bone className="h-10 w-full rounded-xl md:w-[322px]" />
      </div>
      <div className={HOME_GRID_CLASS}>
        {Array.from({ length: SKELETON_CARDS }).map((_, i) => (
          <IndieCardSkeleton key={i} phoneRow />
        ))}
      </div>
    </SkeletonPage>
  );
}
