// 내 게임 현황(기획안 v0.3 화면 1 의 3번) — 지금 내 게임이 사다리 어디쯤인지, 다음 문턱까지 얼마 남았는지.
//   머리: 게임 이름 + 단계 딱지, 오른쪽에 이번 달 순위
//   막대 셋: 이번 달 찜(명예의 전당 문턱 5개), 슈퍼루키 기간(승인 후 30일), 이번 달 점수(다음 순위까지)
//   공개 전이면 막대 대신 "운영진이 확인하고 있어요" 한 줄
// 라운지 홈(로그인한 사람)과 내 게임 관리 머리가 같이 쓴다. 서버 컴포넌트다.
// 막대는 파랑 하나다. 다 찬 막대도 색을 바꾸지 않는다 — 초록 "달성" 표시는 쓰지 않는다(사용자 "초록 배지 금지").
import Link from "next/link";
import { EmptyRow, HeadLink, NEWS_BOX, NewsHead } from "@/components/community/news-blocks";
import { cn } from "@/lib/cn";
import { HOF_MIN_LIKES, ROOKIE_WINDOW_DAYS } from "@/lib/indie/fame";
import { ladderInfo } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indieDetailHref, INDIE_FROM } from "@/lib/indie/query";
import { ROUTES } from "@/lib/routes";
import type { MyLadderStatus } from "@/server/services/indie";

function Bar({ label, value, ratio, note }: { label: string; value: string; ratio: number; note?: string }) {
  const pct = Math.round(Math.min(Math.max(ratio, 0), 1) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
        <span className="min-w-0 truncate text-mut">{label}</span>
        <span className="shrink-0 font-semibold tabular-nums text-ink-2">{value}</span>
      </div>
      <span className="h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span className="block h-full rounded-full bg-acc transition-[width] duration-slow" style={{ width: `${pct}%` }} />
      </span>
      {note && <span className="text-[11.5px] text-dim">{note}</span>}
    </div>
  );
}

export function MyLadderCard({ status }: { status: MyLadderStatus | null }) {
  return (
    <section aria-labelledby="my-ladder-heading" className="flex flex-col gap-2.5">
      <NewsHead id="my-ladder-heading" title={M.myTitle} action={status ? <HeadLink href={ROUTES.loungeLadder}>{M.howToRise}</HeadLink> : undefined} />
      <div className={cn(NEWS_BOX, !status ? "" : "flex flex-col gap-4 px-4 py-4 sm:px-5")}>
        {!status ? (
          <div className="flex flex-col items-start gap-1">
            <EmptyRow title={M.noGameTitle} lead={M.noGameLead} />
            <Link href={ROUTES.indieNew} className="mb-4 ml-5 text-[13px] font-semibold text-acc underline-offset-[3px] hover:underline">
              {M.register}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[12px] text-dim">{ladderInfo(status.step).name}</span>
                <Link href={indieDetailHref(status.slug, INDIE_FROM.mine)} className="truncate text-[17px] font-extrabold tracking-[-0.02em] text-ink hover:underline">
                  {status.title}
                </Link>
              </div>
              {status.step !== "entry" && (
                <div className="flex shrink-0 flex-col items-end">
                  <span className="text-[11.5px] text-dim">{M.myRankLabel}</span>
                  <span className={cn("text-[22px] font-black leading-tight tracking-[-0.03em] tabular-nums", status.fameRank ? "text-acc" : "text-dim")}>
                    {status.fameRank ? M.myRank(status.fameRank) : M.myOutRank}
                  </span>
                </div>
              )}
            </div>
            {status.step === "entry" ? (
              <p className="text-[13px] leading-snug text-mut">{M.myPending}</p>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Bar label={M.myLikes} value={M.myLikesValue(status.monthLikes)} ratio={status.monthLikes / HOF_MIN_LIKES} />
                {status.daysSince !== null && (
                  <Bar
                    label={M.myRookie}
                    value={status.rookieDaysLeft !== null ? M.myRookieValue(status.daysSince + 1) : M.myRookieOver}
                    ratio={status.rookieDaysLeft !== null ? (status.daysSince + 1) / ROOKIE_WINDOW_DAYS : 1}
                  />
                )}
                <div className="flex items-baseline justify-between gap-3 text-[12.5px] sm:col-span-2">
                  <span className="text-mut">{M.myScore}</span>
                  <span className="tabular-nums">
                    <b className="font-bold text-ink">{M.myScoreValue(status.score)}</b>
                    {status.gapUp !== null && <span className="text-dim">{` | ${M.myGap(status.gapUp)}`}</span>}
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
