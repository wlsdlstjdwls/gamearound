// 인디게임 허브(/indie/hub, 2026-11-30 라운지 고도화 기획안 v0.3 화면 6) — 인디 게임 메뉴의 첫 화면.
//   현황 숫자 넷(순위 확정까지, 슈퍼루키 자리, 도전 중, 전체), 이번 달 명예의 전당 TOP 5와 지난달 1위 한 줄,
//   슈퍼루키 세 장, 명예의 전당 도전 중 | 최근 등록된 인디 게임, 등록 권유.
// 세 순위 판이 모두 비면 한 판으로 접고 최근 등록작을 카드로 넓게 세운다(2026-12-15 사용자 "빈 섹션 3개가 화면 대부분").
// 전에는 메뉴를 누르면 명예의 전당이 바로 열려 단계가 섞여 보였다(기획안 "현재"). 허브가 단계를 요약하고 각 하위 메뉴로 보낸다.
// 순위, 점수는 명예의 전당, 슈퍼루키 화면과 같은 함수에서 온다(services/indie/hub 머리 주석). 로그인을 묻지 않아 짧게 캐시한다.
import type { Metadata } from "next";
import { HeadLink, NEWS_BOX, NewsHead } from "@/components/community/news-blocks";
import { EmptyNote } from "@/components/empty-state";
import { DbUnavailable } from "@/components/db-unavailable";
import { IndieCard } from "@/components/indie/indie-card";
import { RankingTerms } from "@/components/indie/ranking-terms";
import { ChallengerRows, daysSince, HubFameRow, HubStatTile, RecentRows } from "@/components/indie/ladder/hub-blocks";
import { buttonClass } from "@/components/ui/button";
import { InvitePanel } from "@/components/ui/invite-panel";
import { SproutIcon, TrophyIcon, ClockIcon, TrendUpIcon } from "@/components/ui/icons";
import { Page, PageHead } from "@/components/ui/page";
import { ScreenIntro } from "@/components/ui/screen-intro";
import { Tag } from "@/components/ui/tag";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { nullIfDbUnavailable } from "@/lib/db-errors";
import { FAME_MESSAGES as F } from "@/lib/indie/fame";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indieDetailHref, INDIE_FROM } from "@/lib/indie/query";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import { getIndieHub, HUB_FAME_ROWS, HUB_ROOKIE_CARDS } from "@/server/services/indie";

// 찜, 조회가 쌓이며 순위가 움직이는 화면이라 명예의 전당, 슈퍼루키와 같게 5분 캐시한다
export const revalidate = 300;

export const metadata: Metadata = { title: M.hubTitle, description: M.hubLead };

/** 도전 중 칸의 이동 자리(같은 화면 아래 마디) */
const CHALLENGE_ID = "hub-challenge";

/** 지난달 1위 한 줄 — 순위 판이 비어도 선다 */
function LastTop({ lastTop }: { lastTop: { card: { slug: string; title: string } } }) {
  return (
    <p className="text-[13px] text-mut">
      {`${M.lastTopLead} `}
      <Link href={indieDetailHref(lastTop.card.slug, INDIE_FROM.hallOfFame)} className="font-bold text-ink underline-offset-[3px] hover:underline">
        {lastTop.card.title}
      </Link>
      {M.lastTopTail}
    </p>
  );
}

