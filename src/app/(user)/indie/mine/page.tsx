// /indie/mine — 내 게임 관리. 2026-11-30 라운지 고도화 기획안 v0.3 화면 5(목업 05_내게임관리) 그대로 다시 세웠다(사용자 "기획서 보고 만들어").
//   머리: "내 게임 관리" + "게임 추가 등록"
//   게임 고르기 칩: "구름 위 미니골프 | 인디", "새벽 강 | 승인 대기" — 고른 게임은 주소(?game=slug)에 실린다
//   왼쪽: 현재 단계 판(단계, 순위 | 슈퍼루키 | 명예의 전당, 이번 달 점수, 네 칸 막대), 이번 주 조회 막대 그림, 잠긴 통계(메이커 멤버십이 아니면)
//   오른쪽: 다음에 할 일(+ 개발일지 쓰러 가기), 내 배지(배지 셋, 저장, 링크, 소개글용 코드, 배지 방문, 공유 카드)
//   아래: 고른 게임 한 줄(MineRow) — 승인 상태, 반려 사유, 고치기, 지우기가 이 줄에만 있어 고른 게임 것만 세운다(목록은 탭이 대신한다)
// 예전 맨 위 집계 넷, 탭(등록현황 | 통계), 명예의 전당 도전 판, 사다리 한 줄은 목업에 없어 걷었다. 통계 화면 길은 잠긴 통계 판이 낸다.
// 반려된 글은 줄의 "고쳐서 다시 신청" 으로 고치기 화면에 간다 — 저장하면 다시 승인 대기다(services/indie/write).
import { PlanNudge } from "@/components/payments/plan-nudge";
import type { Metadata } from "next";
import Link from "next/link";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { WriteLink } from "@/components/community/write-link";
import { EmptyState } from "@/components/empty-state";
import { GamepadIcon } from "@/components/ui/icons";
import { DailyBars, DailyBarsSkeleton } from "@/components/indie/daily-bars";
import { MyBadges, MyBadgesSkeleton } from "@/components/indie/ladder/my-badges";
import { NextActions, NextActionsSkeleton } from "@/components/indie/ladder/next-actions";
import { StageCard, StageCardSkeleton } from "@/components/indie/ladder/stage-card";
import { MineRow, MineRowSkeleton } from "@/components/indie/mine-row";
import { buttonClass } from "@/components/ui/button";
import { Bone } from "@/components/ui/skeleton";
import { FormMessage } from "@/components/ui/form-message";
import { NavChip, NavPendingScope, PendingRegion } from "@/components/ui/nav-pending";
import { Page, PageHead } from "@/components/ui/page";
import { ComingSoonButton } from "@/components/ui/coming-soon-button";
import { ScreenIntro } from "@/components/ui/screen-intro";
import { cn } from "@/lib/cn";
import { firstParam } from "@/lib/games-query";
import { INDIE_POSTS_PER_USER_MAX } from "@/lib/indie/constants";
import { MINE_MESSAGES as MM } from "@/lib/indie/ladder-messages";
import { INDIE_FORM_MESSAGES as M, INDIE_MESSAGES, INDIE_REVIEW_MESSAGES as RV } from "@/lib/indie/messages";
import { PAID_PRODUCTS_ON } from "@/lib/payments/flags";
import { indieStatsDetailPath, ROUTES } from "@/lib/routes";
import { requireUserOrRedirect } from "@/server/auth/guards";
import { getIndieBadges, getMyIndieStats, getMyLadderStatus, getMyMonthRanks, listMyIndiePosts } from "@/server/services/indie";
import { getMyMembership } from "@/server/services/membership/read";

