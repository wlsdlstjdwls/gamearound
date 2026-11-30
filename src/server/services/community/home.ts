// 게시판 홈(S-10), 라운지 홈(S-16)의 소식 블록(기획서 v2.0 6.6 "같은 규칙으로 소식을 구성").
//   급상승: 최근 3일 안의 글을 (좋아요 + 댓글 x 2) / (경과일 + 1) 로 4개. 모자라면 전체 기간 인기순으로 채운다.
//   기다리는 글: 최근 14일, 댓글 0개, 최신순 6개.
// 질의를 모두 나란히 보낸다(Neon 왕복 1회분) — 홈은 첫 화면이라 줄 세운 왕복 수가 곧 속도다.
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { posts, users, type PostCategory } from "@/server/db/schema";
import { AWAITING_ANSWER_MAX_COMMENTS, LATEST_PROMO_LIMIT, RISING_LIMIT, RISING_WINDOW_DAYS, WAITING_LIMIT, WAITING_WINDOW_DAYS } from "@/lib/community/constants";
import type { BoardHomeDto, PostRowDto } from "./dto";
import { categoryIn, popularScoreSql, rowColumns, toRow } from "./columns";

/** 한국 날짜의 오늘 0시 — "오늘 올라온 글" 은 한국 사람의 오늘이다 */
const todayStartSql = sql`(date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')`;
const ageDaysSql = sql`(extract(epoch from (now() - ${posts.createdAt})) / 86400.0)`;

export async function getBoardHome(categories: readonly PostCategory[], waitingCategories: readonly PostCategory[], withPromos: boolean): Promise<BoardHomeDto> {
  const db = getDb();
  const live = and(eq(posts.status, "published"), categoryIn(categories));
  const base = () => db.select(rowColumns).from(posts).innerJoin(users, eq(users.id, posts.authorUserId));

  // 채움 후보(전체 기간 인기순)도 첫 묶음에서 같이 받는다(2026-10-30 쿼리 점검) — 글이 적은 지금은 오르는 글이 거의 늘 모자라
  // 채움 질의가 두 번째 왕복으로 줄을 섰다. 넉넉히 RISING_LIMIT * 2 를 받아 이미 뽑힌 글을 걸러 쓴다
  const [todayRows, countRows, latestRows, rising, waiting, promos, fillCandidates] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(posts).where(and(live, gte(posts.createdAt, todayStartSql))),
    db
      .select({ category: posts.category, n: sql<number>`count(*)::int`, today: sql<number>`(count(*) filter (where ${posts.createdAt} >= ${todayStartSql}))::int` })
      .from(posts)
      .where(live)
      .groupBy(posts.category),
    // 게시판 고르기 카드의 "최근 글" 한 줄 — 갈래마다 가장 새 글 하나(distinct on). posts_category_created_idx 를 탄다
    db
      .selectDistinctOn([posts.category], { category: posts.category, id: posts.id, title: posts.title })
      .from(posts)
      .where(live)
      .orderBy(posts.category, desc(posts.createdAt)),
    base()
      .where(and(live, sql`${posts.createdAt} >= now() - make_interval(days => ${RISING_WINDOW_DAYS}::int)`, sql`${popularScoreSql} > 0`))
      .orderBy(desc(sql`${popularScoreSql} / (${ageDaysSql} + 1)`), desc(posts.createdAt))
      .limit(RISING_LIMIT),
    waitingCategories.length === 0
      ? Promise.resolve([])
      : base()
          .where(and(eq(posts.status, "published"), categoryIn(waitingCategories), eq(posts.commentCount, 0), sql`${posts.createdAt} >= now() - make_interval(days => ${WAITING_WINDOW_DAYS}::int)`))
          .orderBy(desc(posts.createdAt))
          .limit(WAITING_LIMIT),
    withPromos ? base().where(and(eq(posts.status, "published"), eq(posts.category, "promo"))).orderBy(desc(posts.createdAt)).limit(LATEST_PROMO_LIMIT) : Promise.resolve([]),
    base().where(live).orderBy(desc(popularScoreSql), desc(posts.createdAt)).limit(RISING_LIMIT * 2),
  ]);

  // 대상이 모자라면 전체 기간으로 채운다(기획서 5.2). 이미 뽑은 글은 빼고, 반응 없는 글도 채움에 들어간다 — 빈 칸보다 낫다
  const picked = new Set(rising.map((r) => r.id));
  const risingRows = [...rising, ...fillCandidates.filter((r) => !picked.has(r.id))].slice(0, RISING_LIMIT);

  return {
    today: todayRows[0]?.n ?? 0,
    counts: Object.fromEntries(countRows.map((r) => [r.category, r.n])),
    todayCounts: Object.fromEntries(countRows.map((r) => [r.category, r.today])),
    latest: Object.fromEntries(latestRows.map((r) => [r.category, { id: r.id, title: r.title }])),
    rising: risingRows.map(toRow),
    waiting: waiting.map(toRow),
    latestPromos: promos.map(toRow),
  };
}

