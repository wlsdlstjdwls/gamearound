// 회원의 최근 본 게임(표와 그 까닭은 db/schema-recent-views 머리 주석). 찜 목록 화면의 최근 본 게임 탭, 상세 화면의 기록이 부른다.
//  - recordView(kind, slug): 상세를 열 때. 이미 있으면 본 시각만 앞당긴다
//  - mergeViews(items): 손님일 때 브라우저에 쌓인 목록을 계정으로 옮길 때. 계정 쪽이 더 최근이면 그대로 둔다
//  - listRecentViews(): 본 순서대로. 제목, 표지는 지금 값을 붙이고, 지워진 게임과 내려간 인디 글은 빠진다
//  - removeView(kind, slug), clearViews()
// 모든 쓰기는 지금 로그인한 사람의 줄만 건드린다(user_id 조건). 게임과 인디 글은 상세 주소의 slug 로 받는다 — 클라이언트가 아는 것이 그것뿐이다.
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { games, indiePostImages, indiePosts, recentViews } from "@/server/db/schema";
import { requireUser } from "@/server/services/users";
import { displayTitle } from "@/server/services/games/mappers";
import { RECENT_VIEWED_MAX, type RecentViewed, type RecentViewedKind } from "@/lib/recent-viewed";

type Ref = { kind: RecentViewedKind; slug: string };

/** slug 를 표의 id 로. 인디 글은 공개된 것(승인, 게시)만 — 상세 화면이 기록하는 기준과 같다 */
async function resolveIds(refs: readonly Ref[]): Promise<Map<string, string>> {
  const db = getDb();
  const gameSlugs = [...new Set(refs.filter((r) => r.kind === "game").map((r) => r.slug))];
  const indieSlugs = [...new Set(refs.filter((r) => r.kind === "indie").map((r) => r.slug))];
  const [g, p] = await Promise.all([
    gameSlugs.length ? db.select({ id: games.id, slug: games.slug }).from(games).where(inArray(games.slug, gameSlugs)) : [],
    indieSlugs.length
      ? db
          .select({ id: indiePosts.id, slug: indiePosts.slug })
          .from(indiePosts)
          .where(and(inArray(indiePosts.slug, indieSlugs), eq(indiePosts.review, "approved"), eq(indiePosts.status, "published")))
      : [],
  ]);
  const out = new Map<string, string>();
  for (const r of g) out.set(`game:${r.slug}`, r.id);
  for (const r of p) out.set(`indie:${r.slug}`, r.id);
  return out;
}

/** 한 사람에 RECENT_VIEWED_MAX 줄만 남긴다 — 오래 본 것부터 버린다 */
async function trim(userId: string): Promise<void> {
  await getDb().execute(sql`
    delete from ${recentViews}
    where ${recentViews.userId} = ${userId}
      and (${recentViews.kind}, ${recentViews.refId}) not in (
        select ${recentViews.kind}, ${recentViews.refId} from ${recentViews}
        where ${recentViews.userId} = ${userId}
        order by ${recentViews.viewedAt} desc
        limit ${RECENT_VIEWED_MAX}
      )`);
}

export async function recordView(ref: Ref): Promise<void> {
  const u = await requireUser();
  const id = (await resolveIds([ref])).get(`${ref.kind}:${ref.slug}`);
  if (!id) return;
  await getDb()
    .insert(recentViews)
    .values({ userId: u.id, kind: ref.kind, refId: id })
    .onConflictDoUpdate({ target: [recentViews.userId, recentViews.kind, recentViews.refId], set: { viewedAt: sql`now()` } });
  await trim(u.id);
}

export async function mergeViews(items: readonly (Ref & { at: number })[]): Promise<void> {
  const u = await requireUser();
  const ids = await resolveIds(items);
  const rows = items.flatMap((it) => {
    const refId = ids.get(`${it.kind}:${it.slug}`);
    // 미래 시각은 지금으로 — 기기 시계가 앞서 있으면 그 줄이 계속 맨 앞에 박힌다
    return refId ? [{ userId: u.id, kind: it.kind, refId, viewedAt: new Date(Math.min(it.at, Date.now())) }] : [];
  });
  if (rows.length === 0) return;
  await getDb()
    .insert(recentViews)
    .values(rows)
    .onConflictDoUpdate({
      target: [recentViews.userId, recentViews.kind, recentViews.refId],
      set: { viewedAt: sql`greatest(${recentViews.viewedAt}, excluded.viewed_at)` },
    });
  await trim(u.id);
}

export async function listRecentViews(): Promise<RecentViewed[]> {
  const u = await requireUser();
  const db = getDb();
  const rows = await db
    .select({ kind: recentViews.kind, refId: recentViews.refId, viewedAt: recentViews.viewedAt })
    .from(recentViews)
    .where(eq(recentViews.userId, u.id))
    .orderBy(desc(recentViews.viewedAt))
    .limit(RECENT_VIEWED_MAX);
  const gameIds = rows.filter((r) => r.kind === "game").map((r) => r.refId);
  const postIds = rows.filter((r) => r.kind === "indie").map((r) => r.refId);
  const [g, p] = await Promise.all([
    gameIds.length
      ? db.select({ id: games.id, slug: games.slug, titleKo: games.titleKo, titleEn: games.titleEn, coverUrl: games.coverUrl, portraitUrl: games.portraitUrl }).from(games).where(inArray(games.id, gameIds))
      : [],
    postIds.length
      ? db
          .select({
            id: indiePosts.id,
            slug: indiePosts.slug,
            title: indiePosts.title,
            // 표지는 첫 그림(sort 가 가장 작은 것) — 인디 상세의 표지와 같은 기준.
            // 바깥 글 id 를 표 이름까지 적는다: 한 표 select 안에서는 drizzle 이 칸을 표 이름 없이("id") 그려, 서브질의에서 그림 표의 id 로 읽혔다(표지가 늘 비었다, 실측)
            coverUrl: sql<string | null>`(select i.url from ${indiePostImages} i where i.post_id = "indie_posts"."id" order by i.sort limit 1)`,
          })
          .from(indiePosts)
          .where(and(inArray(indiePosts.id, postIds), eq(indiePosts.review, "approved"), eq(indiePosts.status, "published")))
      : [],
  ]);
  const gameById = new Map(g.map((x) => [x.id, x]));
  const postById = new Map(p.map((x) => [x.id, x]));
  return rows.flatMap((r): RecentViewed[] => {
    const at = r.viewedAt.getTime();
    if (r.kind === "game") {
      const x = gameById.get(r.refId);
      return x ? [{ kind: "game", slug: x.slug, title: displayTitle(x), coverUrl: x.coverUrl ?? x.portraitUrl ?? null, at }] : [];
    }
    const x = postById.get(r.refId);
    return x ? [{ kind: "indie", slug: x.slug, title: x.title, coverUrl: x.coverUrl, at }] : [];
  });
}

export async function removeView(ref: Ref): Promise<void> {
  const u = await requireUser();
  const id = (await resolveIds([ref])).get(`${ref.kind}:${ref.slug}`);
  if (!id) return;
  await getDb()
    .delete(recentViews)
    .where(and(eq(recentViews.userId, u.id), eq(recentViews.kind, ref.kind), eq(recentViews.refId, id)));
}

export async function clearViews(): Promise<void> {
  const u = await requireUser();
  await getDb().delete(recentViews).where(eq(recentViews.userId, u.id));
}
