// 상세 페이지 스켈레톤 — 본문과 같은 셸(Page pad="detail", gap 28), 같은 골격을 쓴다.
// 되돌아가기 줄, 히어로 세 기둥, 가격 카드 넷, 그래프 + 할인 예측 판까지만 그린다 — 첫 화면에 걸리는 것이 거기까지다.
// 뼈대가 어긋나면 스켈레톤이 걷히는 순간 본문이 통째로 밀린다. 마디 뼈대는 components/game-detail/skeleton(2026-12-17 실물에 다시 맞춤).
// 그래프 판은 본문 안 Suspense 의 자리 잡기(game-detail/slots 의 PriceChartFallback)를 그대로 쓴다 — 두 자리가 같은 모양이어야 이어 붙을 때 안 튄다.
// (detail) 묶음 안인 이유(2026-12-17): [slug]/ 바로 밑이면 이 뼈대가 가격 변동 화면([slug]/prices)까지 감싸,
// 가격 변동으로 들어갈 때 그래프 화면 뼈대보다 상세 뼈대(커버, 가격 카드)가 먼저 떴다. (home), games/(list) 와 같은 처리다.
import { DetailHeroSkeleton, PriceTilesSkeleton } from "@/components/game-detail/skeleton";
import { PriceChartFallback } from "@/components/game-detail/slots";
import { TextBone } from "@/components/skeleton-parts";
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

export default function GameDetailLoading() {
  return (
    <SkeletonPage pad="detail" gap={28}>
      {/* 되돌아가기(ui/back-link) — 실물과 같은 음수 여백, 12.5px 글자 줄 */}
      <div className="-mb-3 -ml-2 -mt-[14px] flex">
        <span className="inline-flex items-center gap-1 px-2 py-0.5">
          <Bone className="size-[15px] rounded-full" />
          <TextBone text="text-[12.5px]" bone="h-3 w-[72px]" />
        </span>
      </div>

      <DetailHeroSkeleton />

      {/* 머리띠(GameHeadbar)가 지켜보는 1px 표지 자리 — 실물과 같은 음수 여백이라 다음 마디까지 거리가 같아진다 */}
      <div aria-hidden className="-mb-7 -mt-px h-px" />

      <PriceTilesSkeleton />

      {/* 가격 변동 추이 + 할인 예측 — 실물 격자(page.tsx)와 같다. 예측 판은 플랫폼별 칸이 쌓여 그래프 판보다 길다 */}
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-stretch">
        <PriceChartFallback />
        <div className="flex min-h-[640px] flex-col gap-3 rounded-[var(--radius-panel)] bg-surface p-5 shadow-[var(--elev-card)]">
          <TextBone text="text-[17px] font-extrabold sm:text-[18px]" bone="h-4 w-28" />
          <Bone className="h-[120px] w-full rounded-[var(--radius-md)]" />
          <Bone className="h-[120px] w-full rounded-[var(--radius-md)]" />
        </div>
      </div>
    </SkeletonPage>
  );
}
