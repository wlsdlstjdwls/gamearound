// 웃돈 판(디럭스 등)이 붙은 Xbox 연결을 기본판으로 갈아 끼운다 — pnpm tsx scripts/swap-edition-skus.ts <목록.json> [--apply]
//
// 왜 로컬 스크립트인가(2026-12-16): 발견 로직은 이제 기본판이 새로 보이면 스스로 갈아 끼운다(sync/store-targets).
// 그런데 이미 "다른 SKU" 로 버려진 기본판은 다시 새것으로 보이지 않아, 그 전에 굳은 행은 발견이 고칠 수 없다.
// 그 행들은 사람이 눈으로 확인한 목록을 받아 한 번에 정리한다. 목록이 맞는지는 사람이 정한다 —
// 이 스크립트는 목록의 기본판이 지금도 팔리는지, 웃돈 판에서 기본판으로 가는 방향이 맞는지(lib/edition-rank)만 다시 본다.
//
// 목록 꼴: [{ "slug": "freestyle-football-2", "from": { "id": "9N1JBH05J0VM" }, "to": { "id": "9N40V65R2R3R" } }, ...]
// --apply 가 없으면 바꿀 내용만 찍는다.
import fs from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { games, gameSourceRefs } from "@/server/db/schema";
import { getStoreAdapter } from "@/server/adapters";
import { swapToStandardSku } from "@/server/sync/edition-swap";
import { markHistoricLows } from "@/server/sync/historic-low";
import { revalidateGameTags } from "@/server/sync/revalidate";
import { prefersStandardSku } from "@/lib/edition-rank";
import { errorMessage } from "@/lib/errors";

loadEnv({ path: path.resolve(process.cwd(), ".env.local"), quiet: true });
loadEnv({ quiet: true });

const SOURCE = "xbox" as const;

interface Entry {
  slug: string;
  from: { id: string };
  to: { id: string };
}

async function main(): Promise<number> {
  const [file] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const apply = process.argv.includes("--apply");
  if (!file) {
    console.error("사용법: tsx scripts/swap-edition-skus.ts <목록.json> [--apply]");
    return 1;
  }
  const entries = JSON.parse(fs.readFileSync(file, "utf8")) as Entry[];
  const db = getDb();
  const adapter = getStoreAdapter(SOURCE);

  const gameRows = await db
    .select({ id: games.id, slug: games.slug, titleEn: games.titleEn, refId: gameSourceRefs.externalId, refTitle: gameSourceRefs.matchedTitle })
    .from(games)
    .innerJoin(gameSourceRefs, and(eq(gameSourceRefs.gameId, games.id), eq(gameSourceRefs.source, SOURCE)))
    .where(inArray(games.slug, entries.map((e) => e.slug)));
  const bySlug = new Map(gameRows.filter((g) => g.refId).map((g) => [g.slug, g]));

  // 기본판 상세를 받아 지금도 팔리는지 보고, 가격 칸도 그 값으로 바로 채운다
  const snapshots = await adapter.fetchMany!(entries.map((e) => e.to.id));
  const now = new Date();
  const changedSlugs: string[] = [];
  const changedRows: string[] = [];
  let skipped = 0;

  for (const e of entries) {
    const game = bySlug.get(e.slug);
    const snap = snapshots.get(e.to.id);
    const skip = (why: string) => {
      skipped++;
      console.log(`[건너뜀] ${e.slug}: ${why}`);
    };
    if (!game) { skip("게임이나 Xbox 연결이 없어요"); continue; }
    if (game.refId !== e.from.id) { skip(`지금 연결이 ${game.refId} 로 목록(${e.from.id})과 달라요`); continue; }
    if (!snap || !snap.currentPrice) { skip(`기본판 ${e.to.id} 가 지금 팔리지 않아요`); continue; }
    // 한국어 상품명이 등급 낱말을 그대로 단다("스탠다드 에디션"). 없으면 영문으로 본다
    const toTitle = snap.meta?.titleKo ?? snap.meta?.titleEn ?? "";
    if (!prefersStandardSku({ gameTitle: game.titleEn, current: game.refTitle ?? "", candidate: toTitle })) {
      skip(`판 등급이 맞지 않아요(${game.refTitle} → ${toTitle})`);
      continue;
    }
    console.log(`${apply ? "[바꿈]" : "[예정]"} ${e.slug}: ${game.refTitle} → ${toTitle} ${snap.currentPrice}원`);
    if (!apply) continue;
    try {
      const r = await swapToStandardSku(db, {
        gameId: game.id,
        source: SOURCE,
        fromExternalId: e.from.id,
        to: { externalId: e.to.id, url: snap.storeUrl, title: toTitle, price: { listPrice: snap.listPrice, currentPrice: snap.currentPrice, discountPct: snap.discountPct } },
        now,
      });
      if (!r.swapped) { skip("사람이 고른 연결이거나 잠긴 칸이에요"); continue; }
      changedSlugs.push(e.slug);
      changedRows.push(...r.rowIds);
    } catch (err) {
      skip(`실패: ${errorMessage(err)}`);
    }
  }

  if (apply && changedRows.length > 0) {
    await markHistoricLows({ db }, changedRows);
    await revalidateGameTags(changedSlugs).catch((err: unknown) => console.warn(`캐시 비우기 실패: ${errorMessage(err)}`));
  }
  console.log(`${apply ? "바꿈" : "바꿀 예정"} ${entries.length - skipped}건, 건너뜀 ${skipped}건`);
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e: unknown) => {
    console.error(`실패: ${errorMessage(e)}`);
    process.exit(1);
  });
