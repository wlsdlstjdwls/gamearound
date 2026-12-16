// 가격 변동 훑기 — 카탈로그 가격을 싼 길로 한 바퀴 묻고, DB 와 값이 다른 행을 골라 낸다.
//
// 싼 길은 둘이다(constants 의 PRICE_SWEEP_SOURCES 주석).
// 1. 가격 배치(fetchMany): 닌텐도 가격 API 50건, 스팀 GetItems 100건. 고른 행은 평소 경로가 한 번 더 묻는다.
// 2. 카탈로그 목록(listPrices): PS 전체 게임 목록, Xbox browse, Epic 목록. 한 쪽에 수십 개 값이 같이 온다.
//    여기서 받은 값을 가격만 든 스냅샷으로 대상에 실어 보낸다(StoreTarget.prefetched) — 상품마다 다시 묻지 않는다.
//    PS 는 상세가 한 게임에 한 요청이라 큰 세일 1,000건을 다시 물으면 20분이 넘는다.
//
// 어느 쪽이든 쓰기는 여기서 하지 않는다. 고른 행은 store-targets 가 그 회차 대상 맨 앞에 세우고, 평소 반영 경로
// (검증, 반영, 이력, 찜 알림, 캐시 무효화)를 그대로 탄다 — 두 번째 쓰기 길을 만들면 그중 하나가 반드시 빠진다.
import { and, eq, inArray } from "drizzle-orm";
import { gamePlatforms, gameSourceRefs, games, type Platform } from "@/server/db/schema";
import type { PriceQuote, StoreAdapter, StoreSnapshot } from "@/server/adapters/types";
import type { StoreSource } from "@/server/adapters";
import { sleep } from "@/lib/async";
import { errorMessage } from "@/lib/errors";
import { DEFAULT_FETCH_BATCH_SIZE, PRICE_SWEEP_MAX_MS, PRICE_SWEEP_PAGE_RETRY_DELAYS_MS } from "@/server/sync/constants";
import { recordError, type Ctx } from "@/server/sync/context";
import { syncListSubscriptions } from "@/server/sync/list-subscriptions";
import { fetchWithRetry } from "@/server/sync/retry";
import { rowExternalId } from "@/server/sync/row-sku";
import { compareBatchSnaps, compareListQuotes, sweepIds, sweepJoin, sweepListTotal, sweepScope, type SweepBase } from "@/server/sync/price-sweep/compare";

export type SweepRow = {
  gameId: string;
  externalId: string;
  slug: string;
  platform: Platform | null;
  storeUrl: string | null;
  listPrice: number | null;
  currentPrice: number | null;
  discountPct: number | null;
};

/** 훑기가 고른 행. 목록에서 값을 받아 온 소스는 그 값으로 만든 스냅샷이 같이 간다(다시 묻지 않는다) */
export type SweptRow = SweepRow & { prefetched?: StoreSnapshot };

/** 바뀐 정도. 새로 할인이 열린 행이 제일 급하다 — 사람들이 기다리는 소식이고, 찜 알림이 거기 걸려 있다 */
export type PriceMove = "sale-started" | "changed" | null;

/**
 * DB 행과 스토어 값을 견준다. 스토어가 가격을 못 준 경우(null)는 변동으로 치지 않는다 —
 * "모른다" 를 "바뀌었다" 로 읽으면 판매 중지 상품이 매 회차 맨 앞을 차지한다(그 판정은 평소 갱신이 한다).
 * 할인율 null 과 0 은 같은 뜻이다(할인 없음).
 */
export function priceMove(row: Pick<SweepRow, "currentPrice" | "discountPct">, snap: Pick<StoreSnapshot, "currentPrice" | "discountPct">): PriceMove {
  if (snap.currentPrice === null) return null;
  const before = row.discountPct ?? 0;
  const after = snap.discountPct ?? 0;
  if (after > 0 && before === 0) return "sale-started";
  if (after !== before || snap.currentPrice !== row.currentPrice) return "changed";
  return null;
}

