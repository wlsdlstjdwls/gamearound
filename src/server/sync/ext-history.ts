// 바깥 가격 기록(IsThereAnyDeal)을 ext_price_points 에 넣는다. 왜 따로 담는지는 db/schema-ext-history 머리 주석.
//
// 한 번이면 끝나는 백필이다: 바깥 기록이 메워 주는 것은 우리가 수집을 시작하기 전(2026-09 앞)이고,
// 그 뒤는 우리 스냅샷이 이어 간다. 그래서 크롤 회차에 넣지 않고 scripts/backfill-itad-history 가 돈다.
// 물어본 행은 ext_price_refs 에 남아 다시 돌리면 이어서 간다. 항목 하나의 실패는 그 행만 건너뛴다(AGENTS 7).
import { sql } from "drizzle-orm";
import type { Db } from "@/server/db/client";
import { extPricePoints, extPriceRefs } from "@/server/db/schema";
import { fetchSteamHistory, ITAD_RATE_WINDOW_MS, lookupSteamApps } from "@/server/adapters/itad";
import { AdapterError } from "@/server/adapters/types";
import { sleep } from "@/lib/async";
import { errorMessage } from "@/lib/errors";

export const EXT_SOURCE_ITAD = "itad";
/** 감사 칸의 출처 이름 */
const AUDIT_SOURCE = "backfill:itad";
/** 한 번에 넣는 점 수. 게임 하나가 수십 점이라 한 게임이 한 문장이다. 아주 긴 기록만 나눈다 */
const INSERT_CHUNK = 500;

export type ExtTarget = { gamePlatformId: string; appId: string; slug: string };
export type ExtResult = { asked: number; found: number; points: number; failed: number; changedSlugs: string[] };

async function writeRef(db: Db, gamePlatformId: string, externalId: string | null, points: number, now: Date) {
  await db
    .insert(extPriceRefs)
    .values({ gamePlatformId, source: EXT_SOURCE_ITAD, externalId, fetchedAt: now, points, createdSource: AUDIT_SOURCE, updatedSource: AUDIT_SOURCE })
    .onConflictDoUpdate({
      target: [extPriceRefs.gamePlatformId, extPriceRefs.source],
      set: { externalId, fetchedAt: now, points, updatedSource: AUDIT_SOURCE, updatedAt: sql`now()` },
    });
}

/**
 * 행 묶음 하나(최대 ITAD_LOOKUP_BATCH): 번호를 한 번에 찾고, 찾은 게임마다 기록을 하나씩 받는다.
 * gapMs 는 요청 사이 간격(한도), onProgress 는 게임마다 부른다
 */
export async function backfillItadChunk(
  db: Db,
  targets: ExtTarget[],
  opts: { gapMs: number; now?: Date; onProgress?: (done: number) => void },
): Promise<ExtResult> {
  const now = opts.now ?? new Date();
  const result: ExtResult = { asked: targets.length, found: 0, points: 0, failed: 0, changedSlugs: [] };
  const ids = await lookupSteamApps(targets.map((t) => t.appId));
  await sleep(opts.gapMs);

  let done = 0;
  for (const t of targets) {
    const itadId = ids.get(t.appId) ?? null;
    try {
      if (!itadId) {
        await writeRef(db, t.gamePlatformId, null, 0, now);
      } else {
        const points = await fetchWithBackoff(itadId, opts.gapMs);
        for (let i = 0; i < points.length; i += INSERT_CHUNK) {
          await db
            .insert(extPricePoints)
            .values(
              points.slice(i, i + INSERT_CHUNK).map((p) => ({
                gamePlatformId: t.gamePlatformId,
                source: EXT_SOURCE_ITAD,
                capturedAt: new Date(p.at),
                price: p.price,
                listPrice: p.listPrice,
                discountPct: p.cut,
                createdSource: AUDIT_SOURCE,
                updatedSource: AUDIT_SOURCE,
              })),
            )
            .onConflictDoNothing();
        }
        await writeRef(db, t.gamePlatformId, itadId, points.length, now);
        result.found++;
        result.points += points.length;
        if (points.length > 0) result.changedSlugs.push(t.slug);
        await sleep(opts.gapMs);
      }
    } catch (e) {
      // 키 거절처럼 다시 해도 안 되는 실패는 백필 전체를 멈춘다 — 모든 행이 같은 이유로 실패한다
      if (e instanceof AdapterError && !e.retryable) throw e;
      result.failed++;
      console.warn(`[itad] ${t.slug} (app ${t.appId}): ${errorMessage(e)}`);
    }
    opts.onProgress?.(++done);
  }
  return result;
}

/** 429 면 한도 창이 지나도록 쉬고 한 번 더 묻는다 */
async function fetchWithBackoff(itadId: string, gapMs: number) {
  try {
    return await fetchSteamHistory(itadId);
  } catch (e) {
    if (!(e instanceof AdapterError) || !e.message.includes("HTTP 429")) throw e;
    console.warn(`[itad] 한도에 걸려 ${ITAD_RATE_WINDOW_MS / 1000}초 쉽니다`);
    await sleep(ITAD_RATE_WINDOW_MS + gapMs);
    return fetchSteamHistory(itadId);
  }
}
