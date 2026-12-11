// 찜한 게임 할인 알림(2026-10-30, 사용자: "찜해도 알림 오도록"). 목표가 알림(dispatch-alerts)과 같은 가격 변동 목록을 받는다.
//
// 찜이 곧 "할인하면 알려 줘" 다. 조건은 따로 받지 않는다 — 할인 딱지가 붙은 하락만 알린다(lib/alerts/wish-sale).
// 금액, 할인율을 고르고 싶은 사람은 그 게임에 가격 알림을 건다. 그러면 이쪽은 그 사람에게 그 게임을 보내지 않는다 —
// 같은 하락에 두 통이 오면 "왜 두 번 오지" 가 되고, 조건을 건 사람은 조건이 맞을 때만 받길 원한 것이다.
//
// 한국 행, 원화 값만 본다. 다른 나라 값은 상세에서 참고로만 보여 주는 값이라 그걸로 "할인했어요" 를 보내면 살 수 없는 값을 알린다.
// 받는 길은 알림함 + 웹푸시다. 메일은 목표가 알림의 받는 방법(channel)에만 있다 — 찜에는 고를 칸이 없다.
//
// 중복: 한 사람, 한 게임에 할인 시작은 7일에 한 번(세일 동안 값이 몇 번 내려도, 여러 스토어가 한꺼번에 내려도 한 통).
// 역대 최저가는 그 값마다 한 번 — 세일 중에 더 내려 최저를 새로 찍으면 한 번 더 알 가치가 있다.
// "역대" 는 기록이 60일 넘게 쌓인 상품에만 말한다(lib/games/historic-low). 짧으면 할인 시작으로만 알린다.
// 밤(한국 22~08시)에는 알림함에만 적고 웹푸시는 아침 8시로 미룬다(held_channel, sync/morning-alerts). 이유는 dispatch-alerts 머리 주석과 같다.
import { and, eq, inArray, isNull, min, notInArray, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { createdBy } from "@/server/db/audit";
import { gamePlatforms, games, HOME_REGION, notifications, priceAlerts, priceSnapshots, users, wishlists } from "@/server/db/schema";
import { DISPLAY_CURRENCY, formatPrice } from "@/lib/currency";
import { NOTIFICATION_MESSAGES as M } from "@/lib/notifications/messages";
import { alertPayload, alertPushCode, alertVars } from "@/lib/alerts/payload";
import { wishSaleReason, type WishSaleReason } from "@/lib/alerts/wish-sale";
import { longEnoughHistory } from "@/lib/games/historic-low";
import { gamePath } from "@/lib/routes";
import { markOnce } from "@/server/redis";
import type { PriceChange } from "./dispatch-alerts";
import { pushToUser } from "@/server/push/to-user";
import { grantSalePack } from "@/server/services/crew/grant";
import { pushNotice, webNotice } from "@/server/notify/web";
import { SYSTEM_TEMPLATES } from "@/lib/notify/system-templates";
import { WISH_SALE_DEDUPE_TTL_SEC } from "./constants";
import { isMemberSendHour } from "@/lib/notify/quiet-hours";

const SOURCE = "cron:wish-alerts" as const;

export type WishDispatchSummary = { candidates: number; recipients: number; deduped: number; inboxed: number; held: number; sent: number; failed: number };

function dedupeKey(reason: WishSaleReason, userId: string, gameId: string, price: number): string {
  return reason === "sale" ? `wishsale:${userId}:${gameId}` : `wishlow:${userId}:${gameId}:${price}`;
}

export async function dispatchWishSaleAlerts(changes: PriceChange[], now: Date = new Date()): Promise<WishDispatchSummary> {
  const summary: WishDispatchSummary = { candidates: 0, recipients: 0, deduped: 0, inboxed: 0, held: 0, sent: 0, failed: 0 };
  const night = !isMemberSendHour(now);
  const drops = changes.filter((c) => c.previousPrice !== null && c.newPrice < c.previousPrice);
  if (drops.length === 0) return summary;
  const db = getDb();

  // 바뀐 행 정보를 한 번에 — 변동마다 묻으면 Neon 왕복이 변동 수만큼 줄을 선다
  const rows = await db
    .select({
      id: gamePlatforms.id,
      gameId: gamePlatforms.gameId,
      platform: gamePlatforms.platform,
      currency: gamePlatforms.currency,
      discountPct: gamePlatforms.discountPct,
      slug: games.slug,
      title: sql<string>`coalesce(${games.titleKo}, ${games.titleEn})`,
    })
    .from(gamePlatforms)
    .innerJoin(games, eq(games.id, gamePlatforms.gameId))
    .where(and(inArray(gamePlatforms.id, drops.map((d) => d.gamePlatformId)), eq(gamePlatforms.region, HOME_REGION), eq(gamePlatforms.currency, DISPLAY_CURRENCY)));
  const byId = new Map(rows.map((r) => [r.id, r]));
  // 할인 딱지가 없으면 최저가를 묻지도 않는다 — 판정이 어차피 null 이다
  const discounted = drops.filter((c) => (byId.get(c.gamePlatformId)?.discountPct ?? 0) > 0);
  if (discounted.length === 0) return summary;

  // 최저가와 받는 사람도 변동마다가 아니라 한 번씩 묻는다. 2026-12-04 전에는 할인마다 두 번씩 물어
  // 큰 세일 회차(스팀 새 할인 785건)에 이 단계가 함수 한도 800초를 넘겨 잘렸다(dispatch-alerts 의 같은 주석)
  const lows = await db
    .select({ id: priceSnapshots.gamePlatformId, v: min(priceSnapshots.price), first: min(priceSnapshots.capturedAt) })
    .from(priceSnapshots)
    // 이번 회차가 쓴 스냅샷은 뺀다 — 그 값과 견줄 "이전" 최저가를 구한다.
    // 0 은 값을 못 읽은 회차다(ps-zero-price-snapshots) — 최저가로 세면 어떤 값도 기록을 못 깬다
    .where(
      and(
        inArray(priceSnapshots.gamePlatformId, [...new Set(discounted.map((c) => c.gamePlatformId))]),
        notInArray(priceSnapshots.id, discounted.map((c) => c.snapshotId)),
        sql`${priceSnapshots.price} > 0`,
      ),
    )
    .groupBy(priceSnapshots.gamePlatformId);
  const lowById = new Map(lows.map((l) => [l.id, l]));

  const candidates: Array<{ change: PriceChange; gp: (typeof rows)[number]; discountPct: number; reason: WishSaleReason }> = [];
  for (const change of discounted) {
    const gp = byId.get(change.gamePlatformId)!;
    const discountPct = gp.discountPct ?? 0;
    const low = lowById.get(gp.id);
    const reason = wishSaleReason({
      previousPrice: change.previousPrice,
      newPrice: change.newPrice,
      discountPct,
      priorLowest: low?.v ?? null,
      longHistory: longEnoughHistory(low?.first ?? null, now),
    });
    if (reason) candidates.push({ change, gp, discountPct, reason });
  }
  summary.candidates = candidates.length;
  if (candidates.length === 0) return summary;

  // 찜한 사람 중 끄지 않았고, 그 게임에 켜진 가격 알림이 없는 사람
  const wished = await db
    .select({ gameId: wishlists.gameId, userId: wishlists.userId })
    .from(wishlists)
    .innerJoin(users, eq(users.id, wishlists.userId))
    .where(
      and(
        inArray(wishlists.gameId, [...new Set(candidates.map((c) => c.gp.gameId))]),
        isNull(users.wishSaleAlertsOffAt),
        sql`not exists (select 1 from ${priceAlerts} where ${priceAlerts.userId} = ${wishlists.userId} and ${priceAlerts.gameId} = ${wishlists.gameId} and ${priceAlerts.isActive})`,
      ),
    );
  const recipientsByGame = new Map<string, Array<{ userId: string }>>();
  for (const w of wished) recipientsByGame.set(w.gameId, [...(recipientsByGame.get(w.gameId) ?? []), { userId: w.userId }]);

  for (const { change, gp, discountPct, reason } of candidates) {
    const recipients = recipientsByGame.get(gp.gameId) ?? [];
    if (recipients.length === 0) continue;

    const priceText = formatPrice(change.newPrice, gp.currency);
    // 문구는 웹 알림 템플릿(2026-11-02). 템플릿은 1분 동안 프로세스에 들고 있어 받는 사람 수만큼 묻지 않는다(server/notify/web)
    const notice =
      reason === "recordLow"
        ? await webNotice(SYSTEM_TEMPLATES.webWishRecordLow, { 게임: gp.title, 가격: priceText }, M.wishRecordLow(gp.title, priceText))
        : await webNotice(SYSTEM_TEMPLATES.webWishSale, { 게임: gp.title, 가격: priceText, 할인율: String(discountPct) }, M.wishSale(gp.title, priceText, discountPct));
    const link = gamePath(gp.slug);
    // 웹푸시 글은 가격 알림과 같은 웹푸시 템플릿(lib/alerts/payload 의 alertPushCode). 미사용이면 null — 알림함만 쌓는다
    const input = { gameTitle: gp.title, platform: gp.platform, price: change.newPrice, currency: gp.currency, discountPct };
    const pushText = await pushNotice(alertPushCode(discountPct), alertVars(input), alertPayload(input));
    const push = pushText ? { ...pushText, url: link, tag: `wish:${gp.gameId}` } : null;

    for (const { userId } of recipients) {
      if (!(await markOnce(dedupeKey(reason, userId, gp.gameId, change.newPrice), WISH_SALE_DEDUPE_TTL_SEC))) {
        summary.deduped++;
        continue;
      }
      summary.recipients++;
      // 알림함이 1차 전달 수단이다(dispatch-alerts 와 같다) — 푸시를 꺼 둔 사람도 사이트 안에서 받는다
      // 템플릿이 미사용이면 알림함에 쌓지 않고 푸시만 간다
      const inboxed = !notice
        ? false
        : await db
        .insert(notifications)
        .values({ userId, kind: "price_drop", body: notice.body, link, templateCode: notice.templateCode, heldChannel: night && push ? "push" : null, ...createdBy(SOURCE) })
        .then(() => true)
        .catch((e) => {
          console.warn(`[wish-alerts] 알림함 기록 실패 (user=${userId}): ${e instanceof Error ? e.message : e}`);
          return false;
        });
      if (inboxed) {
        summary.inboxed++;
        // 도감 세일 팩(기획서 4장): 찜한 게임의 할인 알림이 알림함에 쌓이면 게임마다 하루 1개, 하루 3개까지. 실패해도 알림은 간다
        await grantSalePack(userId, gp.gameId, now.getTime(), SOURCE);
      }
      if (night) {
        if (inboxed && push) summary.held++;
        continue;
      }
      if (!push) continue;
      const pushed = await pushToUser(userId, push, "wish-alerts");
      summary.sent += pushed.sent;
      summary.failed += pushed.failed;
    }
  }
  return summary;
}
