// 메타 소스 실행 — 플레이타임(HLTB)과 평점(OpenCritic, Metacritic).
import { and, eq, inArray, not, sql, type SQL } from "drizzle-orm";
import { gamePlatforms, gameSourceRefs, games, playtimes } from "@/server/db/schema";
import { getMetaAdapter, type MetaSource } from "@/server/adapters";
import type { MetaSnapshot } from "@/server/adapters/types";
import { sleep } from "@/lib/async";
import { BATCH_SIZE, FRESH_FOLLOWUP_DAYS, FRESH_RELEASE_DAYS, MATCHED_FOR_SYNC } from "./constants";
import { isLocked, recordError, type Ctx, type RunOptions } from "./context";
import { applyAliases } from "./alias-writer";
import { usefulAliases } from "@/server/adapters/wikidata/game";
import { fetchWithRetry } from "./retry";
import { noteTouched } from "./touched";
import { applyMissingRefs, missingRefExcluded } from "./missing-refs";
import { isStoreMissing } from "./store-fetch";

export interface MetaTarget {
  gameId: string;
  slug: string;
  externalId: string;
  /** 별칭이 제목과 같은지 가르는 데 쓴다. 다른 메타 소스는 보지 않는다 */
  titleEn?: string | null;
}

/**
 * 갓 출시한 게임을 줄 맨 앞에, 그 안에서는 최근 출시 순으로 세우는 정렬 두 칸(constants 의 FRESH_RELEASE_DAYS 주석).
 *
 * @param filled 이 소스의 값이 이미 찼는가(찼으면 앞줄에 서지 않는다)
 * @param seenAt 이 소스를 마지막으로 물은 시각(평점은 ref.checked_at, HLTB 는 playtimes.last_synced_at)
 *
 * 출시일은 그 게임 기기 행 가운데 **오늘까지 나온 가장 늦은 날**이다 — 한 기기가 늦게 나오면 그 기기 출시도 신작으로 친다.
 * 날짜는 한국 날짜, 비교는 한국 자정 시각이다(출시일 열쇠가 한국 날짜라서).
 * 앞줄이 아닌 게임에는 두 칸 다 같은 값(1, null)을 줘서 원래 순서를 건드리지 않는다.
 */
function freshFirst(filled: SQL, seenAt: SQL): SQL[] {
  const today = sql`(now() at time zone 'Asia/Seoul')::date`;
  const released = sql`(select max(fp.release_date) from ${gamePlatforms} fp where fp.game_id = ${gameSourceRefs.gameId} and fp.release_date between ${today} - ${FRESH_RELEASE_DAYS}::int and ${today})`;
  const at = (offsetDays: number) => sql`((${released} + ${offsetDays}::int)::timestamp at time zone 'Asia/Seoul')`;
  const due = sql`(${released} is not null and not (${filled}) and (${seenAt} is null or ${seenAt} < ${at(0)} or (${today} >= ${released} + ${FRESH_FOLLOWUP_DAYS}::int and ${seenAt} < ${at(FRESH_FOLLOWUP_DAYS)})))`;
  return [sql`case when ${due} then 0 else 1 end`, sql`case when ${due} then ${released} end desc nulls last`];
}

