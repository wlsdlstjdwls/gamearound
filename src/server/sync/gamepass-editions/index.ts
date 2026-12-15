// Game Pass 에디션 짝의 읽기와 후보 쌓기. 판정은 match.ts(DB 없음), 여기서는 DB 와 어댑터를 잇는다.
//
// 흐름(run-subscriptions 가 Game Pass 목록을 받을 때마다):
//  1. loadEditionAliases — 코드에 적은 짝 + 관리자가 데이터오류관리에서 적용한 짝. 목록 ID 에 더해 반영한다.
//  2. refreshEditionCandidates — 목록이 다 받아진 회차에만, 짝 후보를 데이터오류관리에 올리고 더는 안 나오는 열린 후보를 지운다.
//     목록 하나라도 실패한 회차에 돌리면 그 목록의 후보가 "사라진 것" 으로 지워진다.
import { and, eq, inArray, isNull } from "drizzle-orm";
import { dataIssues, gamePlatforms, games, gameSubscriptions, subscriptions } from "@/server/db/schema";
import { fetchXboxRelations, type XboxRelations } from "@/server/adapters/xbox-relations";
import type { Ctx } from "../context";
import { deleteOpenIssues, upsertIssues } from "../quality/issues";
import type { GamepassAliasFix } from "../quality/rules";
import {
  baseOf,
  editionPairKey,
  familyOf,
  findEditionCandidates,
  GAMEPASS_EDITION_ALIASES,
  GAMEPASS_EDITION_RULE,
  type CatalogList,
  type EditionRow,
} from "./match";

export { GAMEPASS_EDITION_RULE, withEditionAliases } from "./match";

/** 후보 줄의 감사 출처. 데이터 점검기(cron:quality)와 가른다 — 어느 회차가 올렸는지 찾을 때 본다 */
const EDITION_SOURCE = "crawler:gamepass" as const;

/** 적용한 짝 + 코드의 짝 */
export async function loadEditionAliases(ctx: Ctx): Promise<Array<readonly [string, string]>> {
  const rows = await ctx.db
    .select({ fix: dataIssues.fix })
    .from(dataIssues)
    .where(and(eq(dataIssues.rule, GAMEPASS_EDITION_RULE), eq(dataIssues.status, "applied")));
  const applied = rows
    .map((r) => r.fix as GamepassAliasFix | null)
    .filter((f): f is GamepassAliasFix => f?.kind === "gamepass_alias")
    .map((f) => [f.catalogId, f.storeExternalId] as const);
  return [...GAMEPASS_EDITION_ALIASES, ...applied];
}

/** 우리 Xbox 행 중 ids 에 든 것과 그 행이 지금 든 구독 키 */
async function loadEditionRows(ctx: Ctx, ids: string[]): Promise<Map<string, EditionRow>> {
  if (ids.length === 0) return new Map();
  const rows = await ctx.db
    .select({ id: gamePlatforms.id, gameId: gamePlatforms.gameId, ext: gamePlatforms.storeExternalId, contentType: games.contentType })
    .from(gamePlatforms)
    .innerJoin(games, eq(games.id, gamePlatforms.gameId))
    .where(and(eq(gamePlatforms.platform, "xbox"), inArray(gamePlatforms.storeExternalId, ids)));
  const active = rows.length
    ? await ctx.db
        .select({ gamePlatformId: gameSubscriptions.gamePlatformId, key: subscriptions.key })
        .from(gameSubscriptions)
        .innerJoin(subscriptions, eq(subscriptions.id, gameSubscriptions.subscriptionId))
        .where(and(inArray(gameSubscriptions.gamePlatformId, rows.map((r) => r.id)), isNull(gameSubscriptions.removedAt)))
    : [];
  const keysOf = new Map<string, Set<string>>();
  for (const a of active) keysOf.set(a.gamePlatformId, (keysOf.get(a.gamePlatformId) ?? new Set()).add(a.key));
  const out = new Map<string, EditionRow>();
  for (const r of rows) {
    if (!r.ext) continue;
    out.set(r.ext, { platformRowId: r.id, gameId: r.gameId, contentType: r.contentType, storeExternalId: r.ext, activeKeys: keysOf.get(r.id) ?? new Set() });
  }
  return out;
}

async function mergeRelations(into: Map<string, XboxRelations>, ids: string[]): Promise<void> {
  const missing = ids.filter((id) => !into.has(id));
  if (missing.length === 0) return;
  for (const [id, rel] of await fetchXboxRelations(missing)) into.set(id, rel);
}

/**
 * 짝 후보를 데이터오류관리에 올린다. 관계는 우리 행과 글자 그대로 안 맞는 목록 ID, 그 본편, 그 본편에 딸린 우리 행만 묻는다
 * (2026-12-15 KR: 목록 722개 중 138개, 묶음 20개 단위로 열 번 남짓).
 */
export async function refreshEditionCandidates(ctx: Ctx, catalogs: CatalogList[], aliases: ReadonlyArray<readonly [string, string]>): Promise<number> {
  const catalogIds = [...new Set(catalogs.flatMap((c) => c.ids))];
  const exact = await loadEditionRows(ctx, catalogIds);
  const unmatched = catalogIds.filter((id) => !exact.has(id));

  const relations = new Map<string, XboxRelations>();
  await mergeRelations(relations, unmatched);
  await mergeRelations(relations, unmatched.map((id) => relations.get(id)?.extendsId).filter((b): b is string => !!b));
  const familyIds = new Set<string>();
  for (const id of unmatched) {
    const base = baseOf(id, relations);
    if (base) for (const m of familyOf(base, relations)) familyIds.add(m);
  }
  const familyRows = await loadEditionRows(ctx, [...familyIds]);
  // 후보가 될 우리 행의 Extends 를 봐야 본편을 담은 여러 게임 묶음을 거른다
  await mergeRelations(relations, [...familyRows.keys()]);

  const rowsById = new Map([...exact, ...familyRows]);
  const knownPairs = new Set(aliases.map(([from, to]) => editionPairKey(from, to)));
  const findings = findEditionCandidates(catalogs, rowsById, relations, knownPairs);

  const existing = await ctx.db
    .select({ id: dataIssues.id, subjectKey: dataIssues.subjectKey, status: dataIssues.status })
    .from(dataIssues)
    .where(eq(dataIssues.rule, GAMEPASS_EDITION_RULE));
  const statusOf = new Map(existing.map((e) => [e.subjectKey, e.status]));
  // 반려한 짝은 다시 묻지 않고, 적용한 짝은 이미 knownPairs 로 빠졌다
  const toOpen = findings.filter((f) => statusOf.get(f.subjectKey) !== "dismissed" && statusOf.get(f.subjectKey) !== "applied");
  await upsertIssues(ctx.db, toOpen.map((f) => ({ ...f, status: "open" as const })), EDITION_SOURCE);
  const found = new Set(toOpen.map((f) => f.subjectKey));
  await deleteOpenIssues(ctx.db, existing.filter((e) => e.status === "open" && !found.has(e.subjectKey)).map((e) => e.id));
  return toOpen.length;
}