/**
 * 목록 값으로 견준다. priceMove 에 한 가지 조건이 더 붙는다: **정가가 DB 와 같아야 한다.**
 * 목록은 게임(콘셉트) 칸에 기본판이 아닌 에디션 가격을 싣기도 한다 — 2026-11-10 PS 실측으로 935개 중 94개가 정가부터 달랐다
 * (DB 89,800원 일반판, 목록 112,800원). 그런 행을 믿으면 회차마다 일반판과 에디션 값을 오가며 뒤집는다.
 * 정가가 다르면 손대지 않고 평소 상세 갱신에 맡긴다. 정가를 아직 모르는 행도 같다
 */
export function listMove(row: Pick<SweepRow, "listPrice" | "currentPrice" | "discountPct">, quote: Pick<PriceQuote, "listPrice" | "currentPrice" | "discountPct">): PriceMove {
  if (row.listPrice === null || quote.listPrice !== row.listPrice) return null;
  return priceMove(row, quote);
}

/** 새 할인 먼저, 그다음 나머지 변동. 같은 갈래 안에서는 훑은 순서(오래된 순)를 지킨다 */
export function orderMoves<T>(moves: Array<{ row: T; move: Exclude<PriceMove, null> }>): T[] {
  return [...moves.filter((m) => m.move === "sale-started"), ...moves.filter((m) => m.move === "changed")].map((m) => m.row);
}

/** 훑기 결과로 정한 이번 회차 몫. 큰 세일이면 상세 몫을 쉬고 전체 몫을 늘린다 */
export interface SweepShare {
  /** 이번 회차 전체 처리 상한 */
  limit: number;
  /** 상세로 받을 기존 행 수(한국어 채우기). 큰 세일 회차는 0 */
  detailTop: number;
  /** 변동 행 중 이번 회차에 반영할 수 */
  swept: number;
  surge: boolean;
}

/**
 * 변동 수를 보고 몫을 정한다. 평소에는 변동이 전체 몫의 일정 비율(shareMax)까지만 앞에 서고 나머지 몫은 상세, 조회작,
 * 오래된 순이 쓴다. 변동이 그 자리보다 많으면 큰 세일로 보고 상세를 쉬고 몫을 surgeLimit 까지 늘려 변동을 한 번에 싣는다
 * (constants 의 PRICE_SWEEP_SURGE_LIMIT 주석). surgeLimit 이 없는 소스는 평소대로 간다.
 */
export function sweepShare(opts: { limit: number; detailTop: number; moves: number; shareMax: number; surgeLimit?: number }): SweepShare {
  const { limit, detailTop, moves, shareMax, surgeLimit } = opts;
  const normalRoom = Math.max(Math.floor(limit * shareMax) - detailTop, 0);
  if (moves <= normalRoom || !surgeLimit) return { limit, detailTop, swept: Math.min(moves, normalRoom), surge: false };
  const swept = Math.min(moves, surgeLimit);
  return { limit: Math.max(limit, swept), detailTop: 0, swept, surge: true };
}

/** 목록 값 + DB 행 → 가격만 든 스냅샷. 기기와 주소는 DB 행의 것이다(목록은 그 둘을 안 준다) */
export function quoteSnapshot(row: { platform: Platform; storeUrl: string }, quote: PriceQuote): StoreSnapshot {
  return {
    platform: row.platform,
    storeExternalId: quote.storeExternalId,
    storeUrl: row.storeUrl,
    listPrice: quote.listPrice,
    currentPrice: quote.currentPrice,
    discountPct: quote.discountPct,
    discountStartsAt: quote.discountStartsAt ?? null,
    discountEndsAt: quote.discountEndsAt ?? null,
    discountName: quote.discountName ?? null,
  };
}

/** 바뀐 것으로 고른 행 하나. 목록 소스는 그 자리에서 받은 값(quote)을 같이 든다 */
type Found = { base: SweepBase; move: Exclude<PriceMove, null>; quote?: PriceQuote };
type Move = { row: SweptRow; move: Exclude<PriceMove, null> };

/**
 * 고른 행에 게임 id, slug, 주소를 붙인다. 바뀐 행만 묻는다 — 평소 회차는 수십 건, 큰 세일 날도 수천 건이다.
 * 같은 상품 번호를 두 게임이 나눠 쥔 드문 경우(사람이 붙인 manual)는 둘 다 돌려준다 — 원래 둘 다 갱신 대상이다
 */
