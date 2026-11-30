// 내 게임 관리(/indie/mine) 뼈대 — 실물(page.tsx, 2026-11-30 목업 05)과 같은 순서:
// 머리(제목 + 게임 추가 등록) | 게임 고르기 칩 | 왼쪽: 현재 단계 판, 이번 주 조회, 잠긴 통계 | 오른쪽(360): 다음에 할 일, 내 배지.
// 높이는 실물 판의 대략값이다(현재 단계 154, 조회 그림 170, 잠김 82, 할 일 330).
import { Bone, SkeletonPage } from "@/components/ui/skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";

export default function IndieMineLoading() {
  return (
    <SkeletonPage gap={20}>
      <ScreenIntroSkeleton />
      <div className="flex gap-1.5">
        <Bone className="h-9 w-44 rounded-full" />
        <Bone className="h-9 w-36 rounded-full" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <Bone className="h-[154px] rounded-[var(--radius-md)]" />
          <Bone className="h-[170px] rounded-[var(--radius-md)]" />
          <Bone className="h-[82px] rounded-[var(--radius-md)]" />
        </div>
        <div className="flex flex-col gap-2.5">
          <Bone className="h-[22px] w-28" />
          <Bone className="h-[330px] rounded-[var(--radius-md)]" />
        </div>
      </div>
    </SkeletonPage>
  );
}
