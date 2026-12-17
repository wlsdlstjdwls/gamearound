// 라운지 홈 뼈대 — 실물(app/(public)/lounge/page, 2026-11-30 기획안 v0.3 화면 1)과 같은 순서로 선다:
//   머리 판(indie/ladder/lounge-hero: 이름표, 두 줄 제목, 설명, 단추 둘 | 오른쪽 회색 "N월 주목작 마감까지 D-n" 판)
//   게임 성장 사다리(맞물린 네 칸) | 왼쪽: 급상승 인기글(갈래 탭 셋 + 줄 넷) | 오른쪽(360): 이번 주 승급 소식, 답변을 기다리는 글.
// 2026-12-17 실물에 다시 맞췄다: 11-30 에 걷은 머리(제목, 설명, 단추 둘)와 내 개발 현황, 이용 가이드 자리가 뼈대에 남아
//   실물이 올 때 화면 위가 통째로 바뀌었고, 머리 판과 사다리 칸이 회색 덩어리 한 장이라 로딩바처럼 보였다.
// 내 게임 현황(my-status)은 로그인한 사람에게만 서서 그리지 않는다. 주목작 판은 순위가 비었을 때의 두 줄로 그린다 — 판이 세로 가운데라 넓은 화면 높이는 같다.
// 게시판 홈 뼈대(community/home-skeleton)와 블록 머리, 급상승 줄 조각을 같이 쓴다(두 홈의 실물이 같은 news-blocks 다).
import { cn } from "@/lib/cn";
import { NEWS_BOX } from "@/components/community/news-blocks/parts";
import { NewsHeadSkeleton, RisingRowsSkeleton } from "@/components/community/home-skeleton";
import { LadderStripSkeleton } from "@/components/indie/ladder/skeletons";
import { Bone, repeat, SkeletonPage } from "@/components/ui/skeleton";

/** 급상승 갈래 탭 수(전체, 개발일지, 질문/피드백 — lounge/page 의 RisingTabs) */
const RISING_TABS = 3;
/** 오른쪽 두 판의 줄 수 — 답변을 기다리는 글은 실물 WAITING_ROWS 와 같은 셋, 승급 소식도 셋으로 맞춘다 */
const SIDE_ROWS = 3;

/** 머리 판(lounge-hero) — 실측 높이 390px 388, 1280px 286 */
function HeroSkeleton() {
  return (
    <div className={cn(NEWS_BOX, "grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center lg:gap-10")}>
      <div className="flex min-w-0 flex-col items-start gap-4">
        <div className="flex w-full flex-col gap-2">
          <Bone className="my-[3px] h-3 w-20" />
          {/* 제목 두 줄(24/30px, 줄 1.25) */}
          <div className="flex flex-col">
            <span className="flex h-[30px] items-center sm:h-[37.5px]">
              <Bone className="h-[22px] w-56 sm:h-7 sm:w-60" />
            </span>
            <span className="flex h-[30px] items-center sm:h-[37.5px]">
              <Bone className="h-[22px] w-48 sm:h-7 sm:w-52" />
            </span>
          </div>
          {/* 설명(14px, 줄 1.65) — 좁은 화면 세 줄, 넓은 화면 두 줄 */}
          <div className="flex w-full max-w-[560px] flex-col">
            <span className="flex h-[23px] items-center">
              <Bone className="h-3.5 w-full" />
            </span>
            <span className="flex h-[23px] items-center">
              <Bone className="h-3.5 w-full sm:w-1/2" />
            </span>
            <span className="flex h-[23px] items-center sm:hidden">
              <Bone className="h-3.5 w-2/3" />
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Bone className="h-9 w-[110px] rounded-[var(--radius-sm)]" />
          <Bone className="h-9 w-[110px] rounded-[var(--radius-sm)]" />
        </div>
      </div>
      <div className="flex flex-col gap-2.5 rounded-[var(--radius-md)] bg-surface-2/70 p-4">
        <div className="flex items-center justify-between gap-3">
          <Bone className="h-4 w-32" />
          <Bone className="h-[26px] w-14" />
        </div>
        <Bone className="my-[3px] h-3 w-4/5" />
        <Bone className="my-[3px] h-3 w-3/5" />
      </div>
    </div>
  );
}

/** 오른쪽 판 줄 — 승급 소식은 한 줄(게임 이름, 무슨 일 | 날짜), 기다리는 글은 제목과 회색 한 줄(실물 NewsRow, WaitingRow) */
function SideBox({ twoLine }: { twoLine: boolean }) {
  return (
    <div aria-hidden className={cn(NEWS_BOX, "divide-y divide-line-soft py-1")}>
      {repeat(SIDE_ROWS, (i) => (
        <div key={i} className={cn("flex px-4 py-2.5", twoLine ? "flex-col gap-0.5" : "items-center justify-between gap-2.5")}>
          <Bone className={cn("my-[3px] h-3.5", i % 2 === 0 ? "w-3/5" : "w-1/2")} />
          <Bone className={cn("my-[3px] h-3", twoLine ? "w-28" : "w-10")} />
        </div>
      ))}
    </div>
  );
}

export function LoungeHomeSkeleton() {
  return (
    <SkeletonPage gap={24}>
      <HeroSkeleton />
      <LadderStripSkeleton />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-2.5">
          <NewsHeadSkeleton title="w-24" narrowNote={1} link />
          {/* 갈래 탭(검은 알약 하나 + 흰 알약 둘, 높이 36) */}
          <div className="flex gap-1.5">
            {repeat(RISING_TABS, (i) => (
              <Bone key={i} className={cn("h-9 rounded-full", i === 0 ? "w-[60px]" : "w-[84px]")} />
            ))}
          </div>
          <RisingRowsSkeleton />
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2.5">
            <NewsHeadSkeleton title="w-28" />
            <SideBox twoLine={false} />
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-0.5">
              <NewsHeadSkeleton title="w-28" link />
              <Bone className="my-[3px] h-3 w-48" />
            </div>
            <SideBox twoLine />
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
