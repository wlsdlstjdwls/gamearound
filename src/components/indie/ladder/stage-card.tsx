// 내 게임 관리의 "현재 단계" 판(목업 05 의 1번) — 고른 게임이 사다리 어디인지 한 장으로.
//   위: "현재 단계" 이름표, 단계 이름(크게), 한 줄 요약(이번 달 순위 | 슈퍼루키 자리 | 명예의 전당), 오른쪽 이번 달 점수
//   아래: 네 칸 막대(입장, 인디 게임, 슈퍼루키, 명예의 전당). 지나온 칸은 옅은 파랑, 지금 칸은 채운 파랑, 아직 칸은 회색
// 서버 컴포넌트다. 값은 services/indie/hub 의 getMyLadderStatus(고른 게임 slug).
import { NEWS_BOX } from "@/components/community/news-blocks";
import { cn } from "@/lib/cn";
import { LADDER, LADDER_STEPS, ladderInfo } from "@/lib/indie/ladder";
import { MINE_MESSAGES as M } from "@/lib/indie/ladder-messages";
import type { MyLadderStatus } from "@/server/services/indie";

export function StageCard({ status }: { status: MyLadderStatus }) {
  const at = LADDER_STEPS.indexOf(status.step);
  const parts =
    status.step === "entry"
      ? []
      : [
          status.fameRank ? M.rankNow(status.fameRank) : M.rankOut,
          status.rookieRank ? M.rookieIn : status.rookieDaysLeft !== null ? M.rookieOn(status.rookieDaysLeft) : null,
          status.fameRank ? M.fameIn : M.fameTry,
        ].filter(Boolean);
  return (
    <section aria-labelledby="stage-card-heading" className={cn(NEWS_BOX, "flex flex-col gap-4 p-4 sm:p-5")}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[12px] font-bold text-dim">{M.stageTitle}</span>
          <h2 id="stage-card-heading" className="text-[22px] font-black tracking-[-0.03em] text-ink">
            {ladderInfo(status.step).name}
          </h2>
          {parts.length > 0 && <p className="text-[13px] text-mut">{parts.join(" | ")}</p>}
        </div>
        {status.step !== "entry" && (
          <div className="flex shrink-0 flex-col items-end rounded-[var(--radius-md)] bg-acc-soft px-3.5 py-2">
            <span className="text-[11.5px] font-bold text-acc">{M.scoreLabel}</span>
            <span className="text-[24px] font-black leading-tight tracking-[-0.03em] tabular-nums text-acc">{M.score(status.score)}</span>
          </div>
        )}
      </div>
      <ol className="grid grid-cols-4 gap-1" aria-label={M.stageTitle}>
        {LADDER.map((s, i) => (
          <li
            key={s.key}
            aria-current={i === at ? "step" : undefined}
            className={cn(
              "rounded-md py-2 text-center text-[12.5px] font-bold",
              i === at ? "bg-acc text-on-ink" : i < at ? "bg-acc-soft text-acc" : "bg-surface-2 text-dim",
            )}
          >
            {s.name}
          </li>
        ))}
      </ol>
    </section>
  );
}
