// 성장 사다리(/lounge/ladder, 2026-11-30 라운지 고도화 기획안 v0.3 화면 3) — 어떻게 올라가고 무엇을 받는지 한 장으로.
//   네 단계 카드(번호, 이름, 설명 | 올라가는 조건 | 받는 혜택), 한 달 흐름 세 칸, 점수 식, 등록 권유.
// 조건과 혜택, 점수 식은 lib/indie/ladder 표 하나에서 온다 — 라운지 홈 사다리 줄, 허브와 같은 말을 한다.
// DB 를 읽지 않는 정적 화면이다. 그래서 라운지 홈의 loading 뼈대가 대신 뜰 틈이 없다(미리 그린 HTML 이 바로 온다).
// 내 단계는 이 화면에서 짚지 않는다 — 짚으려면 쿠키를 읽어 정적 화면이 요청마다 다시 그려진다. 내 위치는 라운지 홈과 내 게임 관리가 말한다.
import type { Metadata } from "next";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { Page, PageHead, PageLead } from "@/components/ui/page";
import { InvitePanel } from "@/components/ui/invite-panel";
import { SproutIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { LADDER, LADDER_SCORE_ROWS } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = { title: M.title, description: M.lead };

function Bullets({ label, items }: { label: string; items: readonly string[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[12px] font-bold text-dim">{label}</span>
      <ul className="flex flex-col gap-1 text-[13.5px] leading-snug text-ink-2">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-dim" />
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
      <PageHead menuScreen title={M.title}>
        <PageLead>{M.lead}</PageLead>
      </PageHead>

      <ol className="flex flex-col gap-2.5" aria-label={M.headTitle}>
        {LADDER.map((s, i) => (
          <li key={s.key} className={cn(NEWS_BOX, "enter-item grid gap-4 px-4 py-4 sm:px-6 sm:py-5 lg:grid-cols-[240px_minmax(0,1fr)_minmax(0,1fr)] lg:gap-8")} style={stagger(i)}>
            <div className="flex items-start gap-3">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-[15px] font-black tabular-nums text-ink">
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[11.5px] font-bold text-dim">{M.step(i + 1)}</span>
                <h2 className="text-[17px] font-extrabold tracking-[-0.03em] text-ink">{s.name}</h2>
                <p className="text-[13px] leading-snug text-mut">{s.lead}</p>
              </div>
            </div>
            <Bullets label={M.conditions} items={s.conditions} />
            <Bullets label={M.benefits} items={s.benefits} />
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="ladder-flow-heading" className="flex flex-col gap-2.5">
          <h2 id="ladder-flow-heading" className="text-[17px] font-extrabold tracking-[-0.03em] text-ink">
            {M.flowTitle}
          </h2>
          <ol className="grid gap-2 sm:grid-cols-3">
            {M.flow.map((f, i) => (
              <li key={f.title} className={cn(NEWS_BOX, "enter-item flex flex-col gap-1 px-4 py-3.5")} style={stagger(i)}>
                <span className="text-[11.5px] font-bold text-acc">{f.when}</span>
                <span className="text-[14.5px] font-extrabold tracking-[-0.02em] text-ink">{f.title}</span>
                <span className="text-[12.5px] leading-snug text-mut">{f.body}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="ladder-score-heading" className="flex flex-col gap-2.5">
          <h2 id="ladder-score-heading" className="text-[17px] font-extrabold tracking-[-0.03em] text-ink">
            {M.scoreTitle}
          </h2>
          <div className={cn(NEWS_BOX, "flex flex-col gap-3 px-4 py-4 sm:px-5")}>
            <dl className="divide-y divide-line-soft">
              {LADDER_SCORE_ROWS.map((r) => (
                <div key={r.label} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-2 first:pt-0 last:pb-0">
                  <dt className="text-[13px] font-bold text-ink">{r.label}</dt>
                  <dd className="text-[13px] leading-snug text-ink-2">{r.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[12px] leading-snug text-dim">{M.scoreNote}</p>
          </div>
        </section>
      </div>

      <InvitePanel icon={<SproutIcon size={26} />} title={M.ctaTitle} body={M.ctaBody} primary={{ href: ROUTES.indieNew, label: M.ctaAction }} />
      <p className="text-[12px] text-dim">{M.footnote}</p>
    </Page>
  );
}
