// 비슷한 게임의 첫 할인 통계(lib/sales/forecast/peers)를 하루 한 번 셈해 site_settings 에 담는다.
// 한 번도 할인하지 않은 게임의 예상가에 쓴다(services/settings 의 getFirstDiscountPeers 가 읽는다).
//
// 왜 미리 셈해 두나: 스팀 본편 만여 건의 기록을 훑어 로컬에서 5.7초 걸렸다(2026-12-16 실측). 상세 화면이 캐시가 빈 첫 요청에서
// 그만큼 기다리면 안 된다. 하루 크론(api/cron/daily)이 셈하고 화면은 한 줄만 읽는다.
//
// 무엇을 세나: 한국 스팀 본편마다 출시 뒤 처음 본 할인의 할인율과 출시에서 그날까지 걸린 날.
// - 출시 할인(LAUNCH_WINDOW_DAYS 안)은 뺀다. 처음 셀 때 중앙값이 출시 1.7일, -15~20% 였다 — 스팀 출시 할인이다.
//   이 통계를 쓰는 게임은 이미 나왔고 출시 할인 없이 지나온 게임이라, 출시 할인은 그 게임의 다음 할인과 상관이 없다.
// - 출시 무렵부터 기록이 있는 게임만 센다(처음 본 점이 출시 COVERED_WITHIN_DAYS 안). 그 뒤부터 본 게임은 첫 할인을 놓쳤을 수 있다.
// - 아직 할인하지 않은 게임은 날 수에 넣지 못한다(언제 할지 모른다). 날 수는 "첫 할인을 한 게임 기준" 이다.
// 기록은 우리 스냅샷과 바깥 기록(ext_price_points)을 함께 본다.
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { HOME_REGION, siteSettings } from "@/server/db/schema";
import { createdBy, updatedBy } from "@/server/db/audit";
import { DISPLAY_CURRENCY as BASE_CURRENCY } from "@/lib/currency";
import { PEER_PRICE_BANDS, PEER_SETTING_KEY, type PeerStats } from "@/lib/sales/forecast";

/** 출시 할인으로 보는 기간(일). 스팀 출시 할인은 보통 1~2주다 */
const LAUNCH_WINDOW_DAYS = 14;
/** 처음 본 점이 출시에서 이만큼 안이면 출시 무렵부터 봤다고 친다(수집이 새 게임을 찾아 붙이기까지의 여유) */
const COVERED_WITHIN_DAYS = 14;
/** 바깥 기록의 한국 값이 시작되는 무렵(adapters/itad/constants 의 실측). 그 앞에 나온 게임은 어차피 덮이지 않아 훑지 않는다 */
const OBSERVED_SINCE = "2024-11-01";

export async function computeFirstDiscountPeers(): Promise<PeerStats[]> {
  const [b0, b1, b2] = PEER_PRICE_BANDS;
  const res = await getDb().execute(sql`
    with steam as (
      select gp.id, gp.list_price lp, gp.release_date::timestamptz rd
      from game_platforms gp join games g on g.id = gp.game_id
      where gp.platform = 'steam' and gp.region = ${HOME_REGION} and gp.currency = ${BASE_CURRENCY}
        and gp.list_price > 0 and gp.release_date >= ${OBSERVED_SINCE} and gp.release_date <= now() and g.content_type = 'game'
    ), firsts as (
      select s.lp, s.rd, fs.t ft, fs.pct fpct,
        least(
          (select min(captured_at) from ext_price_points e where e.game_platform_id = s.id),
          (select min(captured_at) from price_snapshots p where p.game_platform_id = s.id)
        ) seen
      from steam s
      join lateral (
        select t, pct from (
          select captured_at t, discount_pct pct from ext_price_points
          where game_platform_id = s.id and discount_pct > 0 and captured_at >= s.rd + make_interval(days => ${LAUNCH_WINDOW_DAYS})
          union all
          select captured_at, discount_pct from price_snapshots
          where game_platform_id = s.id and discount_pct > 0 and captured_at >= s.rd + make_interval(days => ${LAUNCH_WINDOW_DAYS})
        ) x order by t limit 1
      ) fs on true
    )
    select case when lp < ${b0} then 0 when lp < ${b1} then 1 when lp < ${b2} then 2 else 3 end as band,
      percentile_cont(0.5) within group (order by fpct) as pct,
      percentile_cont(0.5) within group (order by extract(epoch from ft - rd) / 86400) as days,
      count(*) as n
    from firsts
    where seen <= rd + make_interval(days => ${COVERED_WITHIN_DAYS})
    group by 1`);
  const rows = (res.rows ?? res) as { band: number | string; pct: number | string; days: number | string | null; n: number | string }[];
  return rows
    .map((r) => ({ band: Number(r.band), pct: Math.round(Number(r.pct)), days: r.days === null ? null : Math.round(Number(r.days)), count: Number(r.n) }))
    .sort((a, b) => a.band - b.band);
}

/** 셈해서 담는다. 돌려주는 값은 담은 칸 수(크론 결과에 남는다) */
export async function refreshFirstDiscountPeers(): Promise<number> {
  const stats = await computeFirstDiscountPeers();
  const value = { stats, at: new Date().toISOString() };
  await getDb()
    .insert(siteSettings)
    .values({ key: PEER_SETTING_KEY, value, ...createdBy("system") })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, ...updatedBy("system") } });
  return stats.length;
}
