// 세일 팩 지급(기획서 4장). 찜한 게임에 가격 알림(price_drop)이 알림함에 쌓일 때 게임마다 1개, 하루 3개까지.
// sync(크론)에서 부르는 길이라 세션, 쿠키를 읽지 않는다(sync/dispatch-* 머리 주석과 같은 사정).
// 상한 확인과 지급을 한 질의로 한다 — 같은 회원에게 알림이 한꺼번에 여럿 와도 세 개를 넘지 않게.
// 실패해도 알림 발송을 막지 않는다. 팩은 덤이고 알림이 본업이다.

import { sql } from "drizzle-orm";
import { CREW_PACK_TTL_MS, CREW_SALE_DAILY_CAP } from "@/lib/crew/constants";
import { crewDay, saleGrantKey } from "@/lib/crew/time";
import { getDb } from "@/server/db/client";

export async function grantSalePack(userId: string, gameId: string, now: number, source: string): Promise<boolean> {
  const day = crewDay(now);
  const key = saleGrantKey(gameId, day);
  const expires = new Date(now + CREW_PACK_TTL_MS);
  try {
    const res = await getDb().execute(sql`
      insert into crew_packs (user_id, kind, grant_key, expires_at, created_source, updated_source)
      select ${userId}, 'sale', ${key}, ${expires}, ${source}, ${source}
      where (select count(*) from crew_packs where user_id = ${userId} and kind = 'sale' and grant_key like ${`sale:%:${day}`}) < ${CREW_SALE_DAILY_CAP}
      on conflict do nothing
      returning id`);
    return res.rows.length > 0;
  } catch (e) {
    console.error("[crew] 세일 팩 지급 실패", e);
    return false;
  }
}
