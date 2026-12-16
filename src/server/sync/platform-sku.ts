// 발견이 "다른 SKU" 로 버린 상품 가운데, 그 게임에 아직 없는 기기의 판(닌텐도 스위치2판)을 찾아 그 기기 줄로 붙인다.
//
// 왜(2026-12-16 실측): ref 는 게임당 하나라 같은 게임의 스위치2판은 발견에서 늘 버려졌다. 공개 게임 225개에 스위치2 줄이 없었고
// 81개는 값도 달랐다(젤다 야숨 스위치 74,800원, 스위치2 84,800원). 발견 목록은 기기를 알려 주지 않아 버리는 그 자리에서는
// 가를 수 없다 — 상세를 한 번 봐야 안다. 그래서 버린 기록(discovery_ignores)을 회차마다 몇 건씩 상세로 다시 본다.
//
// 붙인 줄은 그 줄의 상품 번호로 갱신된다(sync/row-sku). ref 는 그대로 둔다 — 게임당 하나라는 규칙은 매칭, 검수가 기대는 축이다.
//
// 하지 않기로 한 것:
// - 이미 있는 기기 줄은 건드리지 않는다. 같은 기기의 두 번째 상품은 에디션, 묶음이다(그건 edition-swap 몫).
// - 웃돈 판(디럭스 등)은 붙이지 않는다. 기본판 게임에 디럭스 값이 서는 일을 막으려고 Xbox 에서 65건을 바꾼 참이다(lib/edition-rank).
// - 게임 제목, 회사 같은 마스터는 쓰지 않는다. 상품명에 "Nintendo Switch 2 Edition" 꼬리가 붙어 게임 제목을 덮으면 안 된다.
import { and, eq, isNotNull, notLike, sql } from "drizzle-orm";
import { discoveryIgnores, gamePlatforms, games, priceSnapshots } from "@/server/db/schema";
import { createdBy } from "@/server/db/audit";
import type { StoreSource } from "@/server/adapters";
import type { StoreAdapter } from "@/server/adapters/types";
import { DISPLAY_CURRENCY } from "@/lib/currency";
import { sleep } from "@/lib/async";
import { editionRank } from "@/lib/edition-rank";
import { PLATFORM_SKU_ATTACH_LIMIT, PLATFORM_SKU_CHECKED_REASON, SOURCE_PLATFORMS, SOURCE_REGION } from "./constants";
import { recordError, type Ctx } from "./context";
import { discountMetaOf } from "./platform-writer";

export interface PlatformSkuCandidate {
  externalId: string;
  gameId: string;
  slug: string;
  titleEn: string;
}

/**
 * 다시 볼 버린 상품. 그 게임에 이 소스의 기기 줄이 하나는 있고 하나는 비어 있을 때만 — 기기가 다 있으면 붙일 자리가 없다.
 * 이미 본 것(사유가 확인 표시로 바뀐 것)은 다시 보지 않는다.
 */
export async function listPlatformSkuCandidates(ctx: Pick<Ctx, "db">, source: StoreSource, limit: number): Promise<PlatformSkuCandidate[]> {
  if (limit <= 0) return [];
  const platforms = SOURCE_PLATFORMS[source];
  const region = SOURCE_REGION[source];
  const rows = await ctx.db
    .select({ externalId: discoveryIgnores.externalId, gameId: games.id, slug: games.slug, titleEn: games.titleEn })
    .from(discoveryIgnores)
    .innerJoin(games, eq(games.id, discoveryIgnores.gameId))
    .where(
      and(
        eq(discoveryIgnores.source, source),
        isNotNull(discoveryIgnores.gameId),
        notLike(discoveryIgnores.reason, `${PLATFORM_SKU_CHECKED_REASON}%`),
        eq(games.crawlExcluded, false),
        sql`(select count(distinct p.platform) from ${gamePlatforms} p
              where p.game_id = ${games.id} and p.region = ${region} and p.platform in (${sql.join(platforms.map((x) => sql`${x}`), sql`, `)}))
            between 1 and ${platforms.length - 1}`,
      ),
    )
    .orderBy(sql`${discoveryIgnores.createdAt} desc`)
    .limit(limit);
  return rows;
}

