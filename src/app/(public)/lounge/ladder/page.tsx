// 성장 사다리(/lounge/ladder, 2026-11-30 라운지 고도화 기획안 v0.3 화면 3, 목업 03_성장사다리) — 어떻게 올라가고 무엇을 받는지 한 장으로.
//   머리: 이름표 "성장 사다리" + "등록한 게임이 올라가는 길" + 설명(목업 문장 그대로)
//   네 단계: 세로로 쌓은 칸. 칸마다 단계 그림, 단계 이름과 설명, "올라가는 조건"(동그라미), "받는 혜택"(파랑 체크).
//     칸 색은 라운지 홈 사다리 줄과 같다(2026-12-04 사용자 "스텝별 색상이 달라서, 노란색도 구리다", "라운지 홈 성장 사다리는 보긴 한 거니"):
//     네 칸 모두 옅은 회색, 흰 동그라미 아이콘, 끝 칸은 "최종 목표" 딱지로만 가른다. 단계별 파랑, 금빛 면(기획안 v0.3 화면 3)은 걷었다.
//     로그인한 사람의 게임이 선 칸에는 줄과 같은 "내 게임 위치" 표시(후광 아이콘, 꽉 찬 딱지, 흰 면, 나머지 칸은 회색 한 단 짙게)를 단다.
//     단계 칸의 그림과 이름은 칸 세로 가운데에 선다(같은 날 "아이콘이 위로 쏠려 있다"). 2026-11-30 사용자 "잘 눈에 안 띈다, 시각화"
//   한 달 흐름 세 칸 | 점수 식 — 두 판 높이를 같게 맞춘다(같은 날 "서로 높이가 달라 안 예쁘다")
//   등록 권유.
// 조건과 혜택, 점수 식은 lib/indie/ladder 표 하나에서 온다 — 라운지 홈 사다리 줄, 허브와 같은 말을 한다.
// 내 단계는 Suspense 안에서 읽는다 — 먼저 표시 없는 네 칸을 그리고(조건, 혜택은 바로 읽힌다), 내 단계를 읽으면 표시가 붙은 칸으로 갈아 끼운다.
//   이 때문에 요청마다 그리는 화면이 됐다(쿠키를 읽는다). 로그아웃이거나 게임이 없으면 표시 없이 그대로다.
import type { Metadata } from "next";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { Suspense } from "react";
import { LADDER_GOAL_BADGE, LADDER_MINE_BADGE, StepIcon } from "@/components/indie/ladder/step-icon";
import { Page, PageHead } from "@/components/ui/page";
import { ScreenIntro } from "@/components/ui/screen-intro";
import { InvitePanel } from "@/components/ui/invite-panel";
import { CheckIcon, SproutIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { LADDER, LADDER_SCORE_ROWS, LADDER_STEPS, type LadderStep } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import { getMyLadderStatus } from "@/server/services/indie";
import { getCurrentUser } from "@/server/services/users";

export const metadata: Metadata = { title: M.title, description: M.lead };

/** 조건 상자(빈 동그라미)와 혜택 상자(파랑 체크). 상자 면은 칸 면보다 한 단 밝게(회색 칸) 또는 어둡게(흰 칸) 띄운다 */
function Box({ label, items, tone, face }: { label: string; items: readonly string[]; tone: "cond" | "gain"; face: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] px-3.5 py-3", face)}>
      <span className={cn("text-[12px] font-bold", "text-ink-2")}>{label}</span>
      <ul className="flex flex-col gap-1.5 text-[13.5px] leading-snug text-ink">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            {tone === "gain" ? (
              <CheckIcon size={14} className="mt-[3px] shrink-0 text-acc" aria-hidden />
            ) : (
              <span aria-hidden className="mt-[5px] size-2 shrink-0 rounded-full border-[1.5px] border-dim" />
            )}
            <span className="min-w-0">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TOP = LADDER_STEPS.length - 1;

/** 로그인했으면 내 게임의 단계를 읽어 표시를 단다. 못 읽으면(로그아웃, 게임 없음, DB 오류) 표시 없이 그린다 */
async function MyLadderSteps() {
  const user = await getCurrentUser().catch(() => null);
  const status = user ? await getMyLadderStatus(user.id).catch(() => null) : null;
  return <LadderSteps current={status?.step ?? null} />;
}

function LadderSteps({ current }: { current: LadderStep | null }) {
  return (
    <ol className="flex flex-col gap-3" aria-label={M.headTitle}>
      {LADDER.map((s, i) => {
        const mine = s.key === current;
        return (
          <li
            key={s.key}
            aria-current={mine ? "step" : undefined}
            className={cn(
              "enter-item relative grid gap-4 rounded-[var(--radius-md)] px-4 py-4 shadow-hair sm:px-6 sm:py-5 lg:grid-cols-[260px_minmax(0,1fr)_minmax(0,1fr)] lg:gap-5",
              mine ? "bg-[var(--ladder-face-mine)]" : current ? "bg-[var(--ladder-face-rest)]" : "bg-[var(--ladder-face)]",
            )}
            style={stagger(i)}
          >
            <div className="flex items-center gap-3.5 lg:self-center">
              <StepIcon step={s.key} size="lg" mine={mine} />
              <div className="flex min-w-0 flex-col items-start gap-0.5">
                {mine ? (
                  <span className={cn(LADDER_MINE_BADGE, "mb-0.5")}>{M.myPosition}</span>
                ) : i === TOP ? (
                  <span className={cn(LADDER_GOAL_BADGE, "mb-0.5")}>{M.stripGoal}</span>
                ) : (
                  <span className="text-[11.5px] font-bold tracking-[0.04em] text-dim">{M.stepEn(i + 1)}</span>
                )}
                <h2 className="text-[19px] font-extrabold tracking-[-0.03em] text-ink">{s.name}</h2>
                <p className="text-[13px] leading-snug text-mut">{s.lead}</p>
              </div>
            </div>
            <Box label={M.conditions} items={s.conditions} tone="cond" face={mine ? "bg-surface-2/70" : "bg-surface/75"} />
            <Box label={M.benefits} items={s.benefits} tone="gain" face={mine ? "bg-surface-2/70" : "bg-surface/75"} />
          </li>
        );
      })}
    </ol>
  );
}

export default function LadderPage() {
  return (
    <Page gap={24}>
      <PageHead menuScreen hideTitle title={M.title} />
      {/* 목업 머리 문장과 설명 그대로(2026-11-30 사용자 "타이틀이랑 설명이 빠졌다", "작은 글자 왜 빼니") */}
      <ScreenIntro eyebrow={M.title} headline={M.headTitle} lead={M.lead} />

      {/* 진행 막대(위 가로 막대, 칸 사이 세로 막대)는 걷었다 — 2026-12-03 사용자 "이상한 바, 끝까지 차지도 않고 이상하다, 없애".
          이 화면은 내 위치가 없는 안내판이라 막대가 늘 마지막 칸 앞에서 멈춘 채로 서서, 진행이 아니라 덜 찬 막대로 읽혔다 */}
      <Suspense fallback={<LadderSteps current={null} />}>
        <MyLadderSteps />
      </Suspense>

      {/* 두 판의 높이를 맞춘다 — 격자 칸을 늘이고(stretch) 판이 칸을 채운다 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="ladder-flow-heading" className="flex flex-col gap-2.5">
          <h2 id="ladder-flow-heading" className="text-[17px] font-extrabold tracking-[-0.03em] text-ink">
            {M.flowTitle}
          </h2>
          <ol className={cn(NEWS_BOX, "grid flex-1 divide-y divide-line-soft sm:grid-cols-3 sm:divide-x sm:divide-y-0")}>
            {M.flow.map((f, i) => (
              // 목업 03 의 세 줄 그대로: 언제(이름표), 무엇(굵게), 설명. 번호 동그라미까지 네 층으로 쌓았더니 "보기 불편" 했다(2026-11-30 사용자)
              <li key={f.title} className="enter-item flex flex-col items-start gap-2 px-4 py-4" style={stagger(i)}>
                <span className="text-[12px] font-bold leading-none text-acc">{f.when}</span>
                <span className="flex flex-col gap-1">
                  <span className="text-[15px] font-extrabold tracking-[-0.02em] text-ink">{f.title}</span>
                  <span className="text-[13px] leading-[1.55] text-mut">{f.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="ladder-score-heading" className="flex flex-col gap-2.5">
          <h2 id="ladder-score-heading" className="text-[17px] font-extrabold tracking-[-0.03em] text-ink">
            {M.scoreTitle}
          </h2>
          <div className={cn(NEWS_BOX, "flex flex-1 flex-col justify-between gap-3 px-4 py-4 sm:px-5")}>
            <dl className="divide-y divide-line-soft">
              {LADDER_SCORE_ROWS.map((r) => (
                <div key={r.label} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-2 first:pt-0 last:pb-0">
                  <dt className="text-[13px] font-bold text-ink">{r.label}</dt>
                  <dd className="text-[13px] leading-snug text-ink-2">{r.value}</dd>
                </div>
              ))}
            </dl>
            <p className="whitespace-pre-line rounded-[var(--radius-sm)] bg-surface-2/70 px-3 py-2.5 text-[12.5px] leading-[1.6] text-ink-2">{M.scoreNote}</p>
          </div>
        </section>
      </div>

      <InvitePanel solid icon={<SproutIcon size={26} />} title={M.ctaTitle} body={M.ctaBody} primary={{ href: ROUTES.indieNew, label: M.ctaAction }} />
    </Page>
  );
}