async function hydrateMoves(ctx: Ctx, source: StoreSource, found: Found[]): Promise<Move[]> {
  if (found.length === 0) return [];
  const ids = [...new Set(found.map((f) => f.base.externalId))];
  const rows = await ctx.db
    .select({
      gameId: gameSourceRefs.gameId,
      // 견주기(compare)가 줄의 상품 번호로 골랐으면 여기서도 같은 번호로 찾아야 스위치2 줄이 빠지지 않는다(row-sku)
      externalId: rowExternalId(source),
      slug: games.slug,
      platform: gamePlatforms.platform,
      storeUrl: gamePlatforms.storeUrl,
    })
    .from(gameSourceRefs)
    .innerJoin(games, eq(games.id, gameSourceRefs.gameId))
    .innerJoin(gamePlatforms, sweepJoin(source))
    .where(and(sweepScope(source), inArray(rowExternalId(source), ids)));
  const byKey = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = `${r.externalId}:${r.platform}`;
    byKey.set(key, [...(byKey.get(key) ?? []), r]);
  }
  const out: Move[] = [];
  for (const f of found) {
    for (const h of byKey.get(`${f.base.externalId}:${f.base.platform}`) ?? []) {
      const row: SweepRow = { ...f.base, gameId: h.gameId, slug: h.slug, storeUrl: h.storeUrl };
      const prefetched = f.quote && row.platform && row.storeUrl ? quoteSnapshot({ platform: row.platform, storeUrl: row.storeUrl }, f.quote) : undefined;
      out.push({ row: prefetched ? { ...row, prefetched } : row, move: f.move });
    }
  }
  return out;
}

/**
 * 가격 배치로 훑는다(닌텐도, 스팀). 한 상품(nsuid)이 기기 행 둘에 붙을 수 있다 — 묻기는 한 번, 견주기는 행마다.
 * 받은 값은 모았다가 끝에 DB 로 보내 견준다(compare.ts 머리 주석). 고른 순서는 전과 같다: 상품은 물은 순서, 한 상품 안에서는 오래된 행 순서
 */
async function sweepByBatch(ctx: Ctx, source: StoreSource, adapter: StoreAdapter & { fetchMany: NonNullable<StoreAdapter["fetchMany"]> }, startedAt: number) {
  const ids = await sweepIds(ctx, source);
  const size = adapter.batchSize ?? DEFAULT_FETCH_BATCH_SIZE;
  /** 물은 순서대로 받은 값. 현재가를 못 준 상품은 priceMove 가 변동으로 치지 않아 담지 않는다 */
  const asked = new Map<string, Pick<StoreSnapshot, "currentPrice" | "discountPct">>();
  let seen = 0;
  let failed = 0;
  for (let i = 0; i < ids.length; i += size) {
    if (Date.now() - startedAt > PRICE_SWEEP_MAX_MS) break;
    const batch = ids.slice(i, i + size);
    try {
      const snaps = await (adapter.sweepMany ?? adapter.fetchMany)(batch);
      for (const id of batch) {
        const snap = snaps.get(id);
        if (snap && snap.currentPrice !== null) asked.set(id, { currentPrice: snap.currentPrice, discountPct: snap.discountPct });
      }
    } catch (e) {
      failed++;
      console.warn(`[sync:${source}] 가격 훑기 배치 실패, 건너뜀: ${errorMessage(e)}`);
    }
    seen += batch.length;
    await sleep(adapter.sweepIntervalMs ?? adapter.minIntervalMs);
  }
  const bases = await compareBatchSnaps(
    ctx,
    source,
    [...asked].map(([e, s]) => ({ e, c: s.currentPrice!, p: s.discountPct })),
  );
  const byId = new Map<string, SweepBase[]>();
  for (const b of bases) byId.set(b.externalId, [...(byId.get(b.externalId) ?? []), b]);
  const found: Found[] = [];
  for (const [id, snap] of asked) {
    for (const base of byId.get(id) ?? []) {
      const move = priceMove(base, snap);
      if (move) found.push({ base, move });
    }
  }
  return { found, seen, total: ids.length, failed };
}

