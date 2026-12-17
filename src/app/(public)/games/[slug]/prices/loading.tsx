// 가격 변동 화면 뼈대 — 실물(page.tsx)과 같은 꼴로 선다: 되돌아가기, 커버 + 제목 머리, 요약 판 셋, 그래프 판(제목, 플랫폼 칩 줄, 기간 고르기 판, 288/384px), 플랫폼별 판 격자.
// 상세(games/[slug]/(detail)/loading)의 커버 머리를 물려받으면 그래프가 올 자리에 커버가 떠서 이 화면만 따로 둔다.
// 2026-11-23 화면을 판 꼴로 손보며 뼈대도 다시 맞췄다. 2026-12-17 다시 맞췄다 — 첫 판의 플랫폼 꼬리표와 결론 줄, 기간 고르기 판(세그먼트)이 빠져
// 첫 판이 40px 짧았고 기간이 알약 칩으로 서 있었다. 글자 줄은 실물 글자 크기로 세운다(components/skeleton-parts).
// 그래프 높이는 price-chart 의 h-72 sm:h-96 그대로다 — 이 판이 화면에서 제일 크니 여기가 어긋나면 아래 판이 통째로 밀린다.
import { ChipBone, TextBone } from "@/components/skeleton-parts";
import { SECTION_SIZE } from "@/components/ui/page";
import { Bone, SkeletonPage, repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

const PLATFORM_CARDS = 3; // 플랫폼 수의 흔한 값(스팀, PS, 스위치)
const CARD = "flex flex-col rounded-[var(--radius-panel)] bg-surface p-5 shadow-[var(--elev-card)]";
/** 그래프 위 플랫폼 칩(전체 + 플랫폼 셋)의 폭 — 실물 낱말(전체, Steam, PlayStation, Xbox)을 잰 값 */
const PLATFORM_CHIPS = ["w-12", "w-[76px]", "w-[104px]", "w-[66px]"] as const;
/** 기간 고르기 칸 수(1개월, 3개월, 6개월, 1년, 전체)와 기본으로 켜진 칸(1년) */
const RANGES = 5;
const RANGE_ON = 3;

export default function PricesLoading() {
  return (
    <SkeletonPage gap={22}>
      {/* 되돌아가기(ui/back-link) — 실물과 같은 음수 여백, 12.5px 글자 줄 */}
      <div className="-mb-3 -ml-2 -mt-[14px] flex">
        <span className="inline-flex items-center gap-1 px-2 py-0.5">
          <Bone className="size-[15px] rounded-full" />
          <TextBone text="text-[12.5px]" bone="h-3 w-24" />
        </span>
      </div>

      <div className="flex items-center gap-4">
        <Bone className="aspect-[460/215] w-[120px] shrink-0 rounded-[var(--radius-cover)] sm:w-[150px]" />
        <div className="flex min-w-0 flex-col">
          <TextBone text="text-[13px] font-semibold" bone="h-3 w-24" />
          <TextBone text="text-[24px] font-extrabold leading-tight sm:text-[28px]" bone="h-5 w-32 sm:h-6 sm:w-40" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        {/* 현재 최저가 — 이름표와 플랫폼 꼬리표, 큰 값(30/34px), 할인 여부 한 줄, 선 아래 결론 한 줄 */}
        <div className={cn(CARD, "gap-2")}>
          <div className="flex items-center justify-between gap-2">
            <TextBone text="text-[12.5px] font-semibold" bone="h-3 w-16" />
            <Bone className="h-[22px] w-11 rounded-[var(--radius-xs)]" />
          </div>
          <TextBone text="text-[30px] font-extrabold leading-none sm:text-[34px]" bone="h-7 w-36 sm:h-8" />
          <TextBone text="text-[12.5px]" bone="h-3 w-40" />
          <TextBone text="border-t border-line-soft pt-2 text-[13px]" bone="h-3 w-44" />
        </div>
        {/* 최근 최대 할인, 최근 최저가 — 이름표, 큰 값(24px), 작은 한 줄 */}
        {[0, 1].map((i) => (
          <div key={i} className={cn(CARD, "gap-1.5")}>
            <TextBone text="text-[12.5px] font-semibold" bone="h-3 w-20" />
            <TextBone text="text-[24px] font-extrabold" bone="h-5 w-28" />
            <TextBone text="text-[12.5px]" bone="h-3 w-24" />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-[var(--radius-panel)] bg-surface p-4 shadow-[var(--elev-card)] sm:p-6">
        <TextBone text={SECTION_SIZE.sub} bone="h-4 w-24" />
        <div className="space-y-3">
          {/* 플랫폼 칩(price-chart 의 pickChip: 테두리 칩, 첫 칩이 켜짐) — 좁은 화면은 가로로 미는 줄이라 위아래 py-2 가 붙는다 */}
          <div className="-mx-1 flex gap-1.5 overflow-hidden px-1 py-2 sm:flex-wrap sm:py-0">
            {PLATFORM_CHIPS.map((w, i) => (
              <ChipBone key={i} w={w} outline />
            ))}
          </div>
          {/* 기간 고르기 — 한 판 위의 칸 다섯(세그먼트). 좁은 화면은 판이 폭을 다 쓴다 */}
          <div className="grid w-full grid-cols-5 gap-0.5 rounded-xl bg-surface-2 p-1 sm:inline-grid sm:w-auto">
            {repeat(RANGES, (i) =>
              i === RANGE_ON ? (
                <Bone key={i} className="h-8 rounded-lg sm:w-[52px]" />
              ) : (
                <span key={i} className="flex h-8 items-center justify-center px-3">
                  <Bone className="h-3 w-8" />
                </span>
              ),
            )}
          </div>
          <Bone className="h-72 w-full rounded-xl sm:h-96" />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <TextBone text={SECTION_SIZE.section} bone="h-5 w-32 sm:h-6" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: PLATFORM_CARDS }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-[var(--radius-md)] bg-surface p-4 shadow-[var(--elev-card)]">
              <div className="flex items-center justify-between gap-2">
                <TextBone text="text-[15px] font-bold" bone="h-3.5 w-20" />
                <TextBone text="text-[11.5px]" bone="h-2.5 w-24" />
              </div>
              <TextBone text="text-[22px] font-extrabold" bone="h-5 w-28" />
              <div className="grid grid-cols-3 gap-2 border-t border-line-soft pt-3 text-[12px]">
                {repeat(3, (j) => (
                  <div key={j} className="flex flex-col gap-0.5">
                    <TextBone text="text-[12px]" bone="h-2.5 w-12" />
                    <TextBone text="text-[12px] font-bold" bone="h-3 w-14" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
