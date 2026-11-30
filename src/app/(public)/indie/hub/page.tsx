// 인디게임 허브(/indie/hub, 2026-11-30 라운지 고도화 기획안 v0.3 화면 6) — 인디 게임 메뉴의 첫 화면.
//   현황 숫자 넷(순위 확정까지, 슈퍼루키 자리, 도전 중, 전체), 이번 달 명예의 전당 TOP 5와 지난달 1위 한 줄,
//   슈퍼루키 세 장, 명예의 전당 도전 중 | 새로 올라온 인디 게임, 등록 권유.
// 전에는 메뉴를 누르면 명예의 전당이 바로 열려 단계가 섞여 보였다(기획안 "현재"). 허브가 단계를 요약하고 각 하위 메뉴로 보낸다.
// 순위, 점수는 명예의 전당, 슈퍼루키 화면과 같은 함수에서 온다(services/indie/hub 머리 주석). 로그인을 묻지 않아 짧게 캐시한다.
import type { Metadata } from "next";
import { HeadLink, NEWS_BOX, NewsHead, EmptyRow } from "@/components/community/news-blocks";
import { DbUnavailable } from "@/components/db-unavailable";
import { RankRow } from "@/components/indie/fame-rows";
import { IndieCard } from "@/components/indie/indie-card";
import { RankMark } from "@/components/indie/rank-mark";
import { ChallengerRows, HubStatTile, RecentRows } from "@/components/indie/ladder/hub-blocks";
import { buttonClass } from "@/components/ui/button";
import { InvitePanel } from "@/components/ui/invite-panel";
import { SproutIcon } from "@/components/ui/icons";
import { Page, PageHead, PageLead } from "@/components/ui/page";
import { Tag } from "@/components/ui/tag";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { nullIfDbUnavailable } from "@/lib/db-errors";
import { FAME_MESSAGES as F, prevYm, ymLabel } from "@/lib/indie/fame";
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

export default async function IndieHubPage() {
  const hub = await nullIfDbUnavailable(getIndieHub());
  const now = new Date().getTime();
  return (
    <Page gap={26}>
      <PageHead
        menuScreen
        leadRow
        title={M.hubTitle}
        action={
          <Link href={ROUTES.indieNew} className={buttonClass({ size: "sm" })}>
            {M.hubRegister}
          </Link>
        }
      >
        <PageLead>{M.hubLead}</PageLead>
      </PageHead>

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

          <section aria-labelledby="hub-fame-heading" className="flex flex-col gap-2.5">
            <NewsHead id="hub-fame-heading" title={M.fameTitle} note={M.fameNote} action={<HeadLink href={ROUTES.hallOfFame}>{M.fameAll}</HeadLink>} />
            {hub.ranking.length === 0 ? (
              <div className={NEWS_BOX}>
                <EmptyRow title={M.fameEmpty} lead={M.fameEmptyLead} />
              </div>
            ) : (
              <ol className="flex flex-col gap-2">
                {hub.ranking.slice(0, HUB_FAME_ROWS).map((item, i) => (
                  <RankRow key={item.card.slug} to={indieDetailHref(item.card.slug, INDIE_FROM.hallOfFame)} rank={<RankMark rank={i + 1} unit={F.rankUnit} />} item={item} />
                ))}
              </ol>
            )}
            {hub.lastTop && <p className="text-[12.5px] text-dim">{M.lastTop(ymLabel(prevYm(hub.ym)), hub.lastTop.card.title)}</p>}
          </section>

          <section aria-labelledby="hub-rookie-heading" className="flex flex-col gap-2.5">
            <NewsHead id="hub-rookie-heading" title={M.rookieTitle} note={M.rookieNote} action={<HeadLink href={ROUTES.rookies}>{M.rookieAll}</HeadLink>} />
            {hub.rookies.length === 0 ? (
              <div className={NEWS_BOX}>
                <EmptyRow title={M.rookieEmpty} lead={M.rookieEmptyLead} />
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {hub.rookies.slice(0, HUB_ROOKIE_CARDS).map((r, i) => (
                  // 딱지는 "N일 전 등록" 하나다 — 순위까지 붙이면 휴대폰 한 줄 카드에서 제목이 잘렸다(2026-11-30 390px 점검). 순서가 곧 순위다
                  <li key={r.card.slug} className="enter-item" style={stagger(i)}>
                    <IndieCard post={r.card} from={INDIE_FROM.rookies} phoneRow badge={<Tag>{F.daysAgo(r.daysSince)}</Tag>} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <section id={CHALLENGE_ID} aria-labelledby="hub-challenge-heading" className="flex min-w-0 scroll-mt-[calc(var(--header-h)+16px)] flex-col gap-2.5">
              <NewsHead id="hub-challenge-heading" title={M.challengeTitle} note={M.challengeNote} />
              <div className={NEWS_BOX}>
                {hub.challengers.length === 0 ? <EmptyRow title={M.challengeEmpty} lead={M.challengeEmptyLead} /> : <ChallengerRows items={hub.challengers} />}
              </div>
            </section>
            <section aria-labelledby="hub-recent-heading" className="flex min-w-0 flex-col gap-2.5">
              <NewsHead id="hub-recent-heading" title={M.recentTitle} action={<HeadLink href={ROUTES.indie}>{M.recentAll}</HeadLink>} />
              <div className={cn(NEWS_BOX)}>{hub.recent.length === 0 ? <EmptyRow title={M.recentEmpty} lead={M.rookieEmptyLead} /> : <RecentRows items={hub.recent} now={now} />}</div>
            </section>
          </div>
        </>
      )}

      <InvitePanel icon={<SproutIcon size={26} />} title={M.ctaTitle} body={M.ctaBody} primary={{ href: ROUTES.indieNew, label: M.ctaAction }} />
      <p className="text-[12px] text-dim">{M.hubFootnote}</p>
    </Page>
  );
}
