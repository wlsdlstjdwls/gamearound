// IsThereAnyDeal 어댑터 — 가져오기만 한다(스팀 앱 번호 -> ITAD 게임 번호, 게임 하나의 가격 변경 기록).
// DB 에 쓰는 일은 sync/ext-history 가 한다. 상수와 이 소스를 고른 이유는 ./constants.
import { z } from "zod";
import { AdapterError } from "@/server/adapters/types";
import { createHttpClient } from "@/server/adapters/http";
import {
  ITAD_API_BASE,
  ITAD_API_KEY_ENV,
  ITAD_COUNTRY,
  ITAD_HISTORY_SINCE,
  ITAD_STEAM_SHOP_ID,
} from "@/server/adapters/itad/constants";

export * from "@/server/adapters/itad/constants";

/** 받은 기록 한 점. 값은 원화 정수(amountInt) */
export type ItadPoint = { at: string; price: number; listPrice: number; cut: number };

function apiKey(): string {
  const key = process.env[ITAD_API_KEY_ENV]?.trim();
  if (!key) throw new AdapterError(`${ITAD_API_KEY_ENV} 가 없습니다`, SOURCE, false);
  return key;
}

/**
 * 오류의 소스는 steam 으로 둔다. 소스 이름(Source)은 DB 열거형(sync_logs, game_source_refs)과 묶여 있어 바깥 기록 하나 때문에
 * 열거형을 늘리지 않는다 — 이 어댑터가 받는 것은 스팀 가격 기록이고, 오류 글자 앞의 "IsThereAnyDeal" 이 어디서 났는지 말해 준다
 */
const SOURCE = "steam" as const;

const http = createHttpClient({
  source: SOURCE,
  label: "IsThereAnyDeal",
  // 429 는 한도 창이 지나야 풀린다 — 재시도 가치는 있지만 바로 다시 물으면 안 된다(백필이 쉬었다 간다)
  onStatus: (status, ctx) => (status === 401 || status === 403 ? new AdapterError(`IsThereAnyDeal 키 거절 ${status} (${ctx})`, SOURCE, false) : undefined),
});

const lookupSchema = z.record(z.string(), z.string().nullable());

/** 스팀 앱 번호들을 ITAD 게임 번호로. 없는 게임은 null 이다 */
export async function lookupSteamApps(appIds: string[]): Promise<Map<string, string | null>> {
  const url = `${ITAD_API_BASE}/lookup/id/shop/${ITAD_STEAM_SHOP_ID}/v1?key=${apiKey()}`;
  const body = await http.json(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(appIds.map((id) => `app/${id}`)),
    context: `lookup ${appIds.length}건`,
  });
  return parseLookup(body);
}

export function parseLookup(body: unknown): Map<string, string | null> {
  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) throw new AdapterError("IsThereAnyDeal lookup 응답 형식 변경", SOURCE, false);
  return new Map(Object.entries(parsed.data).map(([k, v]) => [k.replace(/^app\//, ""), v]));
}

const historySchema = z.array(
  z.object({
    timestamp: z.string(),
    shop: z.object({ id: z.number() }),
    deal: z.object({
      price: z.object({ amountInt: z.number(), currency: z.string() }),
      regular: z.object({ amountInt: z.number() }),
      cut: z.number(),
    }),
  }),
);

/** 게임 하나의 한국 스팀 가격 변경 기록 */
export async function fetchSteamHistory(itadId: string): Promise<ItadPoint[]> {
  const q = new URLSearchParams({ key: apiKey(), id: itadId, country: ITAD_COUNTRY, shops: String(ITAD_STEAM_SHOP_ID), since: ITAD_HISTORY_SINCE });
  const body = await http.json(`${ITAD_API_BASE}/games/history/v2?${q}`, { context: `history ${itadId}` });
  return parseHistory(body);
}

/** 원화가 아닌 점은 버린다 — 한국 값이 아닌 것이 섞여 오면 예상가가 엉뚱한 숫자가 된다(lib/currency: 환산하지 않는다) */
export function parseHistory(body: unknown): ItadPoint[] {
  const parsed = historySchema.safeParse(body);
  if (!parsed.success) throw new AdapterError("IsThereAnyDeal history 응답 형식 변경", SOURCE, false);
  return parsed.data
    .filter((p) => p.shop.id === ITAD_STEAM_SHOP_ID && p.deal.price.currency === "KRW")
    .map((p) => ({ at: new Date(p.timestamp).toISOString(), price: p.deal.price.amountInt, listPrice: p.deal.regular.amountInt, cut: p.deal.cut }));
}
