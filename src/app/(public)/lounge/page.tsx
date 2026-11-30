// 개발자 라운지 홈 — 2026-11-30 라운지 고도화 기획안 v0.3 화면 1(목업 01_라운지홈) 그대로 다시 세웠다.
//   머리 판: "내 게임, 손전등에서 명예의 전당까지" + 설명 + 등록, 사다리 단추 | 오른쪽 "N월 주목작 마감까지 D-n" 과 윗자리 셋
//   게임 성장 사다리: 네 칸(그림, 단계 이름, 한 줄 조건, 칸마다 수치), 로그인한 사람은 내 게임 칸에 "내 게임 위치"
//   왼쪽: 내 게임(순위, 찜 문턱, 슈퍼루키 기간, 점수와 다음 순위) | 급상승 인기글(갈래 탭, 묶인 인디 게임 그림과 단계 딱지) | 내 개발 현황
//   오른쪽: 이번 주 승급 소식(짧은 줄) | 답변을 기다리는 글
// 사용자 손질(2026-11-30): 머리의 라운지 설명 문구와 단추(내 게임 관리, 글 작성)를 걷고, 이용 가이드 판을 걷고 답변을 기다리는 글을 오른쪽에 두었다.
//   글쓰기는 개발일지, 질문/피드백 게시판 머리의 단추가 맡는다.
// 내 개발 현황(30일 반응 타일, lounge/home-blocks)은 목업에 없지만 11-18 사용자가 다듬어 세운 판이라 급상승 아래에 남긴다.
import type { Metadata } from "next";
import Link from "next/link";
import { HeadLink, NEWS_BOX, NewsHead, RisingRows } from "@/components/community/news-blocks";
import { DevStatusCard } from "@/components/lounge/home-blocks";
import { RisingTabs } from "@/components/lounge/rising-tabs";
import { DbUnavailable } from "@/components/db-unavailable";
import { EmptyNote } from "@/components/empty-state";
import { LoungeHero } from "@/components/indie/ladder/lounge-hero";
import { LadderStrip } from "@/components/indie/ladder/strip";
import { MyLadderCard } from "@/components/indie/ladder/my-status";
import { Page, PageHead } from "@/components/ui/page";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/cn";
import { LOUNGE_CATEGORIES } from "@/lib/community/constants";
import { COMMUNITY_MESSAGES as M } from "@/lib/community/messages";
import { nullIfDbUnavailable } from "@/lib/db-errors";
import { formatAgo } from "@/lib/format";
import { kstYm } from "@/lib/indie/fame";
import { daysToMonthConfirm } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as LM } from "@/lib/indie/ladder-messages";
import { LOUNGE_MESSAGES as L } from "@/lib/lounge/messages";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import { countUnseenCommentsOnMyPosts, listAwaitingAnswers, listRising } from "@/server/services/community";
import type { PostRowDto } from "@/server/services/community";
import {
  getLadderCounts,
  getMonthRanking,
  getMyIndieTrend,
  getMyLadderStatus,
  listLadderNews,
  listMyIndiePosts,
  listRookies,
  type LadderNewsItem,
  type MyLadderStatus,
} from "@/server/services/indie";
import type { IndieMineRowDto, IndieStatsTrend } from "@/lib/indie/dto";
import { getCurrentUser } from "@/server/services/users";

// 사람마다 내 게임 판과 사다리 위치가 달라 요청마다 그린다
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: M.loungeTitle, description: L.lead };

/** 오른쪽 "답변을 기다리는 글" 줄 수(목업 01 의 셋) */
const WAITING_ROWS = 3;

/** 승급 소식 한 줄(목업 01 "● 빛의 조각 슈퍼루키 승급 / 어제") — 점, 게임 이름, 무슨 일, 오른쪽 지난 시간 */
function NewsRow({ n, now, i }: { n: LadderNewsItem; now: number; i: number }) {
  const what = n.kind === "fame" && n.rank ? LM.newsFameUp(n.rank) : n.kind === "rookie" ? LM.newsRookieUp : n.kind === "log" ? LM.newsFirstLog : LM.newsIndie;
  return (
    <li className="enter-item" style={stagger(i)}>
      <Link href={n.href} className="press flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-surface-2">
        <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", n.kind === "fame" || n.kind === "rookie" ? "bg-ink" : "bg-dim")} />
        <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">
          <b className="font-bold">{n.title}</b> <span className="text-ink-2">{what}</span>
        </span>
        {n.at && <span className="shrink-0 text-[12px] tabular-nums text-dim">{formatAgo(n.at, now)}</span>}
      </Link>
    </li>
  );
}

/** 답변을 기다리는 글 한 줄(목업 01 "타이틀 로고 A/B 중 어느 쪽이 나을까요? / 댓글 0 | 3시간 전") */
function WaitingRow({ p, now, i }: { p: PostRowDto; now: number; i: number }) {
  return (
    <li className="enter-item" style={stagger(i)}>
      <Link href={p.href} className="press flex flex-col gap-0.5 px-4 py-2.5 transition-colors hover:bg-surface-2">
        <span className="truncate text-[13.5px] font-semibold text-ink">{p.title}</span>
        <span className="text-[12px] tabular-nums text-dim">{LM.waitingMeta(p.commentCount, formatAgo(p.createdAt, now))}</span>
      </Link>
    </li>
  );
}

