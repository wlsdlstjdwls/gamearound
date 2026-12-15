// 슈퍼루키(기획서 v2.0 S-09): 승인된 지 30일 미만인 인디 게임 중 주목도 상위 12개. 더보기, 쪽 번호 없이 이 화면에서만 선다.
// 점수는 lib/indie/fame 머리 주석. 카드마다 "N일 전 등록" 딱지를 제목 앞에 붙인다(목업 indRec). 아래 각주가 뽑는 기준을 말한다.
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { IndieCard } from "@/components/indie/indie-card";
import { DbUnavailable } from "@/components/db-unavailable";
import { EmptyState } from "@/components/empty-state";
import { Page, PageHead } from "@/components/ui/page";
import { INDIE_SCREEN_INTROS as INTRO } from "@/lib/indie/ladder-messages";
import { ScreenIntro } from "@/components/ui/screen-intro";
import { RankingTerms } from "@/components/indie/ranking-terms";
import { Tag } from "@/components/ui/tag";
import { nullIfDbUnavailable } from "@/lib/db-errors";
import { FAME_MESSAGES as M } from "@/lib/indie/fame";
import { stagger } from "@/lib/motion";
import { INDIE_FROM } from "@/lib/indie/query";
import { ROUTES } from "@/lib/routes";
import { listRookies } from "@/server/services/indie";
import { InvitePanel } from "@/components/ui/invite-panel";
import { INVITE_MESSAGES as IV } from "@/lib/indie/messages";
import { SproutIcon } from "@/components/ui/icons";

// 찜, 조회가 쌓이며 순위가 움직이는 화면이라 짧게 캐시한다
export const revalidate = 300;

export const metadata: Metadata = { title: M.rookieTitle, description: M.rookieLead };

export default async function RookiesPage() {
  const rookies = await nullIfDbUnavailable(listRookies());
  return (
    <Page gap={22}>
      {/* 머리는 인디게임 허브와 같은 꼴(2026-11-30 사용자 "상단에 이 구조로 다른 화면들도") */}
      <PageHead menuScreen hideTitle title={M.rookieTitle} />
      <ScreenIntro
          eyebrow={INTRO.rookies.eyebrow}
          headline={INTRO.rookies.headline}
          lead={INTRO.rookies.lead}
          action={
            <Link href={ROUTES.indieNew} className={buttonClass({ size: "sm" })}>
              {INTRO.action}
            </Link>
          }
        />
      {/* 순위 낱말 풀이(월 점수, 찜 문턱, 슈퍼루키) — 허브와 같은 판이다 */}
      <RankingTerms />
      {!rookies ? (
        <DbUnavailable retryHref={ROUTES.rookies} />
      ) : rookies.length === 0 ? (
        <EmptyState icon={<SproutIcon size={22} />} title={M.rookieEmpty} description={M.rookieEmptyLead} action={{ href: ROUTES.indieNew, label: M.rookieCta }} />
      ) : (
        <ul className={HOME_GRID_CLASS}>
          {rookies.map((r, i) => (
            <li key={r.card.slug} className="enter-item" style={stagger(i)}>
              {/* "N일 전 등록" 은 제목 앞 딱지로(목업 indRec) — 카드 밖 아랫줄에 두면 옆 카드의 것과 헷갈린다 */}
              <IndieCard post={r.card} from={INDIE_FROM.rookies} badge={<Tag>{M.daysAgo(r.daysSince)}</Tag>} />
            </li>
          ))}
        </ul>
      )}
      {/* 참여 권유(components/ui/invite-panel) — 게임이 적을 때 아래가 비어 보이지 않게, 다음 행동 하나를 권한다 */}
      <InvitePanel
        icon={<SproutIcon size={26} />}
        title={IV.rookies.title}
        body={IV.rookies.body}
        secondary={{ href: ROUTES.signUp, label: IV.join }}
        primary={{ href: ROUTES.indieNew, label: IV.rookies.action }}
      />
    </Page>
  );
}