export const metadata: Metadata = { title: RV.title, robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** 이번 주 조회 막대 그림의 날 수(목업 "월 화 수 목 금 토 일") */
const WEEK_DAYS = 7;
const GAME_PARAM = "game";

export default async function IndieMinePage({ searchParams }: Props) {
  const user = await requireUserOrRedirect();
  const [posts, sp] = await Promise.all([listMyIndiePosts(user.id), searchParams]);
  const full = posts.length >= INDIE_POSTS_PER_USER_MAX;
  const asked = firstParam(sp[GAME_PARAM]);
  // 고른 게임: 주소의 slug, 없으면 서비스가 사다리에서 가장 높은 게임을 고른다
  const [status, stats, membership, ranks] = await Promise.all([
    posts.length > 0 ? getMyLadderStatus(user.id, asked && posts.some((p) => p.slug === asked) ? asked : undefined).catch(() => null) : Promise.resolve(null),
    posts.length > 0 ? getMyIndieStats(user.id).catch(() => null) : Promise.resolve(null),
    getMyMembership(user.id).catch(() => null),
    getMyMonthRanks(posts.filter((p) => p.review === "approved").map((p) => p.id)).catch(() => new Map<string, number>()),
  ]);
  const picked = status ? posts.find((p) => p.slug === status.slug) ?? null : null;
  // 공개 = 서비스의 isPublic 과 같은 셋(승인, 공개, 대표 이미지). 이미지 조건을 빼면 이미지 없는 게임에 "플레이테스트 모집 열기" 가 서고,
  // 들어가면 "게임이 공개된 뒤에 모집을 열 수 있어요" 로 막혔다(2026-12-04 사용자). 그 게임은 공개 전 할 일(스크린샷 올리기)을 본다
  const live = picked && picked.review === "approved" && picked.status === "published" && picked.hasCover ? picked : null;
  const badges = live ? await getIndieBadges(live.slug).catch(() => null) : null;
  const row = picked && stats ? stats.rows.find((r) => r.id === picked.id) : undefined;
  const week = row && stats ? stats.days.slice(-WEEK_DAYS).map((d, i) => ({ day: d.day, value: row.viewsByDay.slice(-WEEK_DAYS)[i] ?? 0 })) : null;
  // 기간 안 회원(해지 예약도 기간 끝까지 혜택)이면 잠금을 풀어 보여 준다
  const isMaker = membership?.status === "active" || membership?.status === "canceling";

  return (
    <Page gap={20}>
      <PageHead menuScreen hideTitle title={RV.title} />
      <ScreenIntro headline={MM.title} action={!full && <WriteLink href={ROUTES.indieNew}>{MM.addGame}</WriteLink>} />
      {firstParam(sp.full) && full && <FormMessage tone="info">{M.tooManyPosts(INDIE_POSTS_PER_USER_MAX)}</FormMessage>}

      {posts.length === 0 ? (
        <EmptyState icon={<GamepadIcon size={22} />} title={M.mineEmpty} description={RV.emptyLead} action={{ href: ROUTES.indieNew, label: INDIE_MESSAGES.register }} />
      ) : (
        <NavPendingScope>
          {/* 게임 고르기 — 게임 이름만 단 탭(2026-11-30 사용자 "구분이 안 되고 | 구분자도 그렇다"). 상태(승인 대기, 반려, 단계)는 아래 현재 단계 판이 말한다.
              고른 탭은 검은 알약(라운지 급상승 탭과 같은 꼴). 누른 순간 켜지고 아래는 흐려진다(AGENTS 6장, ui/nav-pending) */}
          <nav aria-label={MM.pickLabel} className="flex flex-wrap gap-1.5">
            {posts.map((p) => (
              <NavChip
                key={p.id}
                group="mine-game"
                href={`${ROUTES.indieMine}?${GAME_PARAM}=${encodeURIComponent(p.slug)}`}
                active={p.slug === status?.slug}
                outline
                ink
              >
                {p.title}
              </NavChip>
            ))}
          </nav>
          <PendingRegion className="flex flex-col gap-5" skeleton={<MineSkeleton />}>
            <div className={MINE_GRID}>
              <div className="flex min-w-0 flex-col gap-5">
                {status && picked && <StageCard status={status} review={picked.review} />}
                {week && (
                  <div className={cn(NEWS_BOX, "flex flex-col gap-2 p-4 sm:p-5")}>
                    <DailyBars title={MM.weekTitle} totalLabel={MM.weekTotal} points={week} />
                  </div>
                )}
                {/* 잠긴 통계(목업 05 의 3번). 메이커 멤버십이면 잠금 대신 날짜별 통계로 바로 간다.
                    유료 상품을 숨긴 동안(lib/payments/flags)은 잠금 판을 세우지 않는다 — 2026-12-03 사용자 "멤버십 아직 오픈 아니라 숨겨줘".
                    가입할 길이 없는 잠금은 영영 못 여는 문이라, 그동안은 누구나 날짜별 통계로 바로 간다(flags 머리 주석과 같은 약속) */}
                {picked &&
                  (isMaker || !PAID_PRODUCTS_ON ? (
                    <Link href={indieStatsDetailPath(picked.id)} className={buttonClass({ variant: "secondary", size: "md", className: "self-start" })}>
                      {MM.openStats}
                    </Link>
                  ) : (
                    <div className={cn(NEWS_BOX, "flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5")}>
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-black tracking-[0.06em] text-ink-2">{MM.lockTag}</span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-[14px] font-bold text-ink">{MM.lockTitle}</span>
                        <span className="text-[12.5px] text-mut">{MM.lockBody}</span>
                      </span>
                      {/* 멤버십은 아직 열지 않았다 — 누르면 준비 중 팝업(2026-11-30 사용자) */}
                      <ComingSoonButton label={MM.lockAction} lead={MM.soonLead} body={MM.soonBody} className="shrink-0" />
                    </div>
                  ))}
              </div>
              <div className="flex flex-col gap-5">
                {picked && <NextActions post={picked} live={!!live} rejected={picked.review === "rejected"} />}
                {badges && <MyBadges slug={badges.slug} title={badges.title} badges={badges.badges} visits={badges.badgeVisits} />}
              </div>
            </div>

            {/* 공개 중인 게임이 있을 때만 광고 안내 판 — 걸 게임이 없는 사람에게 값부터 내밀지 않는다(10-28) */}
            {PAID_PRODUCTS_ON && posts.some((p) => p.review === "approved" && p.status === "published") && <PlanNudge />}
            {/* 내가 올린 게임 줄 목록은 숨겼다(2026-11-30 사용자 "탭별로 분리해 뒀잖아"). 고치기, 지우기, 반려 사유는 현재 단계 판 아래 줄이 맡는다.
                되살리려면 MineRow 줄을 여기 다시 세운다(git 기록 참고) */}
            {picked && <MineRow post={picked} rank={ranks.get(picked.id)} i={0} />}
          </PendingRegion>
        </NavPendingScope>
      )}
    </Page>
  );
}

// 왼쪽 판 기둥 + 오른쪽 360px 기둥. 실물과 스켈레톤이 같은 값을 써야 결과가 와도 기둥 폭이 바뀌지 않는다
const MINE_GRID = "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]";

/**
 * 다시 조회 중(다른 게임 탭을 누른 뒤) 아래 자리의 스켈레톤. 판마다 제 부품 옆의 *Skeleton 을 실물과 같은 자리에 세운다:
 * 왼쪽 현재 단계 판, 이번 주 조회 막대, 통계 단추 | 오른쪽 다음에 할 일, 내 배지 | 아래 고른 게임 한 줄
 */
function MineSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className={MINE_GRID}>
        <div className="flex min-w-0 flex-col gap-5">
          <StageCardSkeleton />
          <div className={cn(NEWS_BOX, "flex flex-col gap-2 p-4 sm:p-5")}>
            <DailyBarsSkeleton />
          </div>
          <Bone className="h-10 w-32 self-start rounded-[var(--radius-sm)]" />
        </div>
        <div className="flex flex-col gap-5">
          <NextActionsSkeleton />
          <MyBadgesSkeleton />
        </div>
      </div>
      <MineRowSkeleton />
    </div>
  );
}
