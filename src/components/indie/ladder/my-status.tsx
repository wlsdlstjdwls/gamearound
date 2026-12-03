// 내 게임 판(기획안 v0.3 화면 1 의 3번, 목업 01 "내 게임") — 지금 내 게임이 사다리 어디쯤인지, 다음 문턱까지 얼마 남았는지.
//   왼쪽: 이름표 "내 게임", 게임 이름 + 단계 딱지, 큰 이번 달 순위
//   오른쪽: 칸 셋 — 이번 달 찜(명예의 전당 문턱 5개), 슈퍼루키 기간(승인 후 30일), 이번 달 점수(다음 순위까지). 칸마다 원형 게이지와 큰 숫자
//   아래: "점수 올리는 방법 보기" 와 점수 식 한 줄. 공개 전이면 칸 대신 "운영진이 확인하고 있어요"
// 2026-11-30 사용자 "UI 좀 다르게": 막대 셋이 세로로 쌓인 꼴을 칸 셋 가로 줄로 바꿨다. 숫자가 주인공이고 게이지는 얼마나 찼는지만 말한다.
// 게이지는 다 차도 색을 바꾸지 않는다(초록 "달성" 표시 금지). 문턱을 넘은 칸만 "통과" 글자를 단다.
// 링 가운데 그림(하트, 새싹, 트로피)도 같은 비율로 아래에서부터 파랑이 차오른다(같은 날 "동그라미만이라 심심").
import Link from "next/link";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { EmptyNote } from "@/components/empty-state";
import { buttonClass } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { SproutIcon, TrophyIcon, HeartIcon, GamepadIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { HOF_MIN_LIKES, HOF_TOP, ROOKIE_WINDOW_DAYS } from "@/lib/indie/fame";
import { ladderInfo } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indieDetailHref, INDIE_FROM } from "@/lib/indie/query";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import type { MyLadderStatus } from "@/server/services/indie";

/** 원형 게이지 지름과 선 굵기(px), 가운데 그림 크기 */
const RING = 52;
const STROKE = 5;
const ICON = 20;

/**
 * 가운데 그림이 아래에서부터 비율만큼 색이 차오른다(2026-11-30 사용자 "가운데 아이콘 넣고 색을 점점 채우면").
 * 같은 그림을 두 겹 — 아래는 회색, 위는 파랑 — 겹치고 위 겹을 높이로 자른다. 움직임은 높이 전이 하나(CSS)다
 */
function FillIcon({ icon: Icon, pct }: { icon: React.ComponentType<{ size?: number }>; pct: number }) {
  return (
    <span aria-hidden className="absolute inset-0 grid place-items-center">
      <span className="relative block" style={{ width: ICON, height: ICON }}>
        <span className="absolute inset-0 text-surface-3">
          <Icon size={ICON} />
        </span>
        <span className="absolute inset-x-0 bottom-0 overflow-hidden text-acc transition-[height] duration-slow" style={{ height: `${Math.round(pct * 100)}%` }}>
          <span className="absolute bottom-0 left-0">
            <Icon size={ICON} />
          </span>
        </span>
      </span>
    </span>
  );
}

