// 성장 사다리 한 줄 — 네 단계를 한 줄 카드로, 내 게임이 선 단계에 "내 게임 위치" 를 단다(기획안 v0.3 화면 1 의 2번).
// 라운지 홈과 내 게임 관리가 같이 쓴다. 서버 컴포넌트다(상태 없음).
// 2026-11-30 사용자 "눈에 안 들어온다, 더 시각적으로": 칸마다 단계 그림(문서, 게임패드, 새싹, 트로피)을 세우고,
//   칸 사이를 잇는 선으로 "올라가는 길" 을 그리고, 칸 아래에 목업의 실제 수치 한 줄(이번 달 신청 12건, 등록 게임 31개 ...)을 단다.
//   단계가 오를수록 그림 면이 한 단계씩 짙어진다(회색 면에서 파랑 면) — 색 하나로 높이를 말한다.
//   내 단계 칸만 옅은 파랑 면과 파란 테두리 링이다. 화살표 글자는 쓰지 않는다(AGENTS 4장).
import { HeadLink, NewsHead } from "@/components/community/news-blocks";
import { StepIcon } from "@/components/indie/ladder/step-icon";
import { cn } from "@/lib/cn";
import { LADDER, type LadderStep } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import type { LadderCounts } from "@/server/services/indie";

function countLine(step: LadderStep, c: LadderCounts): string {
  if (step === "entry") return M.stripApplied(c.appliedThisMonth);
  if (step === "indie") return M.stripLive(c.liveTotal);
  if (step === "rookie") return M.stripRookies(c.rookies);
  return M.stripFamed(c.famed);
}

export function LadderStrip({ current, counts, showMore = true }: { current?: LadderStep | null; counts?: LadderCounts | null; showMore?: boolean }) {
  return (
    <section aria-labelledby="ladder-strip-heading" className="flex flex-col gap-2.5">
      <NewsHead id="ladder-strip-heading" title={M.stripTitle} action={showMore ? <HeadLink href={ROUTES.loungeLadder}>{M.stripMore}</HeadLink> : undefined} />
      <ol className="relative grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        {/* 칸 넷을 잇는 길(넓은 화면). 그림 가운데 높이를 지난다 — 칸이 그 위에 얹혀 칸 사이에서만 보인다 */}
        <span aria-hidden className="absolute inset-x-8 top-[38px] hidden h-0.5 rounded-full bg-line-strong lg:block" />
        {LADDER.map((s, i) => {
          const mine = s.key === current;
          return (
            <li
              key={s.key}
              aria-current={mine ? "step" : undefined}
              className={cn(
                "enter-item relative flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] px-4 py-3.5",
                mine ? "bg-acc-soft shadow-[inset_0_0_0_1.5px_var(--acc)]" : "bg-surface shadow-hair",
              )}
              style={stagger(i)}
            >
              <span className="flex items-center justify-between gap-2">
                <StepIcon step={s.key} />
                {mine ? (
                  <span className="rounded-full bg-acc px-2 py-0.5 text-[11px] font-bold text-on-ink">{M.myPosition}</span>
                ) : (
                  <span className="text-[11px] font-bold tracking-[0.04em] text-dim">{M.stepEn(i + 1)}</span>
                )}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[16px] font-extrabold tracking-[-0.02em] text-ink">{s.name}</span>
                <span className="text-[12.5px] leading-snug text-mut">{s.short}</span>
              </span>
              {counts && <span className="mt-auto border-t border-line-soft pt-2 text-[12.5px] font-bold tabular-nums text-ink-2">{countLine(s.key, counts)}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
