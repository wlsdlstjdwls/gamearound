// 출시예정 스켈레톤 — 실물(upcoming/page)의 마디 순서 그대로: 머리, 막대, 달 띠(60px), 달 제목, 날짜순 줄 목록.
//
// 2026-11-11 전에는 머리와 막대 없이 달 띠 + 카드 격자였다. 실물의 날짜순 목록은 한 줄에 하나인 줄이라
// 본문이 오는 순간 격자가 줄로 바뀌고 머리, 막대만큼 아래로 밀렸다(사용자 "로딩은 한 줄에 2~3개씩인데"). 마디 뼈대는 ./skeletons.
// 달 띠는 sticky 띠라 높이(--month-nav-h)를 그대로 잡는다. 띠의 좌우 넘침(-mx)도 실물과 같게 둔다.
// 2026-12-17 막대를 게임 목록과 같은 공용 뼈대(FilterBarSkeleton)로 모든 폭에 세운다 — 넓은 화면은 속 빈 판, 좁은 화면은 알약 둘이라
// 실물(검색칸 + 셀렉트 셋, 좁은 화면은 각진 셀렉트 둘)과 모양이 달랐다. 좁은 화면 정렬 칸은 실물처럼 숨긴다(phoneSort).
import { Bone, SkeletonPage } from "@/components/ui/skeleton";
import { FilterBarSkeleton } from "@/app/(public)/games/skeletons";
import { UpcomingHeadSkeleton } from "@/app/(public)/upcoming/skeletons";
import { TextBone } from "@/components/skeleton-parts";
import { UpcomingSkeleton } from "@/components/upcoming-skeleton";

const MONTH_TABS = 7; // 실물은 오늘부터 대여섯 달 + 해 머리 — 넓은 화면 한 줄을 채우는 수

export default function UpcomingLoading() {
  return (
    <SkeletonPage gap={20}>
      <UpcomingHeadSkeleton />
      <FilterBarSkeleton chips={false} phoneSort={false} />
      <div className="flex flex-col gap-5">
        <div className="-mx-5 flex h-[var(--month-nav-h)] items-center border-b border-line px-3 sm:-mx-7 sm:px-7">
          {/* 좁은 화면(upcoming-month-stepper): 이전 꺾쇠 | 가운데 달 이름 + 개수 | 다음 꺾쇠. 꺾쇠는 단추 칸(40px) 가운데 작은 표시뿐이다 */}
          <div className="flex w-full items-center justify-between sm:hidden">
            <span className="flex size-10 items-center justify-center">
              <Bone className="size-4" />
            </span>
            <TextBone text="text-[17px] font-extrabold" bone="h-[17px] w-36" />
            <span className="flex size-10 items-center justify-center">
              <Bone className="size-4" />
            </span>
          </div>
          {/* 넓은 화면(upcoming-month-nav): 해 머리 글자 + 36px 달 칩이 한 줄로 잇는다 */}
          <div className="flex items-center gap-1.5 overflow-hidden max-sm:hidden">
            <Bone className="mr-0.5 h-3.5 w-11 shrink-0" />
            {/* 고른 달만 면이 있는 알약이고 나머지는 "1월 57" 같은 맨 글자다 — 칸마다 회색 알약을 채우면 실물보다 무거운 띠가 됐다 */}
            {Array.from({ length: MONTH_TABS }).map((_, i) =>
              i === 0 ? (
                <Bone key={i} className="h-9 w-[76px] shrink-0 rounded-full" />
              ) : (
                <span key={i} className="flex h-9 w-[76px] shrink-0 items-center justify-center">
                  <Bone className="h-3.5 w-11" />
                </span>
              ),
            )}
          </div>
        </div>
        {/* 본문은 다시 조회 중과 같은 뼈대(월별 보기: 달 제목, 날짜 머리, 줄) */}
        <UpcomingSkeleton all={false} />
      </div>
    </SkeletonPage>
  );
}
