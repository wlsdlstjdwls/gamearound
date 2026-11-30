// 라운지 홈 머리 판(기획안 v0.3 화면 1 의 1번) — 왼쪽은 "명예의 전당까지" 한 줄과 등록, 사다리 단추, 오른쪽은 이번 달 주목작 윗자리와 확정까지 D-n.
// 기획안 목업은 진한 파랑 띠지만 우리 화면 문법으로 옮겼다: 흰 판 한 장, 파랑은 단추와 D-n 숫자만(사용자 "파랑 남발", "띠 UI 금지").
// 설명 문단은 목업 문장 그대로 둔다(2026-11-30 사용자 "히어로 설명 문구가 누락됨"). 위 머리(PageHead)의 라운지 설명과 단추는 그날 걷었다.
import Link from "next/link";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { FAME_MESSAGES as F } from "@/lib/indie/fame";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indieDetailHref, INDIE_FROM } from "@/lib/indie/query";
import { ROUTES } from "@/lib/routes";
import type { RankedIndie } from "@/server/services/indie";

/** 오른쪽 판에 세우는 윗자리 수 */
const HERO_RANK_ROWS = 3;

export function LoungeHero({ ranking, daysToConfirm, month }: { ranking: RankedIndie[]; daysToConfirm: number; month: number }) {
  return (
    <section aria-labelledby="lounge-hero-heading" className={cn(NEWS_BOX, "grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center lg:gap-10")}>
      <div className="flex min-w-0 flex-col items-start gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-[12.5px] font-bold text-mut">{M.heroEyebrow}</span>
          <h2 id="lounge-hero-heading" className="whitespace-pre-line break-keep text-[24px] font-extrabold leading-[1.25] tracking-[-0.04em] text-ink sm:text-[30px]">
            {M.heroTitle}
          </h2>
          <p className="max-w-[560px] break-keep text-[14px] leading-[1.65] text-mut">{M.heroLead}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ROUTES.indieNew} className={buttonClass({ size: "sm" })}>
            {M.heroRegister}
          </Link>
          <Link href={ROUTES.loungeLadder} className={buttonClass({ variant: "secondary", size: "sm" })}>
            {M.heroLadder}
          </Link>
        </div>
      </div>
      {/* 주목작 판은 흰 판 위 회색 면 한 겹이다. 처음엔 bg-surface-4(거의 흰색)라 바탕과 구분이 안 됐다(2026-11-30 사용자) */}
      <div className="flex flex-col gap-2.5 rounded-[var(--radius-md)] bg-surface-2/70 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <Link href={ROUTES.hallOfFame} className="text-[14px] font-bold text-ink hover:underline">
            {M.heroRankTitle(month)}
          </Link>
          <span className="text-[20px] font-black tabular-nums tracking-[-0.03em] text-acc" aria-label={M.dDayLabel(daysToConfirm)}>
            {M.dDay(daysToConfirm)}
          </span>
        </div>
        {ranking.length === 0 ? (
          <p className="text-[12.5px] leading-snug text-dim">{M.heroRankEmpty}</p>
        ) : (
          <ol className="flex flex-col">
            {ranking.slice(0, HERO_RANK_ROWS).map((r, i) => (
              <li key={r.card.slug}>
                <Link href={indieDetailHref(r.card.slug, INDIE_FROM.hallOfFame)} className="press grid grid-cols-[20px_minmax(0,1fr)_auto] items-baseline gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-surface">
                  <span className="text-[14px] font-black tabular-nums text-ink">{i + 1}</span>
                  <span className="truncate text-[13.5px] font-semibold text-ink">{r.card.title}</span>
                  <span className="text-[12px] tabular-nums text-dim">{F.score(r.score)}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        <p className="text-[11.5px] text-dim">{M.heroRankNote}</p>
      </div>
    </section>
  );
}
