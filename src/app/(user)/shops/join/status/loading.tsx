// 입점 신청 상태 뼈대 — 좁은 폭(tight), 제목, 흰 마디 카드 하나: 단계 표시(동그라미 셋 + 잇는 줄 + 이름), 선 아래 상태 한 줄과 설명,
// 회색 이름표/값 칸(매장 이름, 매장 주소 이름, 주소), 단추 줄. 실물(page.tsx, components/shops/status-tracker)과 같은 차례다.
// 신청서를 낸 사람(심사 중)의 모양으로 그린다 — 이 화면에 오는 사람 대부분이 신청 뒤 결과를 보러 온다.
// 신청 폼(shops/join)은 곧바로 뜨는 화면이라 경계를 두지 않고 이 화면만 기다린다.
// 2026-12-17: 단계 표시가 생긴 뒤에도 뼈대에는 없어 카드 머리 150px 가 비어 있었다.
import { sectionCardClass } from "@/components/ui/page";
import { Bone, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const STEPS = 3; // 신청서 내기, 사업자 확인, 매장 열림
const FACT_ROWS = 3; // 매장 이름, 매장 주소 이름, 주소
const BUTTONS = ["w-28", "w-24"] as const; // 다시 신청하기 또는 매장 보기, 신청 거두기

export default function ShopJoinStatusLoading() {
  return (
    <SkeletonPage width="tight" gap={18}>
      <PageHeadSkeleton width="w-32" />
      <div className={sectionCardClass("flex flex-col gap-5")}>
        {/* 단계 표시: 판 px-2 pt-6 pb-4, 칸마다 46 동그라미 + 이름 한 줄. 잇는 줄은 동그라미 가운데 높이(20) */}
        <div className="relative grid grid-cols-3 px-2 pt-6 pb-4 sm:px-4">
          <Bone className="absolute inset-x-[16.6%] top-[44px] h-1.5 rounded-full" />
          {Array.from({ length: STEPS }).map((_, i) => (
            <div key={i} className="relative flex flex-col items-center gap-2.5">
              <Bone className="size-[46px] rounded-full" />
              <Bone className="h-3.5 w-16" />
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <Bone className="h-5 w-40" />
          <Bone className="h-3.5 w-4/5" />
        </div>
        <div className="flex flex-col divide-y divide-line rounded-[var(--radius-md)] bg-surface-2 px-4">
          {Array.from({ length: FACT_ROWS }).map((_, i) => (
            <div key={i} className="flex justify-between gap-4 py-3">
              <Bone className="h-3.5 w-16" />
              <Bone className="h-3.5 w-28" />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {BUTTONS.map((w) => (
            <Bone key={w} className={`h-10 rounded-[var(--radius-sm)] ${w}`} />
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
