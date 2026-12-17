// 게임 목록의 뼈대. 첫 진입(loading.tsx)은 막대, 건수, 카드 격자 뼈대(FilterBarSkeleton, ResultCountSkeleton)를 세운다(2026-12-17 되살림, 사용자 "모든 화면이 스켈레톤이 기본").
// 거르기 막대 자리 잡기(FilterBarHold). 조건을 바꿔 다시 조회하는 동안은 결과 자리에 GamesResultsSkeleton 이 선다.
//
// 막대 뼈대는 실물 막대(game-filters/bar, components/upcoming-filter-bar)와 같은 판 클래스(FILTER_PANEL_CLASS), 같은 칸 클래스를 쓴다(2026-12-17).
// 전에는 넓은 화면에서 속이 빈 흰 판 하나였다 — 검색칸, 셀렉트 셋이 올 자리가 비어 있었고 판 높이도 잰 픽셀(64px)이라 실물(rem, 폭마다 다르다)과 어긋났다.
import { GameGridSkeleton } from "@/components/game-card-skeleton";
import { ChipBone, TextBone } from "@/components/skeleton-parts";
import { Bone } from "@/components/ui/skeleton";
import { FILTER_CHIP_ROW_CLASS, FILTER_PANEL_CLASS, FILTER_SELECT_CLASS } from "@/components/game-filters/constants";
import { cn } from "@/lib/cn";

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
      <ResultCountSkeleton />
      <GameGridSkeleton />
    </div>
  );
}

/*
 * 셀렉트 칸 셋(장르, 플랫폼, 정렬). 좁은 화면은 실물이 글자만큼 서서(shrink-0) 그 폭을 잰 값을 주고(390px 실측 90, 102, 75),
 * sm 부터는 실물과 같은 나눠 갖기(FILTER_SELECT_CLASS) + lg 고정 폭이다. 높이는 실물 bar 크기의 h-9, 모서리도 같다
 */
const SELECTS = [
  { phone: "w-[90px]", wide: "lg:w-[180px]" },
  { phone: "w-[102px]", wide: "lg:w-[180px]" },
  { phone: "w-[75px]", wide: "lg:w-[150px]" },
] as const;

/** "요즘 많이 찾는 장르" 칩 넷의 폭 — 실물 낱말(액션, 인디, RPG, 어드벤처) 길이를 잰 값 */
const TOP_GENRE_CHIPS = ["w-[52px]", "w-[52px]", "w-[54px]", "w-[76px]"] as const;

/**
 * 거르기 막대 뼈대 — 게임 목록, 출시 예정의 첫 진입(loading.tsx)이 쓴다.
 * chips: 둘째 줄(요즘 많이 찾는 장르 | 한국어 지원). 출시 예정은 그 줄을 세우지 않는다.
 * phoneSort: 좁은 화면에서 정렬 칸이 서는가. 출시 예정은 그 폭에서 정렬을 숨긴다(upcoming-filter-bar)
 */
export function FilterBarSkeleton({ chips = true, phoneSort = true }: { chips?: boolean; phoneSort?: boolean } = {}) {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <div className={cn(FILTER_PANEL_CLASS, "overflow-hidden")}>
        {/* 목록 안 검색칸 — 실물과 같은 바탕(bg-bg) 칸에 돋보기와 안내 글 자리. 좁은 화면에서는 실물처럼 걷는다 */}
        <span className="hidden h-9 min-w-0 flex-[1_1_100%] items-center gap-2 rounded-[var(--radius-sm)] bg-bg px-2.5 sm:flex lg:flex-[1_1_260px]">
          <Bone className="size-4 shrink-0 rounded-full" />
          <TextBone text="text-[16px]" bone="h-3.5 w-44" />
        </span>
        {SELECTS.map((s, i) => (
          <Bone
            key={i}
            className={cn(FILTER_SELECT_CLASS, "h-9 rounded-[var(--radius-sm)] sm:w-auto", s.phone, s.wide, !phoneSort && i === SELECTS.length - 1 && "max-sm:hidden")}
          />
        ))}
        {/* 초기화 단추 자리 — 실물도 넓은 화면에서는 안 보이게 자리만 잡는다(FILTER_RESET_IDLE). 판이 꺾이는 sm 폭에서 줄 나눔이 같아진다 */}
        <span className="hidden h-9 w-[90px] shrink-0 sm:invisible sm:block" />
      </div>
      {/* 좁은 화면은 장르 칩 줄을 숨긴다(game-filters/bar). 세일 칩이 있으면 실물은 그 폭에도 줄이 서지만 뼈대는 그걸 모른다 — 흔한 쪽(없음)에 맞춘다 */}
      {chips && (
        <div className={cn(FILTER_CHIP_ROW_CLASS, "max-sm:hidden")}>
          <TextBone text="mr-1 text-[13px]" bone="h-3 w-[110px]" />
          {TOP_GENRE_CHIPS.map((w, i) => (
            <ChipBone key={i} w={w} outline square />
          ))}
          <span className="flex-1" />
          <ChipBone w="w-[112px]" outline square />
        </div>
      )}
    </div>
  );
}

/** 결과 줄(page 의 Results 머리, 오른쪽 끝 건수). 실물 h2 와 같은 글자(15px, sm 17px)로 줄 높이를 세운다 */
export function ResultCountSkeleton() {
  return (
    <div aria-hidden className="flex justify-end">
      <TextBone text="text-[15px] font-extrabold sm:text-[17px]" bone="h-4 w-24 sm:h-[17px] sm:w-28" />
    </div>
  );
}
