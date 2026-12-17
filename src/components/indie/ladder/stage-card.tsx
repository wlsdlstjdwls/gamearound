// 내 게임 관리의 "현재 단계" 판(목업 05 의 1번) — 고른 게임이 사다리 어디인지 한 장으로.
//   위: "현재 단계" 이름표, 단계 이름(크게), 한 줄 요약(이번 달 순위 | 슈퍼루키 자리 | 명예의 전당), 오른쪽 이번 달 점수
//   아래: 네 칸 막대(입장, 인디 게임, 슈퍼루키, 명예의 전당). 지나온 칸은 진한 회색, 지금 칸은 먹색, 아직 칸은 옅은 회색
// 서버 컴포넌트다. 값은 services/indie/hub 의 getMyLadderStatus(고른 게임 slug).
import { NEWS_BOX } from "@/components/community/news-blocks";
import { Bone, repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { LADDER, LADDER_STEPS, ladderInfo } from "@/lib/indie/ladder";
import { MINE_MESSAGES as M } from "@/lib/indie/ladder-messages";
import type { MyLadderStatus } from "@/server/services/indie";

/** review: 고른 게임의 심사 상태 — 승인 대기, 반려면 요약 줄 대신 그 말을 한다(게임 고르기 탭에서 걷은 상태 표시를 여기로) */
export function StageCard({ status, review }: { status: MyLadderStatus; review: "pending" | "approved" | "rejected" }) {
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
          {review === "pending" ? (
            <p className="text-[13px] text-mut">{M.reviewPending}</p>
          ) : review === "rejected" ? (
            <p className="text-[13px] font-semibold text-danger">{M.reviewRejected}</p>
          ) : (
            parts.length > 0 && <p className="text-[13px] text-mut">{parts.join(" | ")}</p>
          )}
        </div>
        {status.step !== "entry" && (
          <div className="flex shrink-0 flex-col items-end rounded-[var(--radius-md)] bg-surface-2/70 px-3.5 py-2">
            <span className="text-[11.5px] font-bold text-mut">{M.scoreLabel}</span>
            <span className="text-[24px] font-black leading-tight tracking-[-0.03em] tabular-nums text-ink">{M.score(status.score)}</span>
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
              // 파랑을 걷었다(2026-11-30 사용자 "내 게임 관리는 파란색이 많다"): 지금 칸 먹색, 지나온 칸 진한 회색, 아직 칸 옅은 회색
              i === at ? "bg-ink text-on-ink" : i < at ? "bg-surface-3 text-ink-2" : "bg-surface-2 text-dim",
            )}
          >
            {s.name}
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * StageCard 의 스켈레톤 — 다시 조회 중 내 게임 관리 자리(ui/nav-pending 의 PendingRegion)에 선다.
 * 같은 판(NEWS_BOX), 같은 배치: 왼쪽 이름표, 단계 이름(크게), 요약 한 줄 | 오른쪽 점수 상자 | 아래 네 칸 막대
 */
export function StageCardSkeleton() {
  return (
    <div className={cn(NEWS_BOX, "flex flex-col gap-4 p-4 sm:p-5")}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Bone className="my-[2px] h-3 w-14" />
          <Bone className="my-1 h-[24px] w-28" />
          <Bone className="my-[3px] h-[13px] w-[min(240px,80%)]" />
        </div>
        <Bone className="h-[60px] w-[88px] shrink-0 rounded-[var(--radius-md)]" />
      </div>
      <div className="grid grid-cols-4 gap-1">{repeat(LADDER.length, (i) => <Bone key={i} className="h-[35px] rounded-md" />)}</div>
    </div>
  );
}
