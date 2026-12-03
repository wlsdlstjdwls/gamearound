// 이번 달 순위 알림 보내기(2026-12-03, 라운지 고도화 기획안 v0.3 "이번 달 순위 알림"). 때와 글은 lib/indie/fame-alerts.
// 일일 크론(api/cron/daily, 한국 03시)이 매일 부르고, 보낼 날이 아니면 바로 0 을 돌려준다.
//   월초(1~3일): 공개 게임이 있는 개발자 모두에게 "N월 순위가 새로 시작됐어요" — 성장 사다리로 보낸다(점수 식과 혜택이 거기 있다)
//   마감 임박(D-3~D-1): 개발자마다 가장 높은 자리의 게임 하나로 "확정까지 n일, 지금 몇 위" — 내 게임 관리로 보낸다(다음에 할 일이 거기 있다)
// 같은 달에 같은 갈래를 두 번 보내지 않는다: 알림함에 이번 달(한국 1일 0시부터) 같은 갈래, 같은 링크가 있으면 건너뛴다.
// 따로 "보낸 달" 표를 두지 않는 이유는 출시 알림(sync/release-alerts)과 같다 — 알림함이 곧 기록이다.
// 순위는 화면과 같은 함수(liveRanking, monthScores)로 센다. 다르면 알림의 "지금 3위" 와 화면의 순위가 어긋난다.
import "server-only";
import { and, eq, gte, inArray } from "drizzle-orm";
import { createdBy } from "@/server/db/audit";
import { getDb } from "@/server/db/client";
import { indiePosts, notifications } from "@/server/db/schema";
import { HOF_MIN_LIKES, kstYm, pickMyStanding } from "@/lib/indie/fame";
import { fameAlertPhase, fameAlertWhere, kstMonthStart, type FameAlertPhase } from "@/lib/indie/fame-alerts";
import { daysToMonthConfirm } from "@/lib/indie/ladder";
import { NOTIFICATION_MESSAGES as M } from "@/lib/notifications/messages";
import { SYSTEM_TEMPLATES as T } from "@/lib/notify/system-templates";
import { ROUTES } from "@/lib/routes";
import { webNotice, type WebNotice } from "@/server/notify/web";
import { liveRanking, monthLikeCounts, monthScores } from "./fame";
import { isPublic } from "./read";

const SOURCE = "cron:fame-alerts" as const;

/** 갈래마다 알림이 여는 화면. 중복 확인의 열쇠이기도 해서 갈래끼리 달라야 한다 */
const PHASE_LINK: Record<FameAlertPhase, string> = { start: ROUTES.loungeLadder, closing: ROUTES.indieMine };

type MyPost = { id: string; title: string; slug: string; authorUserId: string };

/** 개발자마다 한 통의 글. 미사용 템플릿이면 그 사람 몫은 빠진다 */
async function closingNotices(ym: string, posts: MyPost[], now: Date): Promise<Map<string, WebNotice>> {
  const ids = posts.map((p) => p.id);
  const [ranking, scores, likes] = await Promise.all([liveRanking(ym), monthScores(ym, ids), monthLikeCounts(ym, ids)]);
  const byAuthor = new Map<string, MyPost[]>();
  for (const p of posts) byAuthor.set(p.authorUserId, [...(byAuthor.get(p.authorUserId) ?? []), p]);
  const month = Number(ym.slice(5));
  const daysLeft = daysToMonthConfirm(now);
  const out = new Map<string, WebNotice>();
  for (const [userId, mine] of byAuthor) {
    const s = pickMyStanding(ranking, mine.map((m) => ({ ...m, score: scores.get(m.id) ?? 0, likes: likes.get(m.id) ?? 0 })));
    if (!s) continue;
    const where = fameAlertWhere(s);
    const n = await webNotice(T.webFameClosing, { 월: String(month), 남은날: String(daysLeft), 게임: s.title, 지금자리: where }, M.fameClosing(month, daysLeft, s.title, where));
    if (n) out.set(userId, n);
  }
  return out;
}

/** 오늘 보낼 순위 알림을 쌓는다. 돌려주는 값은 새로 쌓은 알림 수 */
export async function dispatchFameAlerts(now: Date = new Date()): Promise<number> {
  const phase = fameAlertPhase(now);
  if (!phase) return 0;
  const db = getDb();
  const ym = kstYm(now);
  const link = PHASE_LINK[phase];
  const posts = await db.select({ id: indiePosts.id, title: indiePosts.title, slug: indiePosts.slug, authorUserId: indiePosts.authorUserId }).from(indiePosts).where(isPublic);
  const authors = [...new Set(posts.map((p) => p.authorUserId))];
  if (authors.length === 0) return 0;

  const sent = await db
    .select({ userId: notifications.userId })
    .from(notifications)
    .where(and(eq(notifications.kind, "ranking"), eq(notifications.link, link), gte(notifications.createdAt, kstMonthStart(ym)), inArray(notifications.userId, authors)));
  const already = new Set(sent.map((s) => s.userId));
  const todo = authors.filter((a) => !already.has(a));
  if (todo.length === 0) return 0;

  let notices: Map<string, WebNotice>;
  if (phase === "start") {
    const month = Number(ym.slice(5));
    const n = await webNotice(T.webFameStart, { 월: String(month), 찜문턱: String(HOF_MIN_LIKES) }, M.fameStart(month, HOF_MIN_LIKES));
    notices = new Map(n ? todo.map((u) => [u, n]) : []);
  } else {
    const todoSet = new Set(todo);
    notices = await closingNotices(ym, posts.filter((p) => todoSet.has(p.authorUserId)), now);
  }
  const rows = [...notices].map(([userId, n]) => ({ userId, kind: "ranking" as const, body: n.body, link, templateCode: n.templateCode, ...createdBy(SOURCE) }));
  if (rows.length === 0) return 0;
  await db.insert(notifications).values(rows);
  return rows.length;
}