/**
 * 카탈로그 목록으로 훑는다(PS, Xbox, Epic). 목록 쪽에서 상품을 만나는 순서라 DB 순서(오래된 순)와 상관이 없다 —
 * 시간 상한에 걸리면 목록 뒤쪽은 다음 회차가 본다.
 * 한 상품이 기기 행 둘(PS4, PS5)에 붙어 있으면 주소가 있는 행 하나만 견준다. 그 행이 상세 갱신이 쓰는 행이다
 * (주소 없는 행에 스냅샷을 만들면 주소를 비울 수 없어 반영이 그 행을 못 쓴다). 그 대표 행 고르기와 견주기는 DB 가 한다(compareListQuotes)
 */
async function sweepByList(ctx: Ctx, source: StoreSource, adapter: StoreAdapter & { listPrices: NonNullable<StoreAdapter["listPrices"]> }, startedAt: number) {
  const quotes: PriceQuote[] = [];
  let failed = 0;
  try {
    for await (const page of adapter.listPrices((fn) => fetchWithRetry(fn, PRICE_SWEEP_PAGE_RETRY_DELAYS_MS))) {
      quotes.push(...page);
      if (Date.now() - startedAt > PRICE_SWEEP_MAX_MS) break;
    }
  } catch (e) {
    // 목록 한 쪽이 실패하면 거기서 멈춘다(이어 읽을 자리를 모른다). 그때까지 고른 변동은 그대로 쓴다
    failed++;
    console.warn(`[sync:${source}] 가격 훑기 목록 실패, 여기까지 본 것만 쓴다: ${errorMessage(e)}`);
  }
  const [total, cmp] = [await sweepListTotal(ctx, source), await compareListQuotes(ctx, source, quotes, adapter.listSubscriptionScope ?? [])];
  const found: Found[] = [];
  /** 목록에서 본 우리 상품 → 구독 키(목록이 구독 표기를 싣는 소스만, sync/list-subscriptions) */
  const subs = new Map<string, string[]>();
  for (const q of quotes) {
    if (q.subscriptionKeys && cmp.subs.has(q.storeExternalId)) subs.set(q.storeExternalId, q.subscriptionKeys);
    const base = cmp.moved.get(q.storeExternalId);
    if (!base) continue;
    const move = listMove(base, q);
    if (move) found.push({ base, move, quote: q });
  }
  return { found, seen: cmp.seen, total, failed, subs };
}

/**
 * 값이 바뀐 행을 급한 순으로 돌려준다. 실패해도 나머지는 계속 본다 —
 * 훑기는 순서를 정할 뿐이라 놓친 행은 평소 오래된 순 갱신이 결국 잡는다. 그래서 실패를 회차 실패로 세지 않는다.
 */
export async function sweepPriceMoves(ctx: Ctx, source: StoreSource, adapter: StoreAdapter): Promise<SweptRow[]> {
  const { listPrices, fetchMany } = adapter;
  if (!listPrices && !fetchMany) return [];
  const startedAt = Date.now();
  const r = listPrices
    ? await sweepByList(ctx, source, { ...adapter, listPrices }, startedAt)
    : await sweepByBatch(ctx, source, { ...adapter, fetchMany: fetchMany! }, startedAt);
  // 목록이 구독 표기도 실었으면 같이 맞춘다. 구독은 부가 정보라 실패해도 가격 훑기는 계속 간다
  if ("subs" in r && r.subs instanceof Map && adapter.listSubscriptionScope) {
    try {
      await syncListSubscriptions(ctx, source, adapter.listSubscriptionScope, r.subs as Map<string, string[]>);
    } catch (e) {
      recordError(ctx, `${source}:list-subscriptions`, e);
    }
  }
  const moves = await hydrateMoves(ctx, source, r.found);
  const started = moves.filter((m) => m.move === "sale-started").length;
  console.log(
    `[sync:${source}] 가격 훑기 ${r.seen}/${r.total}건, ${Math.round((Date.now() - startedAt) / 1000)}초: ` +
      `새 할인 ${started}건, 다른 변동 ${moves.length - started}건` + (r.failed > 0 ? `, 실패 ${r.failed}` : ""),
  );
  return orderMoves(moves);
}
