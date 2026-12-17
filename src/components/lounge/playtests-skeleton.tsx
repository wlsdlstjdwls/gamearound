// 플레이테스트 뼈대 — 실물(app/(public)/lounge/playtests/page.tsx, 2026-11-30 기획안 v0.3 화면 2)과 같은 순서:
// 머리(이름표, 제목, 설명, "테스트 모집하기") | 왼쪽: 거르기 칩 셋, 카드 2열(카드 안 칸막이 아래 모집 이름, 막대, "피드백 | 마감" 줄과 참여 알약)
// | 오른쪽(340): "내 게임 테스트 모집하기" 판(번호 셋 + 꽉 찬 단추), "방금 올라온 피드백" 판(줄 넷).
// 2026-12-17 오른쪽을 회색 덩어리 한 장에서 실물의 두 판으로 바꿨다. 맨 위 광고 마디는 걸린 것이 있을 때만 서서 그리지 않는다.
// 화면의 loading 과 라운지 loading(바깥에서 바로 들어올 때 먼저 서는 경계)이 같이 쓴다.
import { NEWS_BOX } from "@/components/community/news-blocks/parts";
import { NewsHeadSkeleton } from "@/components/community/home-skeleton";
import { IndieCardSkeleton } from "@/components/indie/indie-card";
import { Bone, repeat, SkeletonPage } from "@/components/ui/skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";
import { cn } from "@/lib/cn";

const SKELETON_CARDS = 4; // 2열 두 줄
/** 거르기 칩(전체, 모집 중, 마감 임박 — 숫자 꼬리 포함) 폭 */
const FILTER_CHIPS = ["w-[60px]", "w-[78px]", "w-[86px]"];
/** 모집하기 판 단계 수 — 실물 PLAYTEST_MESSAGES.hostSteps 의 셋 */
const HOST_STEPS = 3;
/** 피드백 줄 수 — 실물 FEEDBACK_ROWS 와 같다 */
const FEEDBACK_ROWS = 4;

/** 카드 바닥 묶음(page 의 Footer) — 모집 이름(13.5px), 진행 줄과 6px 막대, 피드백 | 마감 줄과 "참여하기" 알약 */
const CARD_FOOTER = (
  <div className="flex flex-col gap-2">
    <Bone className="my-[3px] h-3.5 w-3/5" />
    <div className="flex flex-col gap-1">
      <div className="flex justify-between">
        <Bone className="my-[3px] h-3 w-12" />
        <Bone className="my-[3px] h-3 w-10" />
      </div>
      <Bone className="h-1.5 w-full rounded-full" />
    </div>
    <div className="flex items-center justify-between gap-2">
      <Bone className="h-3 w-36" />
      <Bone className="h-[26px] w-16 rounded-lg" />
    </div>
  </div>
);

export function PlaytestsSkeleton() {
  return (
    <SkeletonPage gap={22}>
      <ScreenIntroSkeleton />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex gap-1.5">
            {FILTER_CHIPS.map((w) => (
              <Bone key={w} className={cn("h-8 rounded-full", w)} />
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {repeat(SKELETON_CARDS, (i) => (
              <IndieCardSkeleton key={i} footer={CARD_FOOTER} />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2.5">
            <NewsHeadSkeleton title="w-44" />
            <div className={cn(NEWS_BOX, "flex flex-col gap-3.5 p-4")}>
              <div className="flex flex-col gap-3">
                {repeat(HOST_STEPS, (i) => (
                  <div key={i} className="flex gap-3">
                    <Bone className="size-6 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <Bone className="my-[3px] h-3.5 w-32" />
                      <Bone className="my-[2.5px] h-3 w-44" />
                    </div>
                  </div>
                ))}
              </div>
              <Bone className="h-9 w-full rounded-[var(--radius-sm)]" />
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <NewsHeadSkeleton title="w-32" />
            <div className={cn(NEWS_BOX, "divide-y divide-line-soft")}>
              {repeat(FEEDBACK_ROWS, (i) => (
                <div key={i} className="flex flex-col gap-0.5 px-4 py-3">
                  <Bone className={cn("my-[3px] h-3.5", i % 2 === 0 ? "w-4/5" : "w-3/5")} />
                  <Bone className="my-[3px] h-3 w-32" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