export async function listMetaTargets(ctx: Ctx, source: MetaSource, limit: number): Promise<MetaTarget[]> {
  const { db } = ctx;
  const base = db
    .select({ gameId: gameSourceRefs.gameId, externalId: gameSourceRefs.externalId, slug: games.slug, titleEn: games.titleEn })
    .from(gameSourceRefs)
    .innerJoin(games, eq(games.id, gameSourceRefs.gameId));
  if (source === "hltb") {
    return base
      .leftJoin(playtimes, eq(playtimes.gameId, gameSourceRefs.gameId))
      .where(and(eq(gameSourceRefs.source, source), inArray(gameSourceRefs.matchedBy, MATCHED_FOR_SYNC), not(missingRefExcluded())))
      // 갓 출시한 게임 먼저(freshFirst), 그다음 오래 안 본 순
      .orderBy(...freshFirst(sql`${playtimes.mainStoryHours} is not null`, sql`${playtimes.lastSyncedAt}`), sql`${playtimes.lastSyncedAt} asc nulls first`)
      .limit(limit);
  }
  if (source === "wikidata_game") {
    // 별칭은 소스별 동기화 시각을 따로 두지 않는다 — ref 의 checked_at 이 "마지막으로 이 소스를 본 때"다.
    // 오래된 것부터 도니 한 바퀴가 끝나기 전에는 같은 게임을 다시 묻지 않는다.
    return base
      .where(and(eq(gameSourceRefs.source, source), inArray(gameSourceRefs.matchedBy, MATCHED_FOR_SYNC), not(missingRefExcluded())))
      .orderBy(gameSourceRefs.checkedAt)
      .limit(limit);
  }
  // 평점 소스는 점수가 아직 없는 게임이 먼저, 그다음 이 소스를 오래 안 본 순(ref 의 checked_at).
  // 2026-11-10 실측: games.updated_at 순일 때는 매칭을 171건 붙인 회차의 수집이 3건만 바꿨다 — 막 붙은 게임은
  // updated_at 이 최근이라 줄 맨 뒤였고, 수집 몫은 이미 점수가 있는 게임을 다시 묻는 데 썼다(붙었는데 점수 없는 게임 2,121건).
  // 점수가 끝내 없는 게임(리뷰가 모자란 게임)이 앞을 막지 않게, 물을 때마다 checked_at 을 올려 줄 뒤로 보낸다(runMeta)
  // 메타크리틱은 평론가 점수와 유저 점수(2026-11-10 추가)가 둘 다 있어야 "채워진" 게임이다 — 평론가 점수만 있는 게임 3천여 개가
  // 유저 점수를 받으려면 앞줄에 다시 서야 한다
  const filled =
    source === "opencritic"
      ? sql`${gamePlatforms.opencriticScore} is not null`
      : sql`${gamePlatforms.metacriticScore} is not null and ${gamePlatforms.metacriticUserScore} is not null`;
  const hasScore = sql`exists (select 1 from ${gamePlatforms} where ${gamePlatforms.gameId} = ${gameSourceRefs.gameId} and ${filled})`;
  return base
    .where(and(eq(gameSourceRefs.source, source), inArray(gameSourceRefs.matchedBy, MATCHED_FOR_SYNC), not(missingRefExcluded())))
    .orderBy(
      // 갓 출시한 게임이 맨 앞이다(freshFirst, 2026-11-19 GTA6 출시 당일 빈칸)
      ...freshFirst(hasScore, sql`${gameSourceRefs.checkedAt}`),
      hasScore,
      gameSourceRefs.checkedAt,
    )
    .limit(limit);
}

/** 이 소스를 방금 봤다고 적는다 — 평점 소스 대기줄(listMetaTargets)이 이 값으로 돈다 */
async function markChecked(ctx: Ctx, source: MetaSource, target: MetaTarget): Promise<void> {
  await ctx.db
    .update(gameSourceRefs)
    .set({ checkedAt: ctx.now })
    .where(and(eq(gameSourceRefs.gameId, target.gameId), eq(gameSourceRefs.source, source)));
}

const hoursToNumeric = (h: number) => h.toFixed(1);