function Ring({ ratio, label, icon }: { ratio: number; label: string; icon: React.ComponentType<{ size?: number }> }) {
  const r = (RING - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(Math.max(ratio, 0), 1);
  return (
    <span className="relative shrink-0" style={{ width: RING, height: RING }}>
    <svg width={RING} height={RING} viewBox={`0 0 ${RING} ${RING}`} role="img" aria-label={label} className="-rotate-90">
      <circle cx={RING / 2} cy={RING / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={STROKE} />
      <circle
        cx={RING / 2}
        cy={RING / 2}
        r={r}
        fill="none"
        stroke="var(--acc)"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        className="transition-[stroke-dashoffset] duration-slow"
      />
    </svg>
    <FillIcon icon={icon} pct={pct} />
    </span>
  );
}

/** 칸 하나 — 게이지, 이름, 큰 값, 작은 보조 줄 */
function Gauge({ label, value, sub, ratio, done, icon, i }: { label: string; value: string; sub: string; ratio: number; done?: boolean; icon: React.ComponentType<{ size?: number }>; i: number }) {
  return (
    <div className="enter-item flex min-w-0 items-center gap-3 rounded-[var(--radius-md)] bg-surface-2/70 px-3.5 py-3" style={stagger(i)}>
      <Ring ratio={ratio} label={`${label} ${value}`} icon={icon} />
      {/* 글자는 자르지 않고 줄을 바꾼다(2026-11-30 사용자 "문구 잘린다") — 칸 셋이 나란히 서는 폭에서 "명예의 전당 문턱 5개" 가 말줄임이 됐다 */}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="break-keep text-[12px] leading-snug text-mut">{label}</span>
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-[18px] font-black leading-tight tracking-[-0.02em] tabular-nums text-ink">{value}</span>
          {done && <span className="text-[11.5px] font-bold text-acc">{M.myPassed}</span>}
        </span>
        <span className="break-keep text-[11.5px] leading-snug text-dim">{sub}</span>
      </div>
    </div>
  );
}

export function MyLadderCard({ status }: { status: MyLadderStatus | null }) {
  if (!status) {
    return (
      <section aria-label={M.myTitle} className={NEWS_BOX}>
        <EmptyNote
          icon={<GamepadIcon size={17} />}
          className="m-3"
          title={M.noGameTitle}
          action={
            <Link href={ROUTES.indieNew} className="text-[13px] font-semibold text-acc underline-offset-[3px] hover:underline">
              {M.register}
            </Link>
          }
        >
          {M.noGameLead}
        </EmptyNote>
      </section>
    );
  }
  // 점수 칸의 목표: 한 계단 위(순위 안), 10위(순위 밖). 1위면 목표가 없어 꽉 찬 게이지다
  const targetRank = status.fameRank ? status.fameRank - 1 : HOF_TOP;
  const target = status.gapUp !== null ? status.score + status.gapUp : status.score;
  const rookieOn = status.rookieDaysLeft !== null && status.daysSince !== null;
  return (
    <section aria-labelledby="my-ladder-heading" className={cn(NEWS_BOX, "flex flex-col gap-4 px-4 py-4 sm:px-5")}>
      <div className="grid gap-4 lg:grid-cols-[200px_minmax(0,1fr)] lg:items-center">
        <div className="flex min-w-0 items-end justify-between gap-3 lg:flex-col lg:items-start">
          <div className="flex min-w-0 flex-col gap-1">
            <span id="my-ladder-heading" className="text-[12px] font-bold text-dim">
              {M.myEyebrow}
            </span>
            <Link href={indieDetailHref(status.slug, INDIE_FROM.mine)} className="truncate text-[18px] font-extrabold tracking-[-0.02em] text-ink hover:underline">
              {status.title}
            </Link>
            <span>
              <Tag tone="neutral">{ladderInfo(status.step).name}</Tag>
            </span>
          </div>
          {status.step !== "entry" && (
            <div className="flex shrink-0 flex-col lg:mt-1">
              <span className="text-[11.5px] text-dim">{M.myRankLabel}</span>
              <span className={cn("text-[30px] font-black leading-none tracking-[-0.04em] tabular-nums", status.fameRank ? "text-ink" : "text-dim")}>
                {status.fameRank ? M.myRank(status.fameRank) : M.myOutRank}
              </span>
            </div>
          )}
        </div>
        {status.step === "entry" ? (
          <p className="text-[13px] leading-snug text-mut">{M.myPending}</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3">
            <Gauge
              i={0}
              icon={HeartIcon}
              label={M.myLikesShort}
              value={M.myLikesValue(status.monthLikes)}
              sub={M.myLikesSub}
              ratio={status.monthLikes / HOF_MIN_LIKES}
              done={status.monthLikes >= HOF_MIN_LIKES}
            />
            <Gauge
              i={1}
              icon={SproutIcon}
              label={M.myRookieShort}
              value={rookieOn ? M.myRookieDay(status.daysSince! + 1) : M.myRookieEnd}
              sub={rookieOn ? M.myRookieSub(status.rookieDaysLeft!) : M.myRookieOver}
              ratio={rookieOn ? (status.daysSince! + 1) / ROOKIE_WINDOW_DAYS : 1}
            />
            <Gauge
              i={2}
              icon={TrophyIcon}
              label={M.myScore}
              value={M.myScoreValue(status.score)}
              sub={status.gapUp !== null ? M.myGapTo(targetRank, status.gapUp) : M.myTopNow}
              ratio={target > 0 ? status.score / target : 1}
            />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line-soft pt-3">
        <Link href={ROUTES.loungeLadder} className={buttonClass({ variant: "secondary", size: "sm" })}>
          {M.howToRise}
        </Link>
        <span className="text-[12.5px] text-dim">{M.myFormula}</span>
      </div>
    </section>
  );
}
