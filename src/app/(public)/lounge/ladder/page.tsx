// 성장 사다리(/lounge/ladder, 2026-11-30 라운지 고도화 기획안 v0.3 화면 3, 목업 03_성장사다리) — 어떻게 올라가고 무엇을 받는지 한 장으로.
//   머리: 이름표 "성장 사다리" + "등록한 게임이 올라가는 길" + 설명(목업 문장 그대로)
//   네 단계: 세로로 잇는 길(타임라인). 칸마다 단계 그림(오를수록 짙어진다), 단계 이름과 설명,
//     "올라가는 조건"(회색 상자, 동그라미), "받는 혜택"(옅은 파랑 상자, 체크). 같은 날 회색으로 내렸다가 "성장 사다리는 다시 색상 넣어줘" 로 되돌렸다.
//     단계 칸의 그림과 이름은 칸 세로 가운데에 선다(같은 날 "아이콘이 위로 쏠려 있다"). 2026-11-30 사용자 "잘 눈에 안 띈다, 시각화"
//   한 달 흐름 세 칸 | 점수 식 — 두 판 높이를 같게 맞춘다(같은 날 "서로 높이가 달라 안 예쁘다")
//   등록 권유.
// 조건과 혜택, 점수 식은 lib/indie/ladder 표 하나에서 온다 — 라운지 홈 사다리 줄, 허브와 같은 말을 한다.
// DB 를 읽지 않는 정적 화면이다. 내 단계는 여기서 짚지 않는다 — 짚으려면 쿠키를 읽어 정적 화면이 요청마다 다시 그려진다.
import type { Metadata } from "next";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { StepIcon } from "@/components/indie/ladder/step-icon";
import { Page, PageHead } from "@/components/ui/page";
import { ScreenIntro } from "@/components/ui/screen-intro";
import { InvitePanel } from "@/components/ui/invite-panel";
import { CheckIcon, SproutIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { LADDER, LADDER_SCORE_ROWS } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = { title: M.title, description: M.lead };

/** 조건 상자(회색 면, 빈 동그라미)와 혜택 상자(옅은 파랑 면, 체크). 상자 면이 둘의 성격을 먼저 가른다 */
function Box({ label, items, tone }: { label: string; items: readonly string[]; tone: "cond" | "gain" }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] px-3.5 py-3", tone === "gain" ? "bg-acc-soft" : "bg-surface-2/70")}>
      <span className={cn("text-[12px] font-bold", tone === "gain" ? "text-acc" : "text-ink-2")}>{label}</span>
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

export default function LadderPage() {
  return (
    <Page gap={24}>
      <PageHead menuScreen hideTitle title={M.title} />
      {/* 목업 머리 문장과 설명 그대로(2026-11-30 사용자 "타이틀이랑 설명이 빠졌다", "작은 글자 왜 빼니") */}
      <ScreenIntro eyebrow={M.title} headline={M.headTitle} lead={M.lead} />

      <ol className="relative flex flex-col gap-3" aria-label={M.headTitle}>
        {/* 네 칸을 세로로 잇는 길 — 그림 가운데를 지난다. 칸이 그 위에 얹혀 칸 사이에서만 보인다 */}
        <span aria-hidden className="absolute bottom-10 left-[39px] top-10 w-0.5 rounded-full bg-line-strong sm:left-[47px]" />
        {LADDER.map((s, i) => (
          <li
            key={s.key}
            className={cn(
              NEWS_BOX,
              "enter-item relative grid gap-4 px-4 py-4 sm:px-6 sm:py-5 lg:grid-cols-[260px_minmax(0,1fr)_minmax(0,1fr)] lg:gap-5",
              s.key === "fame" && "shadow-[inset_0_0_0_1.5px_var(--acc)]",
            )}
            style={stagger(i)}
          >
            <div className="flex items-center gap-3.5 lg:self-center">
              <StepIcon step={s.key} size="lg" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[11.5px] font-bold tracking-[0.04em] text-dim">{M.stepEn(i + 1)}</span>
                <h2 className="text-[19px] font-extrabold tracking-[-0.03em] text-ink">{s.name}</h2>
                <p className="text-[13px] leading-snug text-mut">{s.lead}</p>
              </div>
            </div>
            <Box label={M.conditions} items={s.conditions} tone="cond" />
            <Box label={M.benefits} items={s.benefits} tone="gain" />
          </li>
        ))}
      </ol>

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
                <span className="rounded-md bg-acc-soft px-2 py-1 text-[12px] font-bold leading-none text-acc">{f.when}</span>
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

      <InvitePanel icon={<SproutIcon size={26} />} title={M.ctaTitle} body={M.ctaBody} primary={{ href: ROUTES.indieNew, label: M.ctaAction }} />
    </Page>
  );
}