export default async function IndieHubPage() {
  const hub = await nullIfDbUnavailable(getIndieHub());
  const now = new Date().getTime();
  const boardsEmpty = hub !== null && hub.ranking.length === 0 && hub.rookies.length === 0 && hub.challengers.length === 0;
  return (
    <Page gap={26}>
      <PageHead menuScreen hideTitle title={M.hubEyebrow} />
      <ScreenIntro
        eyebrow={M.hubEyebrow}
        headline={M.hubTitle}
        lead={M.hubLead}
        action={
          <Link href={ROUTES.indieNew} className={buttonClass({ size: "sm" })}>
            {M.hubRegister}
          </Link>
        }
      />

      {!hub ? (
        <DbUnavailable retryHref={ROUTES.indieHub} />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <HubStatTile i={0} label={M.statConfirm} value={M.dDay(hub.daysToConfirm)} note={M.statConfirmNote} href={ROUTES.hallOfFame} />
            <HubStatTile i={1} label={M.statRookie} value={M.statRookieValue(hub.rookies.length)} note={M.statRookieNote} href={ROUTES.rookies} />
            <HubStatTile i={2} label={M.statChallenge} value={M.statChallengeValue(hub.challengerCount)} note={M.statChallengeNote} href={`#${CHALLENGE_ID}`} />
            <HubStatTile i={3} label={M.statTotal} value={M.statTotalValue(hub.total)} note={M.statTotalNote(hub.newThisWeek)} href={ROUTES.indie} />
          </ul>
          {/* 현황 숫자의 낱말(월 점수, 슈퍼루키, 찜 문턱) 풀이 — 숫자 바로 밑이 그 말을 처음 만나는 자리다 */}
          <RankingTerms />

          {boardsEmpty ? (
            // 세 판이 다 비면 한 판으로 접고, 최근 등록작을 카드로 넓게 세운다(ladder-messages 의 emptyBoards 주석)
            <>
              <div className={NEWS_BOX}>
                <EmptyNote icon={<TrophyIcon size={17} />} className="m-3" title={M.emptyBoardsTitle}>
                  {M.emptyBoardsLead}
                </EmptyNote>
              </div>
              {hub.lastTop && <LastTop lastTop={hub.lastTop} />}
              <section aria-labelledby="hub-recent-heading" className="flex min-w-0 flex-col gap-2.5">
                <NewsHead id="hub-recent-heading" title={M.recentTitle} action={<HeadLink href={ROUTES.indie}>{M.recentAll}</HeadLink>} />
                {hub.recent.length === 0 ? (
                  <div className={NEWS_BOX}>
                    <EmptyNote icon={<ClockIcon size={17} />} className="m-3" title={M.recentEmpty}>{M.rookieEmptyLead}</EmptyNote>
                  </div>
                ) : (
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {hub.recent.map((card, i) => (
                      <li key={card.slug} className="enter-item" style={stagger(i)}>
                        <IndieCard post={card} badge={<Tag tone="neutral">{M.daysAgo(daysSince(card.registeredAt, now))}</Tag>} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          ) : (
          <>
          <section aria-labelledby="hub-fame-heading" className="flex flex-col gap-2.5">
            <NewsHead id="hub-fame-heading" title={M.fameTitle} note={M.fameNote} action={<HeadLink href={ROUTES.hallOfFame}>{M.fameAll}</HeadLink>} />
            {hub.ranking.length === 0 ? (
              <div className={NEWS_BOX}>
                <EmptyNote icon={<TrophyIcon size={17} />} className="m-3" title={M.fameEmpty}>{M.fameEmptyLead}</EmptyNote>
              </div>
            ) : (
              <ol className={cn(NEWS_BOX, "divide-y divide-line-soft")}>
                {hub.ranking.slice(0, HUB_FAME_ROWS).map((item, i) => (
                  <HubFameRow key={item.card.slug} i={i} rank={i + 1} card={item.card} score={item.score} prevRank={hub.prevRanks[item.card.slug]} href={indieDetailHref(item.card.slug, INDIE_FROM.hallOfFame)} />
                ))}
              </ol>
            )}
            {hub.lastTop && <LastTop lastTop={hub.lastTop} />}
          </section>

          <section aria-labelledby="hub-rookie-heading" className="flex flex-col gap-2.5">
            <NewsHead id="hub-rookie-heading" title={M.rookieTitle} note={M.rookieNote} action={<HeadLink href={ROUTES.rookies}>{M.rookieAll}</HeadLink>} />
            {hub.rookies.length === 0 ? (
              <div className={NEWS_BOX}>
                <EmptyNote icon={<SproutIcon size={17} />} className="m-3" title={M.rookieEmpty}>{M.rookieEmptyLead}</EmptyNote>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {hub.rookies.slice(0, HUB_ROOKIE_CARDS).map((r, i) => {
                  // 목업 "슈퍼루키 | 12일 전 등록" 딱지와 "점수 64 조회 942 이번 달 1위" 줄. 점수, 순위는 이번 달 명예의 전당 값이다(순위 밖이면 조회만).
                  // 휴대폰에서도 세로 카드다 — 한 줄 카드(phoneRow)는 긴 딱지에 제목이 잘렸다(2026-11-30 390px 점검)
                  const at = hub.ranking.findIndex((x) => x.card.slug === r.card.slug);
                  const ranked = at >= 0 ? hub.ranking[at] : null;
                  return (
                    <li key={r.card.slug} className="enter-item" style={stagger(i)}>
                      <IndieCard
                        post={r.card}
                        from={INDIE_FROM.rookies}
                        // 딱지 둘로 가른다(2026-11-30 사용자 "슈퍼루키, 00일 전 등록은 뱃지 나눠서"): 단계는 파랑, 날짜는 회색
                        badge={
                          <>
                            <Tag>{M.stepRookie}</Tag>
                            <Tag tone="neutral">{F.daysAgo(r.daysSince)}</Tag>
                          </>
                        }
                        // 순위는 늘 선다(같은 날 "순위가 안 나오네"): 이번 달 명예의 전당 안이면 그 순위, 밖이면 슈퍼루키 순위
                        footer={
                          <span className="flex items-center justify-between gap-2 text-[12.5px] tabular-nums text-dim">
                            <span>{ranked ? M.rookieStats(ranked.score, r.card.viewCount) : F.views(r.card.viewCount)}</span>
                            <span className="font-bold text-ink">{ranked ? M.monthRank(at + 1) : M.rookieRankLabel(i + 1)}</span>
                          </span>
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* 두 판 높이를 맞춘다 — 칸을 늘이고(stretch) 판이 남은 높이를 채운다(2026-11-30 사용자 "서로 높이가 안 맞음") */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section id={CHALLENGE_ID} aria-labelledby="hub-challenge-heading" className="flex min-w-0 scroll-mt-[calc(var(--header-h)+16px)] flex-col gap-2.5">
              <NewsHead id="hub-challenge-heading" title={M.challengeTitle} note={M.challengeNote} />
              <div className={cn(NEWS_BOX, "flex-1")}>
                {hub.challengers.length === 0 ? <EmptyNote icon={<TrendUpIcon size={17} />} className="m-3" title={M.challengeEmpty}>{M.challengeEmptyLead}</EmptyNote> : <ChallengerRows items={hub.challengers} />}
              </div>
            </section>
            <section aria-labelledby="hub-recent-heading" className="flex min-w-0 flex-col gap-2.5">
              <NewsHead id="hub-recent-heading" title={M.recentTitle} action={<HeadLink href={ROUTES.indie}>{M.recentAll}</HeadLink>} />
              <div className={cn(NEWS_BOX, "flex-1")}>{hub.recent.length === 0 ? <EmptyNote icon={<ClockIcon size={17} />} className="m-3" title={M.recentEmpty}>{M.rookieEmptyLead}</EmptyNote> : <RecentRows items={hub.recent} now={now} />}</div>
            </section>
          </div>
          </>
          )}
        </>
      )}

      <InvitePanel icon={<SproutIcon size={26} />} eyebrow={M.ctaEyebrow} title={M.ctaTitle} body={M.ctaHubBody} primary={{ href: ROUTES.indieNew, label: M.ctaAction }} />
    </Page>
  );
}