export default async function LoungeHomePage() {
  const mineFor = (user: Awaited<ReturnType<typeof getCurrentUser>>): Promise<[IndieMineRowDto[], number, IndieStatsTrend | null, MyLadderStatus | null]> =>
    user
      ? Promise.all([listMyIndiePosts(user.id), countUnseenCommentsOnMyPosts(user.id, LOUNGE_CATEGORIES), getMyIndieTrend(user.id), getMyLadderStatus(user.id)])
      : Promise.resolve([[], 0, null, null]);
  const userP = getCurrentUser().catch(() => null);
  const ym = kstYm(new Date());
  const [user, loaded] = await Promise.all([
    userP,
    nullIfDbUnavailable(
      Promise.all([
        listRising(LOUNGE_CATEGORIES),
        listRising(["devlog"]),
        listRising(["qna"]),
        listAwaitingAnswers(WAITING_ROWS),
        userP.then(mineFor),
        listLadderNews(),
        getMonthRanking(ym),
        listRookies(),
        getLadderCounts(),
      ]),
    ),
  ]);
  const now = new Date().getTime();

  return (
    <Page gap={24}>
      {/* 머리 설명과 단추는 걷었다(2026-11-30 사용자) — 화면 이름은 메뉴 띠가, 설명과 길은 아래 머리 판이 맡는다 */}
      <PageHead menuScreen hideTitle title={L.title} />
      {!loaded ? (
        <DbUnavailable retryHref={ROUTES.lounge} />
      ) : (
        (() => {
          const [risingAll, risingLog, risingQna, waiting, [mine, reactions, trend, ladder], news, ranking, rookies, counts] = loaded;
          const famed = new Set(ranking.items.map((r) => r.card.slug));
          const rookieSet = new Set(rookies.map((r) => r.card.slug));
          // 급상승 줄의 사다리 단계 딱지(목업 "빛의 조각 [슈퍼루키] 개발일지"). 높은 단계부터 본다
          const stepOf = (slug: string) =>
            famed.has(slug) ? <Tag tone="neutral">{LM.stepFame}</Tag> : rookieSet.has(slug) ? <Tag tone="neutral">{LM.stepRookie}</Tag> : <Tag tone="outline">{LM.stepIndie}</Tag>;
          const rows = (posts: PostRowDto[]) => <RisingRows posts={posts} now={now} stepOf={stepOf} />;
          return (
            <>
              <LoungeHero ranking={ranking.items} daysToConfirm={daysToMonthConfirm(new Date())} month={Number(ym.slice(5))} />
              <LadderStrip current={ladder?.step ?? null} counts={counts} />
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="flex min-w-0 flex-col gap-7">
                  {user && <MyLadderCard status={ladder} />}
                  <section aria-labelledby="rising-heading" className="flex flex-col gap-2.5">
                    <NewsHead id="rising-heading" title={M.rising} note={LM.risingNote} action={<HeadLink href={ROUTES.loungeAll}>{M.allPostsLink}</HeadLink>} />
                    <RisingTabs
                      label={LM.risingTabs}
                      tabs={[
                        { key: "all", label: LM.tabAll, panel: rows(risingAll) },
                        { key: "devlog", label: LM.tabDevlog, panel: rows(risingLog) },
                        { key: "qna", label: LM.tabQna, panel: rows(risingQna) },
                      ]}
                    />
                  </section>
                  {user && (
                    <DevStatusCard
                      hasGames={mine.length > 0}
                      trend={trend}
                      status={[
                        { label: L.statApproved, value: mine.filter((p) => p.review === "approved").length, unit: L.unitGame },
                        { label: L.statPendingLabel, value: mine.filter((p) => p.review === "pending").length, unit: L.unitCase },
                        { label: L.statReactionsLabel, value: reactions, unit: L.unitComment, href: ROUTES.loungeComments },
                      ]}
                    />
                  )}
                </div>
                <div className="flex flex-col gap-6 lg:sticky lg:top-[calc(var(--header-h)+16px)]">
                  <section aria-labelledby="ladder-news-heading" className="flex flex-col gap-2.5">
                    <NewsHead id="ladder-news-heading" title={LM.newsTitle} />
                    <div className={NEWS_BOX}>
                      {news.length === 0 ? (
                        <EmptyNote className="m-3" title={LM.newsEmpty}>
                          {LM.newsEmptyLead}
                        </EmptyNote>
                      ) : (
                        <ul className="divide-y divide-line-soft py-1">
                          {news.map((n, i) => (
                            <NewsRow key={n.key} n={n} now={now} i={i} />
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                  <section aria-labelledby="waiting-heading" className="flex flex-col gap-2.5">
                    <div className="flex flex-col gap-0.5">
                      <NewsHead id="waiting-heading" title={LM.waitingTitle} action={<HeadLink href={ROUTES.loungeQna}>{L.allLink}</HeadLink>} />
                      <p className="text-[12.5px] text-dim">{LM.waitingNote}</p>
                    </div>
                    <div className={NEWS_BOX}>
                      {waiting.length === 0 ? (
                        <EmptyNote className="m-3">{LM.waitingEmpty}</EmptyNote>
                      ) : (
                        <ul className="divide-y divide-line-soft py-1">
                          {waiting.map((p, i) => (
                            <WaitingRow key={p.id} p={p} now={now} i={i} />
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </>
          );
        })()
      )}
    </Page>
  );
}