async function applyPlaytime(ctx: Ctx, target: MetaTarget, snapshot: MetaSnapshot): Promise<void> {
  const pt = snapshot.playtime;
  if (!pt) return;
  const { db } = ctx;
  const existing = await db.query.playtimes.findFirst({ where: eq(playtimes.gameId, target.gameId) });
  const fields = [
    ["mainStoryHours", pt.main],
    ["mainExtraHours", pt.extra],
    ["completionistHours", pt.completionist],
  ] as const;
  const set: Partial<typeof playtimes.$inferInsert> = {};
  for (const [field, value] of fields) {
    if (value === null || value === undefined) continue;
    if (isLocked(ctx, "playtimes", target.gameId, field)) continue;
    const next = hoursToNumeric(value);
    const cur = existing?.[field];
    if (cur === null || cur === undefined || Number(cur) !== Number(next)) set[field] = next;
  }
  if (!existing) {
    await db.insert(playtimes).values({ gameId: target.gameId, ...set, lastSyncedAt: ctx.now }).onConflictDoNothing();
    ctx.changedSlugs.add(target.slug);
    noteTouched(ctx.touched, target.slug, Object.keys(set));
    return;
  }
  await db.update(playtimes).set({ ...set, lastSyncedAt: ctx.now }).where(eq(playtimes.gameId, target.gameId));
  if (Object.keys(set).length > 0) {
    ctx.changedSlugs.add(target.slug);
    noteTouched(ctx.touched, target.slug, Object.keys(set));
  }
}

/**
 * HLTB 기록 인원수를 games 에 반영한다 — 인기 축의 재료(schema 의 games.hltbLoggedCount).
 *
 * 플레이타임과 갈라 둔 이유: 두 값이 같은 응답에서 오지만 한쪽이 없다고 다른 쪽까지 버릴 이유가 없다.
 * applyPlaytime 은 playtime 이 없으면 곧장 돌아가는데, 시간 제보가 0인 게임도 기록한 사람은 있다.
 */
export async function applyLoggedCount(ctx: Ctx, target: MetaTarget, snapshot: MetaSnapshot): Promise<void> {
  const next = snapshot.loggedCount;
  // null 이면 기존 값을 덮지 않는다(§7) — 페이지가 값을 안 준 것과 0명인 것은 다르다
  if (next === null || next === undefined) return;
  if (isLocked(ctx, "games", target.gameId, "hltbLoggedCount")) return;
  const { db } = ctx;
  const cur = await db.query.games.findFirst({
    where: eq(games.id, target.gameId),
    columns: { hltbLoggedCount: true },
  });
  // 값이 실제로 달라질 때만 쓴다 — 안 그러면 회차마다 캐시를 통째로 깬다(§7)
  if (cur?.hltbLoggedCount === next) return;
  await db.update(games).set({ hltbLoggedCount: next }).where(eq(games.id, target.gameId));
  ctx.changedSlugs.add(target.slug);
  noteTouched(ctx.touched, target.slug, ["hltbLoggedCount"]);
}

async function applyScore(ctx: Ctx, target: MetaTarget, field: "opencriticScore" | "metacriticScore" | "ignScore", score: number | null | undefined): Promise<void> {
  if (score === null || score === undefined) return; // 점수 없음 → 기존 값 유지
  const { db } = ctx;
  const rows = await db
    .select({ id: gamePlatforms.id, current: gamePlatforms[field] })
    .from(gamePlatforms)
    .where(eq(gamePlatforms.gameId, target.gameId));
  let changed = false;
  for (const row of rows) {
    if (row.current === score) continue;
    if (isLocked(ctx, "game_platforms", row.id, field)) continue;
    await db.update(gamePlatforms).set({ [field]: score }).where(eq(gamePlatforms.id, row.id));
    changed = true;
  }
  // 다음 배치 순서를 위해 games.updated_at 갱신
  await db.update(games).set({ updatedAt: ctx.now }).where(eq(games.id, target.gameId));
  if (changed) {
    ctx.changedSlugs.add(target.slug);
    noteTouched(ctx.touched, target.slug, [field]);
  }
}

/**
 * 메타크리틱 유저 점수. 점수와 사람 수를 한 쌍으로 쓴다 — 둘 중 하나만 바뀌어도 함께 바뀐 것이다.
 * 값이 없으면(tbd) 기존 값을 둔다(§7). 평론가 점수처럼 그 게임의 기기 행 전부에 같은 값을 넣는다
 */
