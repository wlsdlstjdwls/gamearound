// 바깥 가격 기록 백필 — pnpm itad:backfill [--limit=N] [--gap=3100]
//
// 무엇을: 한국 스팀 본편마다 IsThereAnyDeal 의 가격 변경 기록(2024-12 부터)을 ext_price_points 에 넣는다.
// 할인 예측이 "작년 같은 세일", "최근 세일", "비슷한 게임의 첫 할인" 을 셈할 수 있게 하려는 것이다(sync/ext-history 머리 주석).
//
// 왜 로컬 스크립트인가: 게임 하나가 요청 하나이고 한도가 5분에 100건(이메일 확인 시 1,000건)이라
// 스팀 본편 수만 건이면 몇 시간에서 하루가 걸린다. 크롤 회차의 시간 상한(10분)에 들지 않는다.
// 인기 순서로 돈다 — 중간에 끊어도 사람들이 많이 보는 게임부터 채워져 있다.
// 중단해도 손해가 없다: 물어본 행은 ext_price_refs 에 남아 다시 돌리면 이어 간다.
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { HOME_REGION } from "@/server/db/schema";
import { DISPLAY_CURRENCY as BASE_CURRENCY } from "@/lib/currency";
import { ITAD_LOOKUP_BATCH, ITAD_REQUEST_GAP_MS } from "@/server/adapters/itad";
import { backfillItadChunk, EXT_SOURCE_ITAD, type ExtTarget } from "@/server/sync/ext-history";
import { revalidateGameTags } from "@/server/sync/revalidate";
import { errorMessage } from "@/lib/errors";

loadEnv({ path: path.resolve(process.cwd(), ".env.local"), quiet: true });
loadEnv({ quiet: true });

function parseArg(argv: string[], name: string): string | undefined {
  return argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  const limit = Number(parseArg(argv, "limit") ?? 0) || 1_000_000;
  const gapMs = Number(parseArg(argv, "gap") ?? ITAD_REQUEST_GAP_MS);
  const db = getDb();

  // 아직 안 물어본, 값이 있는 한국 스팀 본편. 인기 순번(작을수록 위), 그다음 평가 수 순
  const res = await db.execute(sql`
    select gp.id as "gamePlatformId", gp.store_external_id as "appId", g.slug as "slug"
    from game_platforms gp
    join games g on g.id = gp.game_id
    left join game_list_stats s on s.game_id = g.id
    where gp.platform = 'steam' and gp.region = ${HOME_REGION} and gp.currency = ${BASE_CURRENCY}
      and gp.current_price > 0 and gp.store_external_id ~ '^[0-9]+$' and g.content_type = 'game'
      and not exists (select 1 from ext_price_refs r where r.game_platform_id = gp.id and r.source = ${EXT_SOURCE_ITAD})
    order by s.min_rank asc nulls last, s.max_reviews desc nulls last
    limit ${limit}`);
  const targets = (res.rows ?? res) as ExtTarget[];
  const minutes = Math.ceil((targets.length * gapMs) / 60_000);
  console.log(`[itad] 아직 안 물어본 스팀 본편 ${targets.length}건, 간격 ${gapMs}ms 면 약 ${minutes}분`);

  const started = Date.now();
  let found = 0, points = 0, failed = 0;
  for (let i = 0; i < targets.length; i += ITAD_LOOKUP_BATCH) {
    const chunk = targets.slice(i, i + ITAD_LOOKUP_BATCH);
    try {
      const r = await backfillItadChunk(db, chunk, { gapMs });
      found += r.found; points += r.points; failed += r.failed;
      await revalidateGameTags(r.changedSlugs).catch(() => undefined);
    } catch (e) {
      console.error(`[itad] 멈춤 (${i}~${i + chunk.length}): ${errorMessage(e)}`);
      return 1;
    }
    const sec = ((Date.now() - started) / 1000).toFixed(0);
    console.log(`[itad] ${Math.min(i + ITAD_LOOKUP_BATCH, targets.length)}/${targets.length} | 찾음 ${found} | 점 ${points} | 실패 ${failed} | ${sec}s`);
  }
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e: unknown) => {
    console.error(`[itad] 실패: ${errorMessage(e)}`);
    process.exit(1);
  });
