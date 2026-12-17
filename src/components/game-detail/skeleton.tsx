// 게임 상세의 뼈대 — 상세 loading.tsx 가 쓴다. 실물 부품(hero, scores, info-card, platform-prices/tile)과 같은 판 클래스, 같은 글자 줄로 선다.
//
// 2026-12-17 다시 맞췄다: 그 전 뼈대는 2026-10-26 목업 v2.0 첫 판의 모양(커버 맨 그림, 칩 둘, 점수 판 세 덩이, 회색 큰 판 하나)이라
// 실물(흰 판 안 커버 + 사실 줄 넷 | 제목, 설명, 점수 칸 셋 | 단추 셋 + 플레이타임 고리 셋 + 개발, 배급 판)과 마디 수부터 달랐다.
// 가격 카드도 통째로 회색 덩이였다 — 실물은 흰 카드에 이름표, 값 줄 일곱이다.
// 글자 줄은 skeleton-parts 의 TextBone 으로 실물 글자 크기 그대로 세운다(rem 이 화면 폭마다 달라 픽셀 높이를 적으면 한 폭에서만 맞는다).
import { Bone, repeat } from "@/components/ui/skeleton";
import { TextBone } from "@/components/skeleton-parts";
import { SECTION_SIZE } from "@/components/ui/page";
import { PRICE_DIVIDER, TILE } from "@/components/platform-prices/tile";
import { cn } from "@/lib/cn";

/** 히어로 격자 — hero.tsx 의 section 과 같은 세 기둥 비율 */
const HERO_GRID = "grid gap-x-8 gap-y-5 md:grid-cols-2 lg:grid-cols-[minmax(0,380fr)_minmax(0,470fr)_minmax(0,330fr)] lg:gap-x-8";
/** 흰 판(플레이타임, 개발, 배급 판, 점수 칸) — scores.tsx, info-card.tsx 의 판 */
const PANEL = "rounded-[var(--radius-panel)] bg-surface shadow-[var(--elev-card)]";
/** 사실 줄 수(장르, 플레이, 운영체제, 한국어 — 값이 없어도 늘 선다, ui/fact-row) */
const FACT_ROWS = 4;
/** 평론 점수 칸 수(메타크리틱, 오픈크리틱, IGN — 점수가 없어도 칸은 선다, scores.tsx) */
const CRITICS = 3;
/** 플레이타임 고리 셋과 그 지름(scores.tsx 의 RING_SIZE, 인라인 픽셀 값이라 여기도 픽셀이다) */
const PLAYTIME_RINGS = 3;
const RING = "size-[80px]";
/** 가격 카드 수 — 흔한 경우(PC, PlayStation, Xbox, Nintendo). 넓은 화면 한 줄 넷 */
const PRICE_TILES = 4;

/** 사실 줄 묶음(hero 의 SupportBadges) — 이름표 12px + 값 13px 한 줄씩 */
function FactRowsSkeleton({ className }: { className: string }) {
  return (
    <div className={cn("flex-col gap-1", className)}>
      {repeat(FACT_ROWS, (i) => (
        <div key={i} className="flex min-w-0 items-baseline gap-3 text-[13px] leading-[1.5]">
          <TextBone text="w-[52px] shrink-0 text-[12px]" bone="h-3 w-9" />
          <TextBone text="min-w-0 flex-1" bone={i === 0 ? "h-3 w-28" : "h-3 w-20"} />
        </div>
      ))}
    </div>
  );
}