async function applyMetacriticUser(ctx: Ctx, target: MetaTarget, user: MetaSnapshot["metacriticUser"]): Promise<void> {
  if (!user) return;
  const { db } = ctx;
  const rows = await db
    .select({ id: gamePlatforms.id, score: gamePlatforms.metacriticUserScore, count: gamePlatforms.metacriticUserCount })
    .from(gamePlatforms)
    .where(eq(gamePlatforms.gameId, target.gameId));
  let changed = false;
  for (const row of rows) {
    if (row.score === user.value && row.count === user.count) continue;
    if (isLocked(ctx, "game_platforms", row.id, "metacriticUserScore")) continue;
    await db.update(gamePlatforms).set({ metacriticUserScore: user.value, metacriticUserCount: user.count }).where(eq(gamePlatforms.id, row.id));
    changed = true;
  }
  if (changed) {
    ctx.changedSlugs.add(target.slug);
    noteTouched(ctx.touched, target.slug, ["metacriticUserScore"]);
  }
}

/**
 * 별칭 반영. 제목과 같은 값은 버린다 — 넣어도 검색 결과가 달라지지 않고 자리만 차지한다.
 * 재조회 시각을 ref 에 남기는 이유: 별칭에는 playtimes.last_synced_at 같은 자기 시각이 없다.
 */
async function applyAliasesFor(ctx: Ctx, source: MetaSource, target: MetaTarget, snapshot: MetaSnapshot): Promise<void> {
  const title = target.titleEn ?? target.slug;
  await applyAliases(ctx, target.gameId, target.slug, source, usefulAliases(snapshot.aliases ?? [], title));
  await ctx.db
    .update(gameSourceRefs)
    .set({ checkedAt: ctx.now })
    .where(and(eq(gameSourceRefs.gameId, target.gameId), eq(gameSourceRefs.source, source)));
}

export async function runMeta(ctx: Ctx, source: MetaSource, opts: RunOptions): Promise<void> {
  const adapter = getMetaAdapter(source);
  const targets = await listMetaTargets(ctx, source, opts.limit ?? BATCH_SIZE[source]);
  console.log(`[sync:${source}] 대상 ${targets.length}건`);
  // "없음" 세기(sync/missing-refs). 2026-12-04 전에는 메타 소스가 이걸 안 해서, 메타크리틱이 없어진 게임 2건을
  // 매 회차 다시 물었다 — 실패하면 checked_at 도 안 올라가 늘 줄 맨 앞에 섰다
  const found: string[] = [];
  const missing: string[] = [];
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    try {
      const snapshot = await fetchWithRetry(() => adapter.fetch(target.externalId));
      if (source === "hltb") {
        await applyPlaytime(ctx, target, snapshot);
        await applyLoggedCount(ctx, target, snapshot);
      }
      else if (source === "opencritic") {
        await applyScore(ctx, target, "opencriticScore", snapshot.scores?.opencritic);
        // IGN 점수는 같은 회차가 오픈크리틱 리뷰 목록에서 함께 가져온다(adapters/opencritic)
        await applyScore(ctx, target, "ignScore", snapshot.scores?.ign);
      }
      else if (source === "wikidata_game") await applyAliasesFor(ctx, source, target, snapshot);
      else {
        await applyScore(ctx, target, "metacriticScore", snapshot.scores?.metacritic);
        await applyMetacriticUser(ctx, target, snapshot.metacriticUser);
      }
      if (source === "opencritic" || source === "metacritic") await markChecked(ctx, source, target);
      ctx.processed++;
      found.push(target.externalId);
      noteTouched(ctx.touched, target.slug);
    } catch (e) {
      recordError(ctx, `${source}:${target.externalId}`, e);
      if (isStoreMissing(e)) {
        missing.push(target.externalId);
        // 없다는 답도 "봤다" 로 친다 — 안 그러면 한계(3번)에 닿기 전까지 다른 게임 몫을 계속 먹는다
        if (source === "opencritic" || source === "metacritic") await markChecked(ctx, source, target);
      }
    }
    if (i < targets.length - 1) await sleep(adapter.minIntervalMs);
  }
  await applyMissingRefs(ctx.db, source, found, missing, ctx.now);
}
