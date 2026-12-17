"use client";
// 인디 목록 뼈대 — 머리(이름표, 제목, 설명, 단추), 명예의 전당 안내 판, 검색칸 줄, 인디 카드 격자(1, 2, 3, 4열, 좁은 화면은 가로 줄 카드).
// 안내 판은 흰 판 안에 트로피 동그라미, 제목과 설명, 오른쪽 "명예의 전당 보기"(좁은 화면 꺾쇠)다 — 2026-12-17 회색 덩어리 한 장에서 실물 모양으로 바꿨다.
//   높이는 실물 줄 높이로 선다(390px: 설명 세 줄 106 / 1280px: 한 줄 67).
// 검색 줄은 칸(260) + 검색 단추 둘이다. 단계 칩은 화면에서 걷혀(2026-11-16) 뼈대에서도 뺐다.
// 카드 한 장의 뼈대는 다시 조회 중 자리와 같이 쓴다(components/indie/indie-card 의 IndieCardSkeleton).
// 허브(/indie/hub)와 게임 상세는 이 경계 안이라 경로를 보고 그 뼈대를 고른다(2026-11-30, components/indie/ladder/skeletons 머리 주석)
import { usePathname } from "next/navigation";
import { IndieHubSkeleton } from "@/components/indie/ladder/skeletons";
import { IndieDetailSkeleton } from "@/components/indie/detail-skeleton";
import { ROUTES } from "@/lib/routes";
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { IndieCardSkeleton } from "@/components/indie/indie-card";
import { Bone, repeat, SkeletonPage } from "@/components/ui/skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";

const SKELETON_CARDS = 8; // 4열 두 줄 — 첫 화면만 채우면 된다
/** 안내 판 설명(13px, 줄 19.5)이 좁은 화면에서 꺾이는 줄 수(2026-12-17 390px 실측) */
const BANNER_NARROW_LINES = 3;

export default function IndieLoading() {
  const pathname = usePathname();
  if (pathname === ROUTES.indieHub) return <IndieHubSkeleton />;
  // 게임 상세(/indie/<slug>)도 이 경계 안이다 — 바깥에서 바로 들어오면 이 경계가 먼저 서서 목록 격자가 떴다(2026-12-17)
  if (pathname !== ROUTES.indie) return <IndieDetailSkeleton />;
  return (
    <SkeletonPage gap={20}>
      <ScreenIntroSkeleton />
      {/* 명예의 전당 안내 판(indie/page 의 Link) */}
      <div className="flex items-center gap-3 rounded-[var(--radius-md)] bg-surface px-4 py-3 shadow-hair">
        <span className="size-9 shrink-0 rounded-full bg-acc-soft" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Bone className="my-1 h-3.5 w-40" />
          {repeat(BANNER_NARROW_LINES, (i) => (
            <span key={i} className={i === 0 ? "flex h-[19.5px] items-center" : "flex h-[19.5px] items-center sm:hidden"}>
              <Bone className={i === BANNER_NARROW_LINES - 1 ? "h-3 w-1/3" : "h-3 w-full sm:w-[460px]"} />
            </span>
          ))}
        </span>
        <Bone className="hidden h-3.5 w-24 shrink-0 sm:block" />
      </div>
      {/* 검색칸 줄 — 좁은 화면(650 이하)은 화면처럼 걷는다(머리띠 칸이 인디를 찾는다, components/search-box) */}
      <div className="flex justify-end gap-1.5 max-tab:hidden">
        <Bone className="h-10 w-full rounded-xl md:w-[260px]" />
        <Bone className="h-10 w-[62px] shrink-0 rounded-xl" />
      </div>
      <div className={HOME_GRID_CLASS}>
        {repeat(SKELETON_CARDS, (i) => (
          <IndieCardSkeleton key={i} phoneRow />
        ))}
      </div>
    </SkeletonPage>
  );
}
