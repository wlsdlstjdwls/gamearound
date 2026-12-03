// /lounge/playtests(옛 /playtests, 2026-12-03 옮김) — 플레이테스트 모아 보기(2026-10-27, 기획서 3장 5번, 4.3 메이커 멤버십 "플레이테스트 모집 상단 고정").
// 공개 인디 게임의 열린 모집을 마감이 가까운 순서로 세운다. 맨 위 몇 칸은 메이커 멤버십 개발자의 모집이고 "광고" 표시를 단다 —
// 돈을 내고 앞자리에 선 것이라 유료 노출 규칙(기획서 4.1)을 그대로 탄다.
// 2026-11-30 라운지 고도화 기획안 v0.3 화면 2(사용자 "기획서대로"): 개발자 라운지 메뉴의 칸이 되었다(lib/nav). 그래서
//   - 머리는 메뉴 화면 문법(menuScreen, 설명 + "테스트 모집하기")이다
//   - 거르기 칩 셋(전체, 모집 중, 마감 임박)은 서버를 다시 부르지 않고 그 자리에서 거른다(components/indie/playtest-filter)
//   - 카드 아래 모집 현황 막대, D-n, 피드백 수, "테스트 참여하기"(카드 전체가 게임 페이지 신청 판으로 간다)
//   - 오른쪽 칸: 내 게임 테스트 모집하기(세 단계 + 모집 글 쓰기), 방금 올라온 피드백
//   아래 참여 권유 판과 빈 칸(OpenSlot)은 걷었다 — 오른쪽 모집 판이 같은 길을 낸다.
import type { Metadata } from "next";
import Link from "next/link";
import { NEWS_BOX, NewsHead } from "@/components/community/news-blocks";
import { DbUnavailable } from "@/components/db-unavailable";
import { EmptyNote, EmptyState } from "@/components/empty-state";
import { IndieCard } from "@/components/indie/indie-card";
import { PlaytestFilterScope } from "@/components/indie/playtest-filter";
import { AdLabel } from "@/components/ui/ad-label";
import { TicketIcon, ChatIcon } from "@/components/ui/icons";
import { buttonClass } from "@/components/ui/button";
import { Page, PageHead, SectionHead } from "@/components/ui/page";
import { ScreenIntro } from "@/components/ui/screen-intro";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/cn";
import { nullIfDbUnavailable } from "@/lib/db-errors";
import { formatDotDate } from "@/lib/format";
import { PLAYTEST_SOON_DAYS, playtestDaysLeft, type PlaytestFilter } from "@/lib/indie/playtest";
import { PLAYTEST_MESSAGES as M, PLAYTEST_PHASE_LABEL } from "@/lib/indie/playtest-messages";
import { indieDetailHref } from "@/lib/indie/query";
import { stagger } from "@/lib/motion";
import { PROMO_MESSAGES } from "@/lib/promo/messages";
import { ROUTES } from "@/lib/routes";
import { listOpenPlaytests, listPlaytestFeedback, type PlaytestCardDto, type PlaytestFeedbackDto } from "@/server/services/indie";

// 신청 수와 마감이 움직이는 화면이라 짧게 캐시한다. 신청, 모집 열기, 마감은 액션이 이 주소를 민다
export const revalidate = 60;

export const metadata: Metadata = { title: M.listTitle, description: M.listLead };

/** 오른쪽 "방금 올라온 피드백" 줄 수 */
const FEEDBACK_ROWS = 4;
/** 피드백 한 줄에 싣는 글자 수 — 두 줄 안에서 끝나는 길이 */
const FEEDBACK_SNIPPET = 60;

const FILTER_LABELS = { all: M.filterAll, open: M.filterOpen, soon: M.filterSoon } as const;

function Footer({ item, now }: { item: PlaytestCardDto; now: Date }) {
  const { playtest: p } = item;
  const pct = Math.min(Math.round((p.applicants / Math.max(p.slots, 1)) * 100), 100);
  return (
    <div className="flex flex-col gap-2">
      <span className="truncate text-[13.5px] font-semibold text-ink">{p.title}</span>
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between text-[12px]">
          <span className="text-dim">{M.progress}</span>
          <span className="font-semibold tabular-nums text-ink-2">{M.progressValue(p.applicants, p.slots)}</span>
        </div>
        <span className="h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden>
          <span className="block h-full rounded-full bg-ink-2" style={{ width: `${pct}%` }} />
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] tabular-nums text-dim">{`${M.feedback(item.feedback)} | ${M.closesAt(formatDotDate(p.closesAt.toISOString()))}`}</span>
        {/* 카드 전체가 게임 페이지(신청 판)로 가는 링크라 단추 모양 글자만 둔다 — 링크 안에 링크를 또 두지 않는다 */}
        <span aria-hidden className="shrink-0 rounded-lg bg-ink px-2.5 py-1 text-[12px] font-bold text-on-ink">
          {M.join}
        </span>
      </div>
      {p.phase !== "open" && <span className="sr-only">{PLAYTEST_PHASE_LABEL[p.phase]}</span>}
      <span className="sr-only">{M.dDay(playtestDaysLeft(p.closesAt, now))}</span>
    </div>
  );
}

/** 칩마다 붙일 개수 — 카드의 data-pt-phase, data-pt-soon 과 같은 판정이어야 칩 숫자와 남는 카드 수가 어긋나지 않는다 */
function filterCounts(items: PlaytestCardDto[], now: Date): Record<PlaytestFilter, number> {
  return {
    all: items.length,
    open: items.filter((i) => i.playtest.phase === "open").length,
    soon: items.filter((i) => playtestDaysLeft(i.playtest.closesAt, now) < PLAYTEST_SOON_DAYS).length,
  };
}

