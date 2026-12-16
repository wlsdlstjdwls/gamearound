// 발견이 버린 닌텐도 상품 중 없는 기기판(스위치2판)을 그 기기 줄로 붙인다 — pnpm tsx scripts/attach-platform-skus.ts [--limit=N]
//
// 왜 로컬 스크립트인가(2026-12-16): 크론은 가격 회차마다 몇 건씩만 본다(PLATFORM_SKU_ATTACH_LIMIT, sync/platform-sku).
// 이미 쌓인 버린 기록 약 290건(그중 스위치2판 225건)을 그 속도로 따라가면 열흘이 걸린다. 상세가 한 건에 4초라 한 번에 20분이다.
// 닌텐도는 서울 IP 여야 열리는데, 가정용 회선(한국)에서는 열린다(crawl:local 과 같은 길).
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { getStoreAdapter } from "@/server/adapters";
import { createContext } from "@/server/sync/context";
import { attachPlatformSkus, listPlatformSkuCandidates } from "@/server/sync/platform-sku";
import { revalidateGameTags } from "@/server/sync/revalidate";
import { errorMessage } from "@/lib/errors";

loadEnv({ path: path.resolve(process.cwd(), ".env.local"), quiet: true });
loadEnv({ quiet: true });

const SOURCE = "nintendo" as const;
/** 한 번에 볼 상한. 지금 쌓인 것(약 290건)을 한 번에 다 보는 크기다 */
const DEFAULT_LIMIT = 400;

async function main(): Promise<number> {
  const arg = process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1];
  const limit = Number(arg ?? DEFAULT_LIMIT) || DEFAULT_LIMIT;
  const ctx = await createContext(SOURCE);
  const candidates = await listPlatformSkuCandidates(ctx, SOURCE, limit);
  console.log(`[platform-sku] 다시 볼 버린 상품 ${candidates.length}건`);
  const attached = await attachPlatformSkus(ctx, SOURCE, getStoreAdapter(SOURCE), { candidates, log: (l) => console.log(`[붙임] ${l}`) });
  console.log(`[platform-sku] 없던 기기 줄 ${attached}건 붙임, 오류 ${ctx.errors.length}건`);
  for (const e of ctx.errors.slice(0, 10)) console.log(`  ${e}`);
  await revalidateGameTags([...ctx.changedSlugs]).catch((e: unknown) => console.warn(`캐시 비우기 실패: ${errorMessage(e)}`));
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e: unknown) => {
    console.error(`실패: ${errorMessage(e)}`);
    process.exit(1);
  });