/** 다시 본 결과를 사유에 남긴다. 다음 회차가 같은 상품을 또 묻지 않게 하는 표시다 */
async function markChecked(ctx: Pick<Ctx, "db">, source: StoreSource, externalId: string, note: string): Promise<void> {
  await ctx.db
    .update(discoveryIgnores)
    .set({ reason: `${PLATFORM_SKU_CHECKED_REASON} ${note}` })
    .where(and(eq(discoveryIgnores.source, source), eq(discoveryIgnores.externalId, externalId)));
}

/** 붙인 줄 수. 한 건의 실패가 나머지를 멈추지 않는다(§7) */
export async function attachPlatformSkus(
  ctx: Ctx,
  source: StoreSource,
  adapter: StoreAdapter,
  opts: { limit?: number; candidates?: PlatformSkuCandidate[]; log?: (line: string) => void } = {},
): Promise<number> {
  const region = SOURCE_REGION[source];
  const candidates = opts.candidates ?? (await listPlatformSkuCandidates(ctx, source, opts.limit ?? PLATFORM_SKU_ATTACH_LIMIT));
  let attached = 0;
  for (const c of candidates) {
    try {
      const snap = await adapter.fetch(c.externalId);
      const title = snap.meta?.titleKo ?? snap.meta?.titleEn ?? "";
      const has = await ctx.db
        .select({ id: gamePlatforms.id })
        .from(gamePlatforms)
        .where(and(eq(gamePlatforms.gameId, c.gameId), eq(gamePlatforms.platform, snap.platform), eq(gamePlatforms.region, region)))
        .limit(1);
      if (has.length > 0) {
        await markChecked(ctx, source, c.externalId, `${snap.platform} 줄이 이미 있음`);
        continue;
      }
      if (editionRank(c.titleEn) === 0 && editionRank(title) === 2) {
        await markChecked(ctx, source, c.externalId, `${snap.platform} 웃돈 판이라 붙이지 않음`);
        continue;
      }
      if (snap.currentPrice === null) {
        // 값을 안 주는 상품(판매 전, 지역 미판매)은 표시를 남기지 않는다 — 팔기 시작하면 다음에 다시 본다
        continue;
      }
      const meta = discountMetaOf(snap);
      const [row] = await ctx.db
        .insert(gamePlatforms)
        .values({
          gameId: c.gameId,
          platform: snap.platform,
          region,
          titleCode: snap.titleCode ?? null,
          storeExternalId: c.externalId,
          storeUrl: snap.storeUrl,
          releaseDate: snap.releaseDate ?? null,
          listPrice: snap.listPrice,
          currentPrice: snap.currentPrice,
          currency: snap.currency ?? DISPLAY_CURRENCY,
          discountPct: snap.discountPct,
          koText: snap.koText ?? null,
          koVoice: snap.koVoice ?? null,
          ...meta,
          lastSyncedAt: ctx.now,
          syncStatus: "ok",
          ...createdBy(`crawler:${source}`),
        })
        .onConflictDoNothing()
        .returning({ id: gamePlatforms.id });
      if (row) {
        await ctx.db.insert(priceSnapshots).values({
          gamePlatformId: row.id,
          price: snap.currentPrice,
          discountPct: snap.discountPct ?? 0,
          discountEndsAt: meta.discountEndsAt,
          discountName: meta.discountName,
          capturedAt: ctx.now,
        });
        ctx.changedSlugs.add(c.slug);
        attached++;
        opts.log?.(`${c.slug}: ${snap.platform} ${title} ${snap.currentPrice}원`);
      }
      await markChecked(ctx, source, c.externalId, `${snap.platform} 줄로 붙임`);
    } catch (e) {
      recordError(ctx, `${source}:platform-sku:${c.externalId}`, e);
    }
    await sleep(adapter.minIntervalMs);
  }
  return attached;
}