function Grid({ items, ad, from = 0, now }: { items: PlaytestCardDto[]; ad?: boolean; from?: number; now: Date }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item, i) => {
        const left = playtestDaysLeft(item.playtest.closesAt, now);
        return (
          <li key={item.playtest.id} data-pt-phase={item.playtest.phase} data-pt-soon={left < PLAYTEST_SOON_DAYS ? "1" : "0"} className="enter-item flex flex-col" style={stagger(from + i)}>
            <IndieCard
              post={item.card}
              badge={
                <>
                  {ad && <AdLabel />}
                  {/* D-n 은 회색, 마감 임박만 빨강(꼬리표 색은 파랑, 회색, 빨강 셋, components/ui/tag). 인원이 차면 주황 "인원 마감" */}
                  <Tag tone={item.playtest.phase !== "open" ? "warn" : left < PLAYTEST_SOON_DAYS ? "danger" : "neutral"}>
                    {item.playtest.phase === "open" ? M.dDay(left) : PLAYTEST_PHASE_LABEL[item.playtest.phase]}
                  </Tag>
                </>
              }
              footer={<Footer item={item} now={now} />}
            />
          </li>
        );
      })}
    </ul>
  );
}

function FeedbackRows({ items }: { items: PlaytestFeedbackDto[] }) {
  return (
    <ul className="divide-y divide-line-soft">
      {items.map((f, i) => (
        <li key={f.id} className="enter-item" style={stagger(i)}>
          <Link href={indieDetailHref(f.slug)} className="press flex flex-col gap-0.5 px-4 py-3 transition-colors hover:bg-surface-2">
            <span className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">{f.body.replace(/\s+/g, " ").slice(0, FEEDBACK_SNIPPET)}</span>
            <span className="truncate text-[12px] text-dim">{`${f.gameTitle} | ${formatDotDate(f.at)}`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function PlaytestsPage() {
  const loaded = await nullIfDbUnavailable(Promise.all([listOpenPlaytests(), listPlaytestFeedback(FEEDBACK_ROWS)]));
  const now = new Date();
  return (
    <Page gap={22}>
      <PageHead menuScreen hideTitle title={M.listTitle} />
      <ScreenIntro
        eyebrow={M.listTitle}
        headline={M.listHeadline}
        lead={M.listLead}
        action={
          <Link href={ROUTES.indieMine} className={buttonClass({ size: "sm" })}>
            {M.headAction}
          </Link>
        }
      />
      {!loaded ? (
        <DbUnavailable retryHref={ROUTES.playtests} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-5">
            {loaded[0].pinned.length + loaded[0].rest.length === 0 ? (
              <EmptyState icon={<TicketIcon size={22} />} title={M.listEmpty} description={M.listEmptyLead} action={{ href: ROUTES.indie, label: M.toIndie }} />
            ) : (
              <PlaytestFilterScope labels={FILTER_LABELS} counts={filterCounts([...loaded[0].pinned, ...loaded[0].rest], now)}>
                {loaded[0].pinned.length > 0 && (
                  <section aria-labelledby="playtests-pinned" className="flex flex-col gap-3">
                    <SectionHead id="playtests-pinned" title={PROMO_MESSAGES.featuredTitle} size="sub" />
                    <Grid items={loaded[0].pinned} ad now={now} />
                  </section>
                )}
                {loaded[0].rest.length > 0 && <Grid items={loaded[0].rest} from={loaded[0].pinned.length} now={now} />}
                <p data-pt-none className={cn(NEWS_BOX, "px-5 py-5 text-[14px] font-bold text-ink")}>
                  {M.filterNone}
                </p>
              </PlaytestFilterScope>
            )}
          </div>
          <aside className="flex flex-col gap-6 lg:sticky lg:top-[calc(var(--header-h)+16px)]">
            <section aria-labelledby="pt-host-heading" className="flex flex-col gap-2.5">
              <NewsHead id="pt-host-heading" title={M.hostTitle} />
              <div className={cn(NEWS_BOX, "flex flex-col gap-3.5 p-4")}>
                <ol className="flex flex-col gap-3">
                  {M.hostSteps.map((s, i) => (
                    <li key={s.title} className="flex gap-3">
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-[12px] font-black tabular-nums text-ink">
                        {i + 1}
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-[13.5px] font-bold text-ink">{s.title}</span>
                        <span className="text-[12px] leading-snug text-mut">{s.body}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <Link href={ROUTES.indieMine} className={buttonClass({ size: "sm", className: "w-full justify-center" })}>
                  {M.hostAction}
                </Link>
              </div>
            </section>
            <section aria-labelledby="pt-feedback-heading" className="flex flex-col gap-2.5">
              <NewsHead id="pt-feedback-heading" title={M.feedbackTitle} />
              <div className={NEWS_BOX}>
                {loaded[1].length === 0 ? (
                  // 빈 자리도 아이콘 줄로 선다(2026-11-30 사용자 "아이콘도 없고") — 판 안 빈 자리 공용 부품(empty-state 의 EmptyNote)
                  <div className="p-3">
                    <EmptyNote icon={<ChatIcon size={17} />}>{M.feedbackEmpty}</EmptyNote>
                  </div>
                ) : (
                  <FeedbackRows items={loaded[1]} />
                )}
              </div>
            </section>
          </aside>
        </div>
      )}
    </Page>
  );
}
