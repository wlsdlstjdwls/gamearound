// 성장 사다리 읽기 — 인디게임 허브(/indie/hub), 라운지 홈의 승급 소식과 내 게임 현황(2026-11-30 라운지 고도화 기획안 v0.3).
// 새 점수를 세지 않는다. 순위는 fame.ts 의 getMonthRanking, listRookies 를 그대로 다시 쓴다 — 식이 두 벌이면 화면마다 순위가 달라진다.
//
// "승급 소식" 은 따로 쌓아 둔 사건 기록이 없다. 지금 상태에서 사실만 뽑는다:
//   최근 7일에 승인된 게임(인디 게임 입장, 그중 슈퍼루키에 든 것은 슈퍼루키 승급), 이번 달 명예의 전당 윗자리,
//   최근 7일에 처음 개발일지를 쓴 개발자(첫 개발일지 작성, 목업 01).
// 언제 슈퍼루키에 들었는지는 기록이 없어 "N일 전 진입" 처럼 적지 않는다 — 승인된 날만 적는다.
import "server-only";
import { and, count, desc, eq, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { hallOfFameMonths, indiePostLikes, indiePosts, posts, users } from "@/server/db/schema";
import { postPath } from "@/lib/community/constants";
import { indiePath } from "@/lib/routes";
import { authorNameSql } from "@/server/services/community/columns";
import { HOF_MIN_LIKES, HOF_PODIUM, kstYm, prevYm } from "@/lib/indie/fame";
import { daysToMonthConfirm, ladderStepOf, rookieDaysLeft, type LadderStep } from "@/lib/indie/ladder";
import type { IndieCardDto } from "@/lib/indie/dto";
import { cardColumns, isPublic, listRecentIndie, toCards } from "./read";
import { getMonthRanking, getMyFameStanding, listRookies, type RankedIndie, type RookieIndie } from "./fame";

/** 허브의 명예의 전당 줄 수(기획안 화면 6 "TOP 10 중 상위 5개") */
export const HUB_FAME_ROWS = 5;
/** 허브의 슈퍼루키 카드 수(기획안 화면 6 목업 세 장) */
export const HUB_ROOKIE_CARDS = 3;
/** 허브의 "명예의 전당 도전 중" 줄 수 */
export const HUB_CHALLENGER_ROWS = 4;
/** 허브의 "최근 등록된 인디 게임" 수. 순위 판이 다 빈 달에는 세 칸 카드 격자로 서서(indie/hub 화면) 3의 배수인 6이다 */
export const HUB_RECENT_ROWS = 6;
/** "이번 주" 의 길이(허브 전체 인디 칸의 신규 수, 승급 소식) */
const WEEK_DAYS = 7;
/** 승급 소식 줄 수(라운지 홈 오른쪽 칸) */
const NEWS_LIMIT = 5;

/** 찜 문턱(HOF_MIN_LIKES) 아래에서 이번 달 찜이 모이는 중인 게임 */
export type ChallengerIndie = { card: IndieCardDto; monthLikes: number };

export type IndieHub = {
  ym: string;
  daysToConfirm: number;
  ranking: RankedIndie[];
  /** 지난달 1위(확정됐으면 저장한 순위, 아니면 지난달 실시간) */
  lastTop: RankedIndie | null;
  /** 지난달 순위(slug -> 1부터). 목업 "▲ 2, NEW" 의 재료 — 없으면 새로 진입 */
  prevRanks: Record<string, number>;
  rookies: RookieIndie[];
  challengers: ChallengerIndie[];
  challengerCount: number;
  recent: IndieCardDto[];
  total: number;
  newThisWeek: number;
};

/** 이번 달 찜이 1개 이상, 문턱 미만인 공개 게임. limit 을 안 주면 수만 센다 */
function monthLikesQuery(ym: string) {
  const start = sql`(${`${ym}-01`}::date at time zone 'Asia/Seoul')`;
  const end = sql`((${`${ym}-01`}::date + interval '1 month') at time zone 'Asia/Seoul')`;
  return getDb()
    .select({ postId: indiePostLikes.postId, n: sql<number>`count(*)::int`.as("n") })
    .from(indiePostLikes)
    .where(and(gte(indiePostLikes.createdAt, start), lt(indiePostLikes.createdAt, end)))
    .groupBy(indiePostLikes.postId)
    .as("month_likes");
}

async function listChallengers(ym: string): Promise<{ items: ChallengerIndie[]; count: number }> {
  const likes = monthLikesQuery(ym);
  const where = and(isPublic, lt(likes.n, HOF_MIN_LIKES));
  const db = getDb();
  const [rows, [{ n }]] = await Promise.all([
    db.select({ ...cardColumns, monthLikes: likes.n }).from(indiePosts).innerJoin(likes, eq(likes.postId, indiePosts.id)).where(where).orderBy(desc(likes.n), desc(indiePosts.viewCount)).limit(HUB_CHALLENGER_ROWS),
    db.select({ n: count() }).from(indiePosts).innerJoin(likes, eq(likes.postId, indiePosts.id)).where(where),
  ]);
  const cards = new Map((await toCards(rows)).map((c) => [c.slug, c]));
  return { items: rows.flatMap((r) => (cards.has(r.slug) ? [{ card: cards.get(r.slug)!, monthLikes: r.monthLikes }] : [])), count: n };
}

async function countIndie(): Promise<{ total: number; newThisWeek: number }> {
  const [row] = await getDb()
    .select({
      total: sql<number>`count(*)::int`,
      week: sql<number>`(count(*) filter (where ${indiePosts.reviewedAt} >= now() - make_interval(days => ${WEEK_DAYS}::int)))::int`,
    })
    .from(indiePosts)
    .where(isPublic);
  return { total: row?.total ?? 0, newThisWeek: row?.week ?? 0 };
}

/** 인디게임 허브 한 화면. 질의는 서로 기다릴 일이 없어 한꺼번에 띄운다 */
export async function getIndieHub(): Promise<IndieHub> {
  const ym = kstYm(new Date());
  const [now, last, rookies, challengers, recent, counts] = await Promise.all([
    getMonthRanking(ym),
    getMonthRanking(prevYm(ym)),
    listRookies(),
    listChallengers(ym),
    listRecentIndie(HUB_RECENT_ROWS),
    countIndie(),
  ]);
  return {
    ym,
    daysToConfirm: daysToMonthConfirm(new Date()),
    ranking: now.items,
    lastTop: last.items[0] ?? null,
    prevRanks: Object.fromEntries(last.items.map((r, i) => [r.card.slug, i + 1])),
    rookies,
    challengers: challengers.items,
    challengerCount: challengers.count,
    recent,
    total: counts.total,
    newThisWeek: counts.newThisWeek,
  };
}

export type LadderNewsItem = { kind: "fame" | "rookie" | "indie" | "log"; key: string; href: string; title: string; rank: number | null; at: string | null };

/**
 * 승급 소식(머리 주석). 명예의 전당 윗자리가 먼저, 그다음 최근 7일 승인 게임(최신부터).
 * 같은 게임이 두 번 서지 않게 명예의 전당에 선 게임은 승인 줄에서 뺀다
 */
export async function listLadderNews(): Promise<LadderNewsItem[]> {
  const ym = kstYm(new Date());
  const [ranking, rookies, recent, firstLogs] = await Promise.all([
    getMonthRanking(ym),
    listRookies(),
    getDb()
      .select({ slug: indiePosts.slug, title: indiePosts.title, at: indiePosts.reviewedAt })
      .from(indiePosts)
      .where(and(isPublic, gte(indiePosts.reviewedAt, sql`now() - make_interval(days => ${WEEK_DAYS}::int)`)))
      .orderBy(desc(indiePosts.reviewedAt))
      .limit(NEWS_LIMIT),
    // 사람마다 첫 개발일지(distinct on 글쓴이, 가장 이른 글). 그 첫 글이 최근 7일 안인 사람만 쓴다
    getDb()
      .selectDistinctOn([posts.authorUserId], { id: posts.id, name: authorNameSql, at: posts.createdAt })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorUserId))
      .where(and(eq(posts.status, "published"), sql`${posts.category}::text = 'devlog'`))
      .orderBy(posts.authorUserId, posts.createdAt)
      .then((rows) => rows.filter((r) => new Date(r.at).getTime() >= Date.now() - WEEK_DAYS * 86_400_000)),
  ]);
  const fame: LadderNewsItem[] = ranking.items
    .slice(0, HOF_PODIUM)
    .map((r, i) => ({ kind: "fame", key: `fame-${r.card.slug}`, href: indiePath(r.card.slug), title: r.card.title, rank: i + 1, at: null }));
  const famed = new Set(ranking.items.slice(0, HOF_PODIUM).map((r) => r.card.slug));
  const rookieRank = new Map(rookies.map((r, i) => [r.card.slug, i + 1]));
  const fresh: LadderNewsItem[] = recent
    .filter((r) => !famed.has(r.slug))
    .map((r) => ({
      kind: rookieRank.has(r.slug) ? "rookie" : "indie",
      key: `new-${r.slug}`,
      href: indiePath(r.slug),
      title: r.title,
      rank: rookieRank.get(r.slug) ?? null,
      at: r.at ? new Date(r.at).toISOString() : null,
    }));
  const logs: LadderNewsItem[] = firstLogs.map((l) => ({ kind: "log", key: `log-${l.id}`, href: postPath(l.id, "devlog"), title: l.name, rank: null, at: new Date(l.at).toISOString() }));
  // 시각이 있는 소식은 최신부터, 명예의 전당 윗자리는 맨 앞(이번 달 내내 유효한 소식이라 시각이 없다)
  const dated = [...fresh, ...logs].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  return [...fame, ...dated].slice(0, NEWS_LIMIT);
}

