// 성장 사다리 한 줄 — 네 단계를 한 줄로, 내 게임이 선 단계에 "내 게임 위치" 를 단다(기획안 v0.3 화면 1 의 2번).
// 라운지 홈이 쓴다. 서버 컴포넌트다(상태 없음).
// 2026-12-03 사용자와 시안을 오가 정한 모양(G-1a 를 다듬은 W-3):
//   넓은 화면은 네 칸을 한 줄로 붙이고 칸 사이를 화살 모양으로 맞물린다(globals.css 의 .ladder-chev) — 앞으로 나아가는 길로 읽힌다.
//   칸 면은 네 칸 모두 같은 옅은 회색(--ladder-face)이다(같은 날 배경, 색 시안 4번). 끝 칸은 "최종 목표" 딱지로만 가른다.
//   파랑 농도, 먹색 농도로 짙어지는 면은 걷었다 — 진한 면이 내 위치 색과 부딪혔고 사용자가 "아예 색 빼라고" 했다(같은 날).
//   제목 옆 한 줄 설명이 이게 무엇인지 말한다(사용자 "이게 뭔지도 모르겠음").
//   칸 아래 수치는 숫자를 크게 앞세우고 이름표를 그 밑에 작게 둔다(X-2, 같은 날) — 구분선 아래 오른쪽 끝에 두면 숫자가 안 읽혔다.
//   내 게임이 선 칸(2026-12-04 사용자 "내 게임 위치 표기가 좀 약하다", 시안 7-3 + 배경 B8):
//     아이콘은 흰 동그라미에 파랑 선과 후광(step-icon), "내 게임 위치" 딱지는 파랑으로 꽉 채운다. 단계 이름, 숫자는 검정 그대로다("파란색 도배" 금지).
//     칸 면은 흰 판, 나머지 칸은 회색을 한 단 짙게 해서 밝기 차이로 띄운다 — 면에 파랑을 칠하지 않는다(체리색 물든 면은 "별로", 색 면, 색 띠 금지는 전역 지시).
//   명예의 전당이 내 위치면 "최종 목표" 자리에 이 딱지가 선다. 로그아웃 화면과 다른 칸에는 색이 없다.
// 걷은 것(같은 날): 칸 높이를 한 단씩 올린 계단("서로 높이는 왜 달라", "계단임?"), 진행 막대, 단계마다 다른 아이콘 색.
// 화살표 글자는 쓰지 않는다(AGENTS 4장) — 화살 모양은 칸 자체의 생김새다.
import { HeadLink, NewsHead } from "@/components/community/news-blocks";
import { LADDER_GOAL_BADGE, LADDER_MINE_BADGE, StepIcon } from "@/components/indie/ladder/step-icon";
import { cn } from "@/lib/cn";
import { LADDER, LADDER_STEPS, type LadderStep } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import type { LadderCounts } from "@/server/services/indie";

function countOf(step: LadderStep, c: LadderCounts): { label: string; value: string; unit: string } {
  const [m, k] =
    step === "entry" ? [M.stripApplied, c.appliedThisMonth] : step === "indie" ? [M.stripLive, c.liveTotal] : step === "rookie" ? [M.stripRookies, c.rookies] : [M.stripFamed, c.famed];
  return { label: m.label, value: m.value(k), unit: m.unit };
}

const TOP = LADDER_STEPS.length - 1;

export function LadderStrip({ current, counts, showMore = true }: { current?: LadderStep | null; counts?: LadderCounts | null; showMore?: boolean }) {
  return (
    <section aria-labelledby="ladder-strip-heading" className="flex flex-col gap-3">
      <NewsHead id="ladder-strip-heading" title={M.stripTitle} note={M.stripLead} action={showMore ? <HeadLink href={ROUTES.loungeLadder}>{M.stripMore}</HeadLink> : undefined} />
      <ol className="ladder-chev grid gap-2.5 sm:grid-cols-2 lg:flex lg:gap-0">
        {LADDER.map((s, i) => {
          const mine = s.key === current;
          const top = i === TOP;
          const c = counts ? countOf(s.key, counts) : null;
          return (
            <li
              key={s.key}
              aria-current={mine ? "step" : undefined}
              className={cn(
                "enter-item relative flex min-w-0 flex-1 flex-col gap-2.5 rounded-[var(--radius-md)] px-4 py-4 shadow-hair",
                mine ? "bg-[var(--ladder-face-mine)]" : current ? "bg-[var(--ladder-face-rest)]" : "bg-[var(--ladder-face)]",
              )}
              style={stagger(i)}
            >
              <span className="flex items-center justify-between gap-2">
                <StepIcon step={s.key} mine={mine} />
                {mine ? (
                  <span className={LADDER_MINE_BADGE}>
                    {M.myPosition}
                  </span>
                ) : top ? (
                  <span className={LADDER_GOAL_BADGE}>{M.stripGoal}</span>
                ) : (
                  <span className="text-[11px] font-bold tracking-[0.04em] text-dim">{M.stepEn(i + 1)}</span>
                )}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[17px] font-extrabold tracking-[-0.02em] text-ink">{s.name}</span>
                <span className="text-[12.5px] leading-snug text-mut">{s.short}</span>
              </span>
              {c && (
                <span className="mt-auto flex flex-col pt-1">
                  <span className="sr-only">{M.stripCountLabel(c.label, c.value, c.unit)}</span>
                  <span aria-hidden className="tabular-nums leading-[1.1] text-ink">
                    <b className="text-[30px] font-black tracking-[-0.03em]">{c.value}</b>
                    <span className="ml-0.5 text-[12px] font-bold text-mut">{c.unit}</span>
                  </span>
                  <span aria-hidden className="text-[12px] font-semibold text-dim">
                    {c.label}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
