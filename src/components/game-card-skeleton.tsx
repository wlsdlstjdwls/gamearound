// 게임 카드(game-card 의 GameCard)와 그 격자의 스켈레톤 — 다시 조회하는 동안 결과 자리(ui/pending-swap)에 선다.
//
// 실물과 같은 껍데기 상수(GAME_CARD_SHELL, GAME_COVER_CLASS, GAME_CARD_BODY_X)와 같은 줄 높이를 쓴다 — 결과가 오는 순간
// 카드 자리와 글자 줄이 한 칸도 밀리지 않아야 "바뀌었다" 가 아니라 "채워졌다" 로 읽힌다.
// 글자 줄은 줄 상자(실물의 글자 크기 x 줄 간격)를 그대로 세우고 그 안에 글자 몸통만 한 조각을 짧게 둔다.
// 줄마다 폭을 꽉 채운 가는 막대를 세우면 로딩바처럼 읽힌다(2026-12-17 사용자) — 제목은 칸의 7할, 장르는 4할, 값은 낱말 하나 폭이다.
// 상태가 없어 서버 컴포넌트에서도 쓴다.
import { Bone, repeat } from "@/components/ui/skeleton";
import { GAME_CARD_BODY_X, GAME_CARD_SHELL, GAME_COVER_CLASS } from "@/components/game-card";
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { cn } from "@/lib/cn";

/** 한 화면 분량 — 넓은 화면 4열 두 줄. 더 세우면 결과가 오기 전 스크롤만 길어진다(ui/skeleton 의 repeat) */
export const GAME_GRID_SKELETON_COUNT = 8;

/**
 * 글자 한 줄 자리. box 는 실물 줄 상자의 높이(글자 크기 x 줄 간격), bone 은 그 안 글자 몸통의 높이와 폭이다.
 * 줄 상자를 따로 세우는 이유: 조각 높이를 줄 높이에 맞추면 글자보다 두꺼운 회색 띠가 된다
 */
export function BoneLine({ box, bone, className }: { box: string; bone: string; className?: string }) {
  return (
    <span aria-hidden className={cn("flex min-w-0 items-center", box, className)}>
      <Bone className={bone} />
    </span>
  );
}

/** GameCard 한 장. 커버(460:215), 제목 한 줄(끝에 찜 하트), 장르 한 줄, 배지 줄(비어도 자리), 값 줄 — 실물의 줄 순서와 높이 그대로다 */
export function GameCardSkeleton() {
  return (
    <div className={cn(GAME_CARD_SHELL, "relative")}>
      <span className={GAME_COVER_CLASS}>
        <Bone className="absolute inset-0 rounded-none" />
      </span>

      <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", GAME_CARD_BODY_X)}>
        {/* 제목: 16px x 1.35(넓은 화면 15px) */}
        {/* 줄 오른쪽 끝은 찜 하트 자리다(실물은 20px 하트) — 제목 조각과 같은 높이의 작은 네모로 둔다 */}
        <span aria-hidden className="flex min-w-0 items-center gap-1">
          <BoneLine box="h-[22px] sm:h-5" bone="h-4 w-[70%] sm:h-[15px]" className="flex-1" />
          <Bone className="size-4 shrink-0" />
        </span>
        {/* 장르: 실물도 h-5 줄이다 */}
        <BoneLine box="h-5" bone="h-3 w-2/5" />
        {/* 배지 줄: 실물도 대개 비어 있다 — 자리만 잡는다 */}
        <span aria-hidden className="mt-auto block h-5 pt-1" />
        {/* 값: 22px(넓은 화면 20px) 굵은 숫자 하나 */}
        <BoneLine box="h-8" bone="h-5 w-24 sm:h-[18px] sm:w-[88px]" />
      </div>
    </div>
  );
}

/**
 * GameCard 격자. gridClass 는 실물 격자와 같은 값을 넘긴다(lib/games/grid) — 칸 폭이 다르면 결과가 올 때 카드가 한 번 줄어든다.
 * 칸 하나는 실물과 같이 h-full 카드 하나다
 */
export function GameGridSkeleton({ count = GAME_GRID_SKELETON_COUNT, gridClass = HOME_GRID_CLASS }: { count?: number; gridClass?: string }) {
  return (
    <div aria-hidden className={gridClass}>
      {repeat(count, (i) => (
        <GameCardSkeleton key={i} />
      ))}
    </div>
  );
}