/**
 * 갈래마다 새 글 몇 줄(라운지 홈의 인원 모집, 개발 팁 줄, 2026-11-18 시안 C). 갈래마다 따로 묻되 나란히 보낸다 — 왕복은 한 번 몫이다.
 * 마이그레이션 0117 전이면 새 갈래는 빈 줄로 온다(categoryIn 주석).
 */
export async function getLatestByCategory<C extends PostCategory>(categories: readonly C[], limit: number): Promise<Record<C, PostRowDto[]>> {
  const db = getDb();
  const lists = await Promise.all(
    categories.map((c) =>
      db
        .select(rowColumns)
        .from(posts)
        .innerJoin(users, eq(users.id, posts.authorUserId))
        .where(and(eq(posts.status, "published"), categoryIn([c])))
        .orderBy(desc(posts.createdAt))
        .limit(limit),
    ),
  );
  return Object.fromEntries(categories.map((c, i) => [c, lists[i].map(toRow)])) as Record<C, PostRowDto[]>;
}

/**
 * 급상승 줄만(라운지 홈의 갈래 탭, 2026-11-30 기획안 v0.3 화면 1). getBoardHome 과 같은 식, 같은 채움 규칙이다 —
 * 탭마다 홈 전체를 다시 묻지 않으려고 따로 둔다. 질의 둘(오르는 글, 채움 후보)을 나란히 보낸다
 */
export async function listRising(categories: readonly PostCategory[]): Promise<PostRowDto[]> {
  const db = getDb();
  const live = and(eq(posts.status, "published"), categoryIn(categories));
  const base = () => db.select(rowColumns).from(posts).innerJoin(users, eq(users.id, posts.authorUserId));
  const [rising, fill] = await Promise.all([
    base()
      .where(and(live, sql`${posts.createdAt} >= now() - make_interval(days => ${RISING_WINDOW_DAYS}::int)`, sql`${popularScoreSql} > 0`))
      .orderBy(desc(sql`${popularScoreSql} / (${ageDaysSql} + 1)`), desc(posts.createdAt))
      .limit(RISING_LIMIT),
    base().where(live).orderBy(desc(popularScoreSql), desc(posts.createdAt)).limit(RISING_LIMIT * 2),
  ]);
  const picked = new Set(rising.map((r) => r.id));
  return [...rising, ...fill.filter((r) => !picked.has(r.id))].slice(0, RISING_LIMIT).map(toRow);
}

/**
 * 라운지 홈 "답변을 기다리는 글"(2026-11-30 기획안 v0.3 화면 1). 목업은 댓글 1개짜리 질문도 세운다("댓글 1 | 어제") —
 * 질문 딱지 "답변 기다리는 중" 과 같은 문턱(AWAITING_ANSWER_MAX_COMMENTS)이다. 최근 14일, 댓글 적은 글 먼저, 같으면 최신
 */
export async function listAwaitingAnswers(limit: number): Promise<PostRowDto[]> {
  const rows = await getDb()
    .select(rowColumns)
    .from(posts)
    .innerJoin(users, eq(users.id, posts.authorUserId))
    .where(
      and(
        eq(posts.status, "published"),
        categoryIn(["qna"]),
        sql`${posts.commentCount} <= ${AWAITING_ANSWER_MAX_COMMENTS}::int`,
        sql`${posts.createdAt} >= now() - make_interval(days => ${WAITING_WINDOW_DAYS}::int)`,
      ),
    )
    .orderBy(posts.commentCount, desc(posts.createdAt))
    .limit(limit);
  return rows.map(toRow);
}
