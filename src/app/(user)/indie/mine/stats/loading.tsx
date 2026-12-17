// 내 게임 통계 뼈대 — 실물(page.tsx)과 같은 차례: 위 탭 둘(등록현황 | 내 게임 통계, 회색 홈 안 흰 판), 제목과 설명 한 줄,
// 추이 판(숫자 칸 넷 = 탭, 선 그림 160, 날짜 줄), 소식 받는 사람 한 줄, 순위 판(제목, 설명, 항목 넷의 이름 | 막대 | 순위), 게임마다 판.
// 게임 판은 이름과 상태 | 오른쪽 작은 선 그림, 선 아래 숫자 다섯 칸, 선 아래 단추 줄이다.
// 게임을 올린 사람의 모양으로 그린다(올린 게임이 없으면 빈 상태 판 하나뿐이다). 광고 안내 판은 유료 상품을 숨긴 동안 서지 않는다(lib/payments/flags).
// 2026-12-17: 예전 뼈대는 제목 + 회색 칸 다섯 + 회색 판 둘이라 위 탭, 추이 그림, 순위 판이 없었다.
import { sectionCardClass } from "@/components/ui/page";
import { Bone, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const MINE_TABS = 2; // 등록현황, 내 게임 통계(components/indie/mine-tabs)
const METRICS = 4; // 조회, 플레이하기, 찜, 댓글
const GAME_CELLS = 5; // 조회, 플레이하기, 찜, 댓글, 소식 받는 사람
const GAME_BUTTONS = ["w-20", "w-24"] as const; // 날짜별 통계, 플레이테스트 등
const SKELETON_CARDS = 2; // 한 사람이 올리는 게임은 몇 개 안 된다(INDIE_POSTS_PER_USER_MAX)
/** 판 하나 — stats-trend, rank-panel, 게임 판이 같은 면과 여백을 쓴다 */
const PANEL = "flex flex-col gap-4 rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair sm:p-5";

export default function IndieStatsLoading() {
  return (
    <SkeletonPage gap={20}>
      <div className="grid w-full grid-cols-2 gap-1 rounded-[var(--radius-md)] bg-surface-2 p-1 sm:w-[310px] sm:self-start">
        {Array.from({ length: MINE_TABS }).map((_, i) => (
          <Bone key={i} className="h-11 rounded-[var(--radius-sm)]" />
        ))}
      </div>
      <PageHeadSkeleton width="w-40" desc={1} />

      <div className={PANEL}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Array.from({ length: METRICS }).map((_, i) => (
            <div key={i} className="flex flex-col gap-1.5 rounded-[var(--radius-md)] bg-surface-2 px-3.5 py-3">
              <Bone className="h-3.5 w-12" />
              <Bone className="h-6 w-14 sm:h-7" />
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between">
            <Bone className="h-4 w-10" />
            <Bone className="h-4 w-24" />
          </div>
          <Bone className="h-[160px] rounded-[var(--radius-md)]" />
          <div className="flex justify-between">
            <Bone className="h-3 w-10" />
            <Bone className="h-3 w-10" />
          </div>
        </div>
      </div>
      <Bone className="-mt-2 h-3.5 w-56" />

      <div className={PANEL}>
        <div className="flex flex-col gap-1">
          <Bone className="h-5 w-28" />
          <Bone className="h-3.5 w-64 max-w-full" />
        </div>
        <div className="flex flex-col gap-3.5">
          {Array.from({ length: METRICS }).map((_, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[132px_minmax(0,1fr)_168px]">
              <Bone className="h-4 w-16" />
              <Bone className="col-span-2 row-start-2 h-2.5 rounded-full sm:col-span-1 sm:row-start-auto" />
              <Bone className="h-4 w-20 justify-self-end" />
            </div>
          ))}
        </div>
      </div>

      {Array.from({ length: SKELETON_CARDS }, (_, i) => (
        <div key={i} className={sectionCardClass("flex flex-col gap-3")}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center">
            <div className="flex flex-col gap-1.5">
              <Bone className="h-6 w-40" />
              <Bone className="h-3.5 w-16" />
            </div>
            <Bone className="h-9 w-full" />
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line-soft pt-3 sm:grid-cols-5">
            {Array.from({ length: GAME_CELLS }).map((_, j) => (
              <div key={j} className="flex flex-col gap-1.5">
                <Bone className="h-3.5 w-12" />
                <Bone className="h-6 w-10" />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-line-soft pt-3">
            {GAME_BUTTONS.map((w) => (
              <Bone key={w} className={`h-8 rounded-[9px] ${w}`} />
            ))}
            <Bone className="ml-auto h-4 w-16" />
          </div>
        </div>
      ))}
    </SkeletonPage>
  );
}