/** 내 게임 하나의 사다리 위치(라운지 홈 "내 게임 현황", 내 게임 관리 머리 판) */
export type MyLadderStatus = {
  title: string;
  slug: string;
  step: LadderStep;
  /** 이번 달 명예의 전당 잠정 순위(TOP 밖이면 null) */
  fameRank: number | null;
  score: number;
  monthLikes: number;
  /** 순위 문턱까지 남은 찜 */
  needLikes: number;
  /** 한 계단 위(순위 밖이면 10위)까지 모자란 점수 */
  gapUp: number | null;
  rookieRank: number | null;
  /** 슈퍼루키 기간 남은 날(승인 30일이 지났거나 공개 전이면 null) */
  rookieDaysLeft: number | null;
  /** 승인 뒤 지난 날(공개 전이면 null) */
  daysSince: number | null;
};

/**
 * 내 게임 가운데 사다리에서 가장 높은 하나. 명예의 전당 자리(getMyFameStanding)가 고른 게임을 먼저 보고,
 * 공개 게임이 없으면 가장 최근 글(입장 단계)을 돌려준다. 글이 없으면 null
 */
/** slug 를 주면 그 게임 하나의 위치(내 게임 관리의 게임 고르기, 2026-11-30 목업 05) */
export async function getMyLadderStatus(userId: string, slug?: string): Promise<MyLadderStatus | null> {
  const db = getDb();
  const daysSince = sql<number | null>`floor(extract(epoch from (now() - ${indiePosts.reviewedAt})) / 86400.0)::int`;
  const [mine, standing, rookies, ranking] = await Promise.all([
    db
      .select({ slug: indiePosts.slug, title: indiePosts.title, live: sql<boolean>`(${isPublic})`, days: daysSince })
      .from(indiePosts)
      .where(eq(indiePosts.authorUserId, userId))
      .orderBy(desc(indiePosts.createdAt)),
    getMyFameStanding(),
    listRookies(),
    getMonthRanking(kstYm(new Date())),
  ]);
  if (mine.length === 0) return null;
  const rookieRank = new Map(rookies.map((r, i) => [r.card.slug, i + 1]));
  // 고르는 순서: 명예의 전당 순위 안 > 슈퍼루키 > 명예의 전당 자리가 고른 공개 게임 > 다른 공개 게임 > 최근 글
  const live = mine.filter((m) => m.live);
  const chosen = slug ? mine.find((m) => m.slug === slug) : undefined;
  const pick =
    chosen ??
    (standing?.rank ? live.find((m) => m.slug === standing.slug) : undefined) ??
    live.find((m) => rookieRank.has(m.slug)) ??
    (standing ? live.find((m) => m.slug === standing.slug) : undefined) ??
    live[0] ??
    mine[0];
  // 명예의 전당 자리(standing)는 가장 높은 공개 게임 하나만 센다 — 고른 게임이 그 게임이 아니면 점수, 찜은 이번 달 순위표에서 다시 읽는다
  const own = standing?.slug === pick.slug ? standing : null;
  const at = ranking.items.findIndex((r) => r.card.slug === pick.slug);
  const fameRank = own?.rank ?? (at >= 0 ? at + 1 : null);
  // 순위 안인데 자리(standing) 밖의 게임이면 한 계단 위 점수 차를 순위표에서 센다
  const ranked = at >= 0 ? ranking.items[at] : null;
  const gapFromTable = ranked && at > 0 ? Math.max(ranking.items[at - 1].score - ranked.score + 1, 1) : null;
  const rRank = rookieRank.get(pick.slug) ?? null;
  const since = pick.live && pick.days !== null ? Math.max(pick.days, 0) : null;
  return {
    title: pick.title,
    slug: pick.slug,
    step: ladderStepOf({ live: pick.live, fameRank, rookieRank: rRank }),
    fameRank,
    score: own?.score ?? ranked?.score ?? 0,
    monthLikes: own?.monthLikes ?? ranked?.likes ?? 0,
    needLikes: own ? own.needLikes : ranked ? 0 : pick.live ? HOF_MIN_LIKES : 0,
    gapUp: own ? own.gapUp : gapFromTable,
    rookieRank: rRank,
    rookieDaysLeft: since !== null ? rookieDaysLeft(since) : null,
    daysSince: since,
  };
}

/** 사다리 칸마다 한 줄 수치(기획안 v0.3 화면 1 "이번 달 신청 12건, 등록 게임 31개, 12자리 중 6개, 역대 선정작 12개") */
export type LadderCounts = { appliedThisMonth: number; liveTotal: number; rookies: number; famed: number };

export async function getLadderCounts(): Promise<LadderCounts> {
  const ym = kstYm(new Date());
  const db = getDb();
  const monthStart = sql`(${`${ym}-01`}::date at time zone 'Asia/Seoul')`;
  const [[applied], counts, rookies, [famed]] = await Promise.all([
    db.select({ n: count() }).from(indiePosts).where(gte(indiePosts.createdAt, monthStart)),
    countIndie(),
    listRookies(),
    db.select({ n: count() }).from(hallOfFameMonths).where(eq(hallOfFameMonths.rank, 1)),
  ]);
  return { appliedThisMonth: applied?.n ?? 0, liveTotal: counts.total, rookies: rookies.length, famed: famed?.n ?? 0 };
}
