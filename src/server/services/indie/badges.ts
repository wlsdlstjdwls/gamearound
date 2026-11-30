// 단계별 배지와 공유 카드 읽기(2026-11-30 라운지 고도화 기획안 v0.3 8쪽). 규칙과 문구는 lib/indie/badge.
//   인디: 지금 공개 중(승인, 숨김 아님, 대표 그림)
//   슈퍼루키: 지금 슈퍼루키 12 안(listRookies) — 달은 승인된 달이다
//   명예의 전당: 이번 달 TOP 10 이거나, 확정된 지난 달에 TOP 10 에 든 적이 있다(가장 높은 순위, 같으면 최근 달)
// 배지는 "돈으로 살 수 없는 자리" 를 밖에 알리는 표시라 지금 실제로 선 자리만 준다. 기간이 지난 슈퍼루키는 잠긴다.
// 배지로 들어온 방문은 유입 경로 갈래 badge(lib/indie/traffic)의 최근 30일 합이다.
import "server-only";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { hallOfFameMonths, indiePosts, indieViewSources } from "@/server/db/schema";
import { BADGE_MESSAGES as B, type BadgeKind, type BadgeState } from "@/lib/indie/badge";
import { HOF_TOP, kstYm } from "@/lib/indie/fame";
import { isPublic } from "./read";
import { getMonthRanking, listRookies } from "./fame";

/** 배지 방문을 세는 기간(일). 내 게임 통계의 "지난 30일" 과 같은 창 */
const BADGE_VISIT_DAYS = 30;

export type IndieBadgesDto = {
  postId: string;
  slug: string;
  title: string;
  badges: BadgeState[];
  /** 이번 달 명예의 전당 순위와 점수(공유 카드의 "명예의 전당 1위 | 점수 64"). 순위 밖이면 null */
  fame: { ym: string; rank: number; score: number } | null;
  badgeVisits: number;
};

async function postBy(where: ReturnType<typeof eq>) {
  const [row] = await getDb()
    .select({ id: indiePosts.id, slug: indiePosts.slug, title: indiePosts.title, live: sql<boolean>`(${isPublic})`, reviewedAt: indiePosts.reviewedAt })
    .from(indiePosts)
    .where(where)
    .limit(1);
  return row ?? null;
}

/** 글 하나의 배지 셋. 글이 없으면 null */
export async function getIndieBadges(slug: string): Promise<IndieBadgesDto | null> {
  const post = await postBy(eq(indiePosts.slug, slug));
  if (!post) return null;
  const ym = kstYm(new Date());
  const db = getDb();
  const [ranking, rookies, [best], [visits]] = await Promise.all([
    post.live ? getMonthRanking(ym) : Promise.resolve({ items: [], finalized: false }),
    post.live ? listRookies() : Promise.resolve([]),
    db
      .select({ ym: hallOfFameMonths.ym, rank: hallOfFameMonths.rank })
      .from(hallOfFameMonths)
      .where(and(eq(hallOfFameMonths.postId, post.id), sql`${hallOfFameMonths.rank} <= ${HOF_TOP}::int`))
      .orderBy(hallOfFameMonths.rank, desc(hallOfFameMonths.ym))
      .limit(1),
    db
      .select({ n: sql<number>`coalesce(sum(${indieViewSources.views}), 0)::int` })
      .from(indieViewSources)
      .where(
        and(
          eq(indieViewSources.postId, post.id),
          eq(indieViewSources.source, "badge"),
          gte(indieViewSources.day, sql`(now() at time zone 'Asia/Seoul')::date - ${BADGE_VISIT_DAYS}::int`),
        ),
      ),
  ]);
  const at = ranking.items.findIndex((r) => r.card.slug === slug);
  const fameNow = at >= 0 ? { ym, rank: at + 1, score: ranking.items[at].score } : null;
  const isRookie = rookies.some((r) => r.card.slug === slug);
  const reviewedYm = post.reviewedAt ? kstYm(new Date(post.reviewedAt)) : ym;
  const fameCaption = fameNow ? B.captionFame(fameNow.ym, fameNow.rank) : best ? B.captionFame(best.ym, best.rank) : null;
  const badges: BadgeState[] = [
    { kind: "indie", earned: post.live, caption: post.live ? B.captionIndie : null },
    { kind: "rookie", earned: isRookie, caption: isRookie ? B.captionRookie(reviewedYm) : null },
    { kind: "fame", earned: Boolean(fameNow || best), caption: fameCaption },
  ];
  return { postId: post.id, slug: post.slug, title: post.title, badges, fame: fameNow, badgeVisits: visits?.n ?? 0 };
}

/** 배지 그림 한 장의 재료. 얻지 못한 배지면 null(그림을 안 그린다) */
export async function getBadgeArt(slug: string, kind: BadgeKind): Promise<{ title: string; caption: string } | null> {
  const dto = await getIndieBadges(slug);
  const badge = dto?.badges.find((b) => b.kind === kind);
  return dto && badge?.earned && badge.caption ? { title: dto.title, caption: badge.caption } : null;
}
