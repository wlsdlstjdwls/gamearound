// 가로형 카드(game-list-card 의 GameListCard) 스켈레톤.
// 실물과 같은 껍데기, 그림 칸, 칸막이 상수를 쓴다 — 좁은 화면 두 칸 격자(그림 | 이름, 장르, 값)도, sm 부터의 세로 3단도 그대로 선다.
// 글자 줄은 game-card-skeleton 의 BoneLine 으로 줄 상자 안에 짧은 조각만 둔다(폭을 꽉 채운 막대 금지, 같은 파일 머리 주석).
import { Bone } from "@/components/ui/skeleton";
import { BoneLine } from "@/components/game-card-skeleton";
import { LIST_CARD_DIVIDER, LIST_CARD_RIGHT_CELL, LIST_CARD_SHELL, LIST_THUMB_CLASS } from "@/components/game-list-card";
import { cn } from "@/lib/cn";

export function GameListCardSkeleton() {
  return (
    <div className={cn(LIST_CARD_SHELL, "relative")}>
      <div className="flex min-w-0 gap-3 max-sm:contents sm:pb-3 sm:pr-9">
        <span className={LIST_THUMB_CLASS}>
          <Bone className="absolute inset-0 rounded-none" />
        </span>
        {/* 제목: 15px x 1.35. 실물은 두 줄까지 감싸지만 대개 한 줄이다 */}
        <div className={cn(LIST_CARD_RIGHT_CELL, "flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5 max-sm:pr-8 sm:gap-1")}>
          <BoneLine box="h-5" bone="h-[15px] w-3/4" />
        </div>
      </div>
      {/* 찜 하트 자리(실물 size-8 동그라미) */}
      <Bone className="absolute right-3 top-3 size-8 rounded-full" />

      {/* 장르 줄: 12.5px x 1.5 */}
      <div className={cn(LIST_CARD_DIVIDER, LIST_CARD_RIGHT_CELL, "flex items-center py-1 sm:min-h-[40px] sm:py-2.5")}>
        <BoneLine box="h-[19px]" bone="h-3 w-2/5" />
      </div>

      {/* 값 줄: 19px 굵은 숫자 하나, 카드 바닥에 붙는다 */}
      <div className={cn(LIST_CARD_DIVIDER, LIST_CARD_RIGHT_CELL, "mt-auto flex items-center sm:pt-3")}>
        <BoneLine box="h-7" bone="h-[18px] w-20" />
      </div>
    </div>
  );
}