/** 히어로 세 기둥 [흰 판 안 커버 + 사실 줄 | 제목, 원제 줄, 설명, 점수 칸 | 단추 셋, 플레이타임, 개발 배급 판] */
export function DetailHeroSkeleton() {
  return (
    <section aria-hidden className={HERO_GRID}>
      <div className="flex flex-col gap-2.5 self-start max-md:w-full md:rounded-[var(--radius-panel)] md:bg-surface md:p-3 md:shadow-[var(--elev-card)] lg:self-stretch lg:justify-between">
        <Bone className="aspect-[16/9] w-full rounded-[var(--radius-cover-lg)]" />
        <FactRowsSkeleton className="hidden border-t border-line px-0.5 pt-2.5 md:flex" />
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <TextBone text="text-[28px] font-extrabold leading-[1.15] sm:text-[34px] lg:text-[38px]" bone="h-6 w-44 sm:h-8 sm:w-52" />
        <TextBone text="text-[13px]" bone="h-3 w-48" />
        {/* 설명 — 실물은 세 줄 이상(14px x 1.6), 옆 기둥 높이까지 편다 */}
        <div className="flex min-h-[4.8em] flex-col text-[14px] md:flex-1">
          <TextBone text="text-[14px] leading-[1.6]" bone="h-3 w-[92%]" />
          <TextBone text="text-[14px] leading-[1.6]" bone="h-3 w-[86%]" />
          <TextBone text="text-[14px] leading-[1.6]" bone="h-3 w-1/2" />
        </div>
        <div className="mt-auto grid grid-cols-3 gap-2">
          {repeat(CRITICS, (i) => (
            <div key={i} className={cn(PANEL, "flex min-w-0 flex-col gap-2.5 rounded-[var(--radius-md)] px-2.5 py-3")}>
              <div className="flex min-w-0 flex-col items-start gap-1.5 sm:flex-row sm:items-center">
                <Bone className="size-[18px] shrink-0 rounded-full" />
                <TextBone text="text-[11px] max-sm:text-[12px]" bone="h-2.5 w-16 max-w-full" />
              </div>
              <TextBone text="text-[26px] leading-none" bone="h-6 w-10" />
            </div>
          ))}
        </div>
        <FactRowsSkeleton className="flex md:hidden" />
      </div>

      <div className="flex min-w-0 flex-col gap-3 self-start md:col-span-2 lg:col-span-1 lg:self-stretch lg:justify-between">
        {/* 가격 알림 | 찜하기 | 공유 — 앞 둘은 같은 폭(button 의 pair, h-10), 공유는 제 폭(글자 "공유" 가 서고, 넓은 화면은 아이콘만) */}
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2.5">
          <Bone className="h-10 rounded-xl" />
          <Bone className="h-10 rounded-xl" />
          <Bone className="h-10 w-[84px] rounded-xl lg:w-11" />
        </div>
        <div className={cn(PANEL, "flex flex-col gap-3 p-4")}>
          <TextBone text="text-[15px] font-extrabold" bone="h-3.5 w-20" />
          <div className="grid grid-cols-3 gap-1 border-t border-line pt-3.5">
            {repeat(PLAYTIME_RINGS, (i) => (
              <div key={i} className="flex min-w-0 flex-col items-center gap-2">
                <Bone className={cn(RING, "rounded-full")} />
                <TextBone text="text-[12px] leading-[1.4]" bone="h-2.5 w-14" />
              </div>
            ))}
          </div>
        </div>
        {/* 개발, 배급 판(info-card) — 줄 둘 */}
        <div className={cn(PANEL, "flex flex-col gap-2 p-4 text-[13.5px]")}>
          {repeat(2, (i) => (
            <div key={i} className="flex items-baseline gap-3">
              <TextBone text="w-10 shrink-0" bone="h-3 w-7" />
              <TextBone text="min-w-0" bone="h-3 w-32" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 가격 카드의 이름표 - 값 한 줄(tile 의 Row, 13px) */
function TileRow({ value, className }: { value: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 text-[13px]", className)}>
      <TextBone text="shrink-0" bone="h-3 w-10" />
      <TextBone text="min-w-0 justify-end" bone={cn("h-3", value)} />
    </div>
  );
}

/** 플랫폼별 가격 비교 마디 — 제목 + 카드 넷(이름, 출시일, 지원, 정가, 현재가, 구독, 구매하기 단추) */
export function PriceTilesSkeleton() {
  return (
    <section aria-hidden className="flex min-w-0 flex-col gap-3.5">
      <TextBone text={SECTION_SIZE.section} bone="h-5 w-40 sm:h-6 sm:w-48" />
      <div className="grid gap-x-3 gap-y-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-4 lg:gap-y-4">
        {repeat(PRICE_TILES, (i) => (
          <div key={i} className={cn(TILE, "bg-surface shadow-hair")}>
            <TextBone text="text-[16px] font-bold sm:text-[17px]" bone="h-4 w-24" />
            <TileRow value="w-28" />
            <TileRow value="w-16" />
            <TileRow value="w-16" className={PRICE_DIVIDER} />
            <div className="flex items-center justify-between gap-2">
              <TextBone text="shrink-0 text-[13px]" bone="h-3 w-12" />
              <TextBone text="text-[22px] font-extrabold sm:text-[24px]" bone="h-5 w-28 sm:h-6" />
            </div>
            <TileRow value="w-6" />
            <div className="flex items-end pt-1">
              <Bone className="h-9 w-full rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
