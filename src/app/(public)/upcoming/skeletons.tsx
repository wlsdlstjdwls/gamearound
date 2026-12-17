// 출시 예정 화면 머리의 뼈대 — loading.tsx(다른 화면에서 들어올 때)가 쓴다. 본문 줄 뼈대는 components/upcoming-skeleton(다시 조회 중과 같은 것).
//
// 2026-11-11 사용자 "로딩은 한 줄에 2~3개씩인데 실제는 한 줄에 하나": 월별 보기의 날짜순 목록은 줄(UpcomingRow)인데
// 뼈대는 카드 격자였다. 실물(page)의 마디 순서 그대로 세운다 — 머리(제목, 설명, 보기 전환), 막대, 달 띠, 달 제목,
// 이달의 기대작 카드 넷(첫 쪽만), 날짜순 전체 줄 목록. 높이는 같은 날 390, 1280 실물을 잰 값이다.
import { Bone } from "@/components/ui/skeleton";

/** 머리: 제목(sm 30px), 한 줄 설명, 보기 전환 칩 둘(33px). 좁은 화면은 실물 머리가 눈에 서지 않아(page 의 UpcomingHead) 뼈대도 없다 */
export function UpcomingHeadSkeleton() {
  return (
    <div aria-hidden className="hidden sm:flex sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
      <div className="flex flex-col gap-1.5">
        <Bone className="h-[21px] w-64" />
      </div>
      <div className="flex gap-1.5">
        <Bone className="h-[33px] w-[78px] rounded-full" />
        <Bone className="h-[33px] w-[78px] rounded-full" />
      </div>
    </div>
  );
}
