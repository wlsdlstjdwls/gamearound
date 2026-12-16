// 스토어 소스 실행 — 수집 → 검증 → 반영 3단계. 검증을 통과하지 못하면 아무것도 반영하지 않는다.
import { getStoreAdapter, type StoreSource } from "@/server/adapters";
import { BATCH_SIZE, PLATFORM_SKU_SOURCES, SOURCE_PLATFORMS, SOURCE_REGION } from "./constants";
import { attachPlatformSkus } from "./platform-sku";
import { isoDay, judgePrices, withKnownRelease } from "./price-guard";
import { recordError, type Ctx, type RunOptions } from "./context";
import { listParentDlcs } from "./dlc-list";
import { syncPatchNotes } from "./patch-list";
import { syncRequirements } from "./requirements";
import { syncDlcs } from "./dlc-writer";
import { applyStore } from "./store-apply";
import { fetchStoreBatched, fetchStoreOneByOne } from "./store-fetch";
import { listStoreTargets } from "./store-targets";
import { syncPopularityRanks } from "./rank-writer";
import { resetEndedDiscounts } from "./ended-discounts";
import { fetchPlatformSiblings } from "./platform-siblings";
import { fillPublishersFromStorePage } from "./store-page-meta";
import { and, eq, inArray, sql } from "drizzle-orm";
import { gamePlatforms } from "@/server/db/schema";

