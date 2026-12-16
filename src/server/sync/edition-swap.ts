// 게임에 붙은 스토어 SKU 를 웃돈 판(디럭스 등)에서 기본판으로 갈아 끼운다.
//
// 왜(2026-12-16): 발견은 먼저 본 SKU 에 ref 를 주고 나중 SKU 를 "다른 SKU" 로 버린다(store-targets).
// 디럭스가 먼저 오면 그 게임의 그 스토어 가격이 디럭스 값으로 굳는다. Xbox 에서 65건이 그랬다(lib/edition-rank 머리 주석).
// 판정은 lib/edition-rank 가 하고, 여기는 판정이 난 뒤의 쓰기만 한다. 발견(store-targets)과 일회성 정리(scripts)가 같이 쓴다.
//
// 플랫폼 줄은 지우지 않고 그 자리에서 번호만 바꾼다. 지우면 Game Pass 포함(game_subscriptions), 패치 노트, 찜 알림이
// 줄과 함께 cascade 로 사라진다. 대신 가격 기록(price_snapshots)은 지운다 — 디럭스 값의 기록이라 기본판의 그래프와
// 역대 최저가 판정을 틀리게 만든다. 가격 칸은 다음 수집이 새 SKU 의 값으로 덮는다(값을 주면 그 자리에서 쓴다).
//
// 사람이 고른 연결(manual)과 잠긴 칸(data_corrections.lock_field)은 건드리지 않는다(AGENTS §7).
import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "@/server/db/client";
import { dataCorrections, discoveryIgnores, gamePlatforms, gameSourceRefs, priceSnapshots } from "@/server/db/schema";
import { updatedBy } from "@/server/db/audit";
import type { StoreSource } from "@/server/adapters";
import { recordMatchRejection } from "./match-rejections";
import { SOURCE_PLATFORMS, SOURCE_REGION } from "./constants";

export interface StandardSku {
  externalId: string;
  url: string | null;
  title: string;
  /** 알면 그 자리에서 가격 칸을 쓴다. 없으면 다음 수집이 채운다 */
  price?: { listPrice: number | null; currentPrice: number | null; discountPct: number | null };
}

/** 갈아 끼우면 안 되는 플랫폼 줄 칸. 하나라도 잠겨 있으면 그 게임은 사람이 손본 것이다 */
const SWAP_LOCK_FIELDS = ["store_external_id", "store_url"];

/** 기계가 붙인(auto) ref 의 번호와 붙일 때 본 상품 제목. 발견이 "지금 붙은 것이 웃돈 판인가" 를 보는 재료다 */
export async function autoRefTitles(db: Db, source: StoreSource, among: readonly string[]): Promise<Map<string, { externalId: string; matchedTitle: string | null }>> {
  if (among.length === 0) return new Map();
  const rows = await db
    .select({ gameId: gameSourceRefs.gameId, externalId: gameSourceRefs.externalId, matchedTitle: gameSourceRefs.matchedTitle })
    .from(gameSourceRefs)
    .where(and(eq(gameSourceRefs.source, source), eq(gameSourceRefs.matchedBy, "auto"), inArray(gameSourceRefs.gameId, [...among])));
  return new Map(rows.map((r) => [r.gameId, { externalId: r.externalId, matchedTitle: r.matchedTitle }]));
}

/**
 * 갈아 끼웠으면 swapped=true 와 바꾼 플랫폼 줄 id. 갈아 끼우지 않았으면(사람 연결, 잠김, 이미 바뀜) swapped=false.
 * 플랫폼 줄이 아직 없는 게임(발견한 회차에 상세를 못 받은 것)은 ref 만 바뀌고 rowIds 가 비어 있다.
 */
export async function swapToStandardSku(
  db: Db,
  input: { gameId: string; source: StoreSource; fromExternalId: string; to: StandardSku; now: Date },
): Promise<{ swapped: boolean; rowIds: string[] }> {
  const { gameId, source, fromExternalId, to, now } = input;
  const platforms = SOURCE_PLATFORMS[source] as readonly (typeof gamePlatforms.platform._.data)[];
  const region = SOURCE_REGION[source];

  const rows = await db
    .select({ id: gamePlatforms.id })
    .from(gamePlatforms)
    .where(and(eq(gamePlatforms.gameId, gameId), eq(gamePlatforms.storeExternalId, fromExternalId), eq(gamePlatforms.region, region), inArray(gamePlatforms.platform, [...platforms])));
  const rowIds = rows.map((r) => r.id);
  if (rowIds.length > 0) {
    const locks = await db
      .select({ rowId: dataCorrections.rowId })
      .from(dataCorrections)
      .where(and(eq(dataCorrections.table, "game_platforms"), inArray(dataCorrections.rowId, rowIds), inArray(dataCorrections.field, SWAP_LOCK_FIELDS), eq(dataCorrections.lockField, true)));
    if (locks.length > 0) return { swapped: false, rowIds: [] };
  }

  // auto 이고 아직 옛 번호일 때만 — 사람이 고른 연결이거나 다른 실행이 먼저 바꿨으면 손대지 않는다
  const swapped = await db
    .update(gameSourceRefs)
    .set({ externalId: to.externalId, url: to.url, matchedTitle: to.title, checkedAt: now, ...updatedBy(`crawler:${source}`) })
    .where(and(eq(gameSourceRefs.gameId, gameId), eq(gameSourceRefs.source, source), eq(gameSourceRefs.externalId, fromExternalId), eq(gameSourceRefs.matchedBy, "auto")))
    .returning({ gameId: gameSourceRefs.gameId });
  if (swapped.length === 0) return { swapped: false, rowIds: [] };

  // 옛 SKU 가 다음 재검색이나 발견에서 다시 붙지 않게 남긴다. 새 SKU 를 버렸던 기록은 지운다
  await recordMatchRejection(db, { gameId, source, externalId: fromExternalId }, { source: `crawler:${source}` });
  await db
    .insert(discoveryIgnores)
    .values({ source, externalId: fromExternalId, gameId, reason: `기본판 ${to.externalId} 로 바꾸며 뺀 웃돈 판`, createdAt: now })
    .onConflictDoNothing();
  await db.delete(discoveryIgnores).where(and(eq(discoveryIgnores.source, source), eq(discoveryIgnores.externalId, to.externalId)));

  if (rowIds.length === 0) return { swapped: true, rowIds };
  await db.delete(priceSnapshots).where(inArray(priceSnapshots.gamePlatformId, rowIds));
  await db
    .update(gamePlatforms)
    .set({
      storeExternalId: to.externalId,
      storeUrl: to.url,
      historicLow: null,
      discountStartsAt: null,
      discountEndsAt: null,
      discountName: null,
      ...(to.price ? { listPrice: to.price.listPrice, currentPrice: to.price.currentPrice, discountPct: to.price.discountPct } : {}),
      ...updatedBy(`crawler:${source}`),
    })
    .where(inArray(gamePlatforms.id, rowIds));
  return { swapped: true, rowIds };
}
