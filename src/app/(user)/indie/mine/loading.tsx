// 내 게임 관리(/indie/mine) 뼈대 — 실물(page.tsx)과 같은 차례: 화면 머리(큰 제목 "내 게임 관리" + 오른쪽 "게임 추가 등록" 단추),
// 게임 고르기 알약 줄, 그 아래 판 격자(MineSkeleton — 다시 조회 중 자리와 같은 부품 뼈대).
// 머리는 ScreenIntro 를 제목만으로 부른다(이름표, 설명 없음) — ScreenIntroSkeleton 은 세 층을 다 그려 여기서는 직접 세운다.
// 게임을 올린 사람의 모양으로 그린다(올린 게임이 없으면 빈 상태 판 하나뿐이라 뼈대가 필요 없을 만큼 빨리 뜬다).
// 2026-12-17: 예전 뼈대는 회색 판 넷이었다 — 실물 부품 뼈대로 바꿨다.
import { MineSkeleton } from "@/app/(user)/indie/mine/skeleton";
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

/** 게임 고르기 알약 폭 — 게임 이름 길이처럼 다르게(한 사람이 올리는 게임은 몇 개 안 된다) */
const GAME_TABS = ["w-36", "w-28"] as const;

export default function IndieMineLoading() {
  return (
    <SkeletonPage gap={20}>
      {/* ui/screen-intro: 제목 21/26px x 1.25 줄, 오른쪽 md 단추(40) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <Bone className="my-[3px] h-5 w-40 sm:h-[27px]" />
        <Bone className="h-10 w-[132px] shrink-0 rounded-[var(--radius-sm)]" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {GAME_TABS.map((w) => (
          <Bone key={w} className={`h-[31px] rounded-full ${w}`} />
        ))}
      </div>
      <MineSkeleton />
    </SkeletonPage>
  );
}