export async function runStore(ctx: Ctx, source: StoreSource, opts: RunOptions): Promise<void> {
  const adapter = getStoreAdapter(source);

  // 0단계: 인기순위 순번. 발견을 도는 실행에서만 돈다 —
  // Actions 의 가격 갱신(seedTop 없음)에 30초를 얹지 않기 위해서다. 순위는 하루에 몇 번씩
  // 다시 읽을 값이 아니고, 발견이 도는 주기면 POPULARITY_RANK_MAX_AGE_DAYS 안에 충분히 들어온다.
  if (opts.seedTop) {
    const ranked = await syncPopularityRanks(ctx, source, adapter);
    if (ranked > 0) console.log(`[sync:${source}] 인기순위 ${ranked}건 기록`);
  }

  // 끝난 할인부터 정가로 되돌린다(sync/ended-discounts 주석). 대상을 고르기 전에 하는 이유: 되돌린 행은
  // 할인율이 0 이 되어 아래 가격 변동 훑기(sync/price-sweep)가 스토어 값과 견줄 때 "다시 할인" 을 바로 알아본다.
  // 실패해도 가격 수집은 계속 간다 — 놓친 행은 다음 회차가 다시 고른다
  try {
    const reset = await resetEndedDiscounts(ctx, SOURCE_PLATFORMS[source], SOURCE_REGION[source]);
    if (reset > 0) console.log(`[sync:${source}] 끝난 할인 ${reset}건을 정가로 되돌림`);
  } catch (e) {
    recordError(ctx, `${source}:ended-discounts`, e);
  }

  const targets = await listStoreTargets(ctx, source, {
    limit: opts.limit ?? BATCH_SIZE[source],
    seedTop: opts.seedTop,
    pageBudget: opts.pageBudget,
    seedShare: opts.seedShare,
    detailTop: opts.detailTop,
  });
  console.log(`[sync:${source}] 대상 ${targets.length}건 (신규 시드 ${targets.filter((t) => t.gameId === null).length})`);

  // 1단계: 수집 (검증을 위해 반영 전에 전부 모은다).
  // 가격 변동 훑기가 목록에서 값을 받아 온 대상(prefetched)은 다시 묻지 않는다 — 큰 세일 날 PS 1,000건을 한 건씩 다시 물으면 20분이 넘는다
  const prefetched = targets.filter((t) => t.prefetched).map((t) => ({ target: t, snapshot: t.prefetched! }));
  const toFetch = targets.filter((t) => !t.prefetched);
  if (prefetched.length > 0) console.log(`[sync:${source}] 목록 값으로 바로 반영 ${prefetched.length}건, 스토어에 묻기 ${toFetch.length}건`);
  const fetched = [
    ...prefetched,
    ...(adapter.fetchMany ? await fetchStoreBatched(ctx, source, adapter, toFetch) : await fetchStoreOneByOne(ctx, source, adapter, toFetch)),
  ];

  // 2단계: §10 파싱 검증 — 값이 있어야 할 항목에서 가격을 못 읽는 일이 잦으면 반영 생략(sync/price-guard)
  const known = await knownReleaseDates(ctx, source, fetched.filter((f) => !f.snapshot.releaseDate && f.target.gameId).map((f) => f.target.gameId!));
  const verdict = judgePrices(withKnownRelease(fetched.map((f) => ({ gameId: f.target.gameId, snapshot: f.snapshot })), known), isoDay(ctx.now));
  if (verdict.blocked) {
    const msg = `가격 검증 실패: 값이 있어야 할 ${verdict.expected}건 중 ${verdict.unreadable}건을 못 읽음 — 반영 생략 (마크업/응답 변경 의심)`;
    ctx.errors.unshift(msg);
    ctx.failed += fetched.length;
    console.warn(`[sync:${source}] ${msg}`);
    return;
  }
  // 모수에서 빠진 수를 남긴다 — 이 수가 배치를 거의 다 먹으면 가드가 사실상 꺼져 있다는 뜻이다.
  // 2026-09-17 사고가 그 반대(빠졌어야 할 것이 모수에 있었다)라 양쪽 다 보이게 적는다.
  if (verdict.skipped > 0) {
    console.log(`[sync:${source}] 가격 검증 모수 ${verdict.expected}건 (미출시, 출시일 미상 ${verdict.skipped}건 제외)`);
  }

  // 3단계: 반영 — 읽기와 쓰기를 각각 묶어 보낸다(store-apply)
  const applied = await applyStore(ctx, source, fetched);
  // 같은 게임의 다른 기기 행(PS4)을 따로 묻는다(sync/platform-siblings). 본편 반영 뒤라 실패해도 본편 값은 남는다.
  // 아래 단계(DLC, 사양, 패치)에는 넣지 않는다 — 같은 게임을 두 번 돌 뿐이다
  try {
    const siblings = await fetchPlatformSiblings(ctx, source, adapter, fetched);
    if (siblings.fetched.length > 0) await applyStore(ctx, source, siblings.fetched);
    if (siblings.fetched.length + siblings.absentReset > 0) {
      console.log(`[sync:${source}] 다른 기기 행 ${siblings.fetched.length}건 값 반영, 스토어가 안 파는 기기 행 할인 ${siblings.absentReset}건 걷음`);
    }
  } catch (e) {
    recordError(ctx, `${source}:siblings`, e);
  }
  // 발견이 버린 같은 게임의 다른 기기판(닌텐도 스위치2판)을 그 기기 줄로 붙인다(sync/platform-sku).
  // 가격 회차에서만 돈다 — 닌텐도 발견 회차는 신규 60건이 상세 4초 간격이라 이미 240초를 써서, 여기 30초를 얹으면
  // 서울 크론 함수 상한(300초)을 넘는다. 가격 회차는 배치 API 라 여유가 있다(constants 의 CRON_PLAN 주석)
  if (!opts.seedTop && PLATFORM_SKU_SOURCES.includes(source)) {
    try {
      const attached = await attachPlatformSkus(ctx, source, adapter);
      if (attached > 0) console.log(`[sync:${source}] 없던 기기 줄 ${attached}건 붙임`);
    } catch (e) {
      recordError(ctx, `${source}:platform-sku`, e);
    }
  }
  // 아래 단계(DLC, 사양, 패치)는 목록 값으로 가격만 반영한 게임에는 돌리지 않는다. 그 게임들은 이번 회차에 상세를 안 봤고,
  // 큰 세일 회차에는 수백 건이라 단계마다 게임당 요청을 내면 예산을 넘는다(2026-11-10 로컬 실측: PS 528건 회차가
  // DLC 목록 단계에서 1MB 짜리 페이지를 열다 629초). 그 게임들의 DLC 는 평소 상세 갱신 차례에 본다
  const prefetchedKeys = new Set(prefetched.map((f) => `${f.target.gameId}:${f.target.externalId}`));
  const detailed = prefetchedKeys.size === 0 ? applied : applied.filter((a) => !prefetchedKeys.has(`${a.gameId}:${a.snapshot.storeExternalId}`));

  // 상품 페이지에서만 보이는 유통사를 빈 본편에 채운다(sync/store-page-meta). 페이지를 주는 소스(psstore)만 돈다
  try {
    const publishers = await fillPublishersFromStorePage(ctx, source, adapter, detailed);
    if (publishers > 0) console.log(`[sync:${source}] 상품 페이지에서 유통사 ${publishers}건 채움`);
  } catch (e) {
    recordError(ctx, `${source}:publisher`, e);
  }

  // 4단계: 본편이 알려준 새 DLC 등록. 실패해도 가격 수집 결과는 유지한다.
  // 배치 조회가 DLC 목록을 주지 않는 소스(steam)는 목록을 따로 물어본 뒤 같은 등록 경로로 보낸다
  try {
    const listed = await listParentDlcs(ctx, source, adapter, detailed);
    const created = await syncDlcs(ctx, source, adapter, detailed, listed);
    if (created > 0) console.log(`[sync:${source}] DLC ${created}건 신규 등록`);
  } catch (e) {
    recordError(ctx, `${source}:dlc`, e);
  }

  // 5단계: 사양. 사양을 주는 스토어(steam)에서만 돈다 — 콘솔은 사양이라는 개념이 없어
  // 어댑터에 메서드가 없고 즉시 빠진다. 백필은 여기가 아니라 로컬 스크립트가 맡는다(REQUIREMENTS_PER_RUN).
  try {
    const specs = await syncRequirements(ctx, source, adapter, detailed);
    if (specs > 0) console.log(`[sync:${source}] 사양 ${specs}건 반영`);
  } catch (e) {
    recordError(ctx, `${source}:requirements`, e);
  }

  // 6단계: 패치 기록. 공개하는 스토어(steam)에서만 돈다 — 나머지는 어댑터에 메서드가 없어 즉시 빠진다.
  // DLC 와 마찬가지로 실패해도 가격 수집 결과는 유지한다.
  try {
    const notes = await syncPatchNotes(ctx, source, adapter, detailed);
    if (notes > 0) console.log(`[sync:${source}] 패치 기록 ${notes}건 신규`);
  } catch (e) {
    recordError(ctx, `${source}:patch`, e);
  }
}

/**
 * 가격 검증 모수를 채울 출시일(price-guard 의 withKnownRelease). 출시일은 기기 행마다 있어 이 소스의 기기, 지역 행 중 가장 이른 날을 쓴다.
 * 한 회차 대상 몇백 건이라 한 번에 묻는다
 */
async function knownReleaseDates(ctx: Ctx, source: StoreSource, gameIds: string[]): Promise<Map<string, string>> {
  if (gameIds.length === 0) return new Map();
  const rows = await ctx.db
    .select({ id: gamePlatforms.gameId, releaseDate: sql<string | null>`min(${gamePlatforms.releaseDate})` })
    .from(gamePlatforms)
    .where(
      and(
        inArray(gamePlatforms.gameId, [...new Set(gameIds)]),
        inArray(gamePlatforms.platform, SOURCE_PLATFORMS[source]),
        eq(gamePlatforms.region, SOURCE_REGION[source]),
      ),
    )
    .groupBy(gamePlatforms.gameId);
  return new Map(rows.filter((r) => r.releaseDate).map((r) => [r.id, r.releaseDate!]));
}
