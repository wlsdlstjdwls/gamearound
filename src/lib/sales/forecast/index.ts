// 할인 예측(기획서 v2.0 S-05). 화면은 이 결과를 그리기만 한다.
//
// 네 가지를 따로 말한다:
//   1. 지금 할인 중인가 — 진행 중인 할인이 있으면 그게 먼저다(2026-10-26: -92% 진행 중인 게임에 "다음 할인까지 약 1일" 을 띄웠다).
//      "다음" 은 진행 중 할인이 끝난 뒤를 기준으로 센다.
//   2. 다음 할인은 언제쯤인가
//      a. 스팀에서 실제로 파는 게임(스팀 행에 값이 있다)이면 스팀 세일 일정표(lib/sales/calendar). 스팀 행만 있고 값이 없는
//         게임(콜 오브 듀티처럼 스팀에서 안 파는 판)에 스팀 날짜를 붙이면 거짓이다.
//      b. 그 밖에는 그 게임이 이전 기록에서 할인을 시작한 간격(가격 스냅샷). 시작이 두 번 이상 보여야 간격이 생긴다.
//      둘 다 없으면 날짜를 말하지 않는다.
//   3. 이전 세일 최저가 — 본 값 가운데 가장 싼 값, 그때 할인율과 세일 이름.
//   4. 다음 세일 예상가 — 2026-12-16 사용자 확정 순서로 고른 할인율을 지금 정가에 곱한다.
//      a. 다음 세일이 이름 있는 스팀 세일이면 작년 같은 세일에서 받은 할인율
//      b. 아니면 가장 최근 할인의 할인율
//      c. 한 번도 할인한 적이 없으면 비슷한 정가대 스팀 게임의 첫 할인율(./peers, 셈은 sync/first-discount-peers)
//      전에는 기록 최저가를 그대로 예상가로 써서 3 과 늘 같은 숫자였다(사용자 "예상이랑 이전 세일하고 똑같은데?").
//      a, b 가 둘 다 있고 할인율이 다르면 둘 다 돌려준다(사용자 "예측이 여러 개 나와도 됨"). 화면은 첫째를 크게 쓴다.
// 맞히는 것이 아니라 이전 기록으로 본 값이라, 무엇으로 셈했는지(basis)를 함께 돌려준다. 사라, 기다려라는 말하지 않는다.
import { occurrenceIn, STEAM_SALES, upcomingSales } from "@/lib/sales/calendar";
import { nextByCycle, type PlatformHistory, type SaleEpisode } from "@/lib/sales/forecast/history";
import { peerFor, type PeerStats } from "@/lib/sales/forecast/peers";

export { MIN_CYCLE_DAYS, nextByCycle, summarizeHistory } from "@/lib/sales/forecast/history";
export type { HistoryPoint, PlatformHistory, SaleEpisode } from "@/lib/sales/forecast/history";
export { bandOf, PEER_MIN_COUNT, PEER_PRICE_BANDS, PEER_SETTING_KEY, parsePeerStats, peerFor, type PeerStats } from "@/lib/sales/forecast/peers";

const DAY_MS = 24 * 60 * 60 * 1000;

/** 바깥 기록의 출처 링크(Forecast.external 일 때 화면이 단다). 어댑터 상수(adapters/itad)와 같은 값 — 화면이 서버 모듈을 불러오지 않게 여기 둔다 */
export const ITAD_SITE_URL = "https://isthereanydeal.com";

/** 일정표가 주는 근거가 스팀에만 있다 — 스팀 행의 플랫폼 값 */
const CALENDAR_PLATFORM = "steam";

/** 지금 값 한 행(한국, 기준 통화). 게임 DTO 의 플랫폼 행에서 그대로 옮긴다 */
export type ForecastRow = {
  platform: string;
  currentPrice: number | null;
  listPrice: number | null;
  discountPct: number | null;
  discountEndsAt: string | null;
  discountName: string | null;
};

export type Forecast = {
  /** 지금 진행 중인 할인. daysLeft 는 끝나는 날을 스토어가 알려 줬을 때만 */
  running: { name: string | null; pct: number; daysLeft: number | null } | null;
  /** 오늘 살 수 있는 가장 싼 값. pct 는 진행 중 할인일 때만, list 는 줄 그은 정가 */
  current: { price: number; list: number | null; pct: number | null };
  /** 다음 할인. basis 가 cycle 이면 name 이 없고 cycleDays 가 붙는다. startsAt 은 예상 시작 시각(ISO) */
  next: { name: string | null; daysUntil: number; startsAt: string; basis: "confirmed" | "estimated" | "cycle"; cycleDays: number | null } | null;
  /** 이전 세일 최저가. saleName 은 그 값을 본 때가 스팀 세일 기간이면 그 이름 */
  lowest: { price: number; pct: number; at: string; saleName: string | null } | null;
  /**
   * 다음 세일 예상가들(앞이 먼저). 값 = 지금 정가 x (1 - pct).
   * same-sale 은 작년 같은 세일(saleName, year), recent 는 가장 최근 할인(at), peers 는 비슷한 게임 count 개의 첫 할인이다
   */
  estimates: Estimate[];
  /** 바깥에서 받은 기록(IsThereAnyDeal)을 셈에 썼다 — 화면이 출처를 밝힌다(이용 약관) */
  external: boolean;
};

export type Estimate =
  | { price: number; list: number; pct: number; basis: "same-sale"; saleName: string; year: number }
  | { price: number; list: number; pct: number; basis: "recent"; at: string }
  | { price: number; list: number; pct: number; basis: "peers"; count: number; days: number | null };

/**
 * 원화 값 끝자리. 스토어는 10원 단위로 판다(21,500원 x 75% = 16,125원이 아니라 16,120원으로 팔았다, 2026-12-16 실크송 실측).
 * 1원 단위로 적으면 같은 할인율의 이전 최저가와 몇 원 차이로 다른 값처럼 보인다
 */
export const PRICE_UNIT = 10;
const salePrice = (list: number, pct: number) => Math.floor((list * (1 - pct / 100)) / PRICE_UNIT) * PRICE_UNIT;

const daysBetween = (from: Date, to: Date) => Math.max(1, Math.ceil((to.getTime() - from.getTime()) / DAY_MS));

/** 그 시각이 든 스팀 세일 이름. 겨울 세일처럼 해를 넘기는 세일 때문에 한 해 앞까지 본다 */
export function steamSaleAt(at: string): string | null {
  const t = Date.parse(at);
  const year = new Date(t).getUTCFullYear();
  // 더는 열리지 않는 세일(설 세일)은 규칙이 만든 가짜 기간이라 이름을 붙이지 않는다
  for (const sale of STEAM_SALES.filter((s) => !s.inactiveReason)) {
    for (const y of [year, year - 1]) {
      const occ = occurrenceIn(sale, y);
      if (occ.startsAt.getTime() <= t && t < occ.endsAt.getTime()) return sale.name;
    }
  }
  return null;
}

/** 할인 한 번이 그 기간과 겹치나. 끝은 할인이 풀린 때(until), 모르면 마지막으로 본 점이다 */
const overlaps = (e: SaleEpisode, from: Date, to: Date) => Date.parse(e.first) < to.getTime() && Date.parse(e.until ?? e.last) > from.getTime();

/** 4-a: 다음 세일이 이름 있는 스팀 세일이면, 작년 그 세일 기간에 스팀에서 받은 가장 큰 할인율 */
function sameSaleRate(next: Forecast["next"], history: PlatformHistory[]): { pct: number; saleName: string; year: number } | null {
  if (!next?.name || next.basis === "cycle") return null;
  const sale = STEAM_SALES.find((s) => s.name === next.name);
  const steam = history.find((h) => h.platform === CALENDAR_PLATFORM);
  if (!sale || !steam) return null;
  const year = new Date(next.startsAt).getUTCFullYear() - 1;
  const occ = occurrenceIn(sale, year);
  const pct = Math.max(0, ...steam.sales.filter((e) => overlaps(e, occ.startsAt, occ.endsAt)).map((e) => e.pct));
  return pct > 0 ? { pct, saleName: sale.name, year } : null;
}

/** 4-b: 값을 파는 플랫폼들의 할인 가운데 가장 최근 것. 같은 스토어의 정가에만 곱한다 — 다른 스토어 할인율은 이 정가에 대해 말하지 않는다 */
function recentRate(priced: ForecastRow[], history: PlatformHistory[]): { platform: string; pct: number; at: string } | null {
  const candidates = priced
    .map((r) => {
      const last = history.find((h) => h.platform === r.platform)?.sales.at(-1);
      return last ? { platform: r.platform, pct: last.pct, at: last.last } : null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null)
    .sort((a, b) => b.at.localeCompare(a.at));
  return candidates[0] ?? null;
}

export function forecastDiscount(input: { rows: ForecastRow[]; history: PlatformHistory[]; now: Date; peers?: PeerStats[] }): Forecast | null {
  const { now } = input;
  const priced = input.rows.filter((r) => r.currentPrice !== null && r.currentPrice > 0);
  if (priced.length === 0) return null;
  const history = input.history.filter((h) => priced.some((r) => r.platform === h.platform));

  // 1. 진행 중 할인 — 할인 행 중 가장 싼 것. 끝나는 날이 지난 행은 수집이 아직 못 지운 것이라 진행 중으로 치지 않는다
  const live = (r: ForecastRow) => (r.discountPct ?? 0) > 0 && (!r.discountEndsAt || Date.parse(r.discountEndsAt) > now.getTime());
  const onSale = priced.filter(live).sort((a, b) => a.currentPrice! - b.currentPrice!)[0];
  const endsAt = onSale?.discountEndsAt ? new Date(onSale.discountEndsAt) : null;
  const running = onSale ? { name: onSale.discountName, pct: onSale.discountPct!, daysLeft: endsAt ? daysBetween(now, endsAt) : null } : null;
  const cheapest = [...priced].sort((a, b) => a.currentPrice! - b.currentPrice!)[0];
  const current = { price: cheapest.currentPrice!, list: cheapest.listPrice, pct: live(cheapest) ? cheapest.discountPct : null };

  // 2. 다음 할인 — 진행 중이면 그 할인이 끝난 뒤부터 센다(끝을 모르면 지금부터)
  const from = endsAt ?? now;
  let next: Forecast["next"] = null;
  if (priced.some((r) => r.platform === CALENDAR_PLATFORM)) {
    // 시작이 기준 뒤인 회차만. 지금 스팀 세일이 진행 중인데 이 게임이 할인하지 않으면 그 세일은 이 게임의 할인이 아니다
    const sale = upcomingSales(now).find((s) => s.startsAt.getTime() > from.getTime());
    if (sale) next = { name: sale.sale.name, daysUntil: daysBetween(now, sale.startsAt), startsAt: sale.startsAt.toISOString(), basis: sale.source, cycleDays: null };
  } else {
    const best = history
      .map((h) => nextByCycle(h.saleStarts, from))
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .sort((a, b) => a.at.getTime() - b.at.getTime())[0];
    if (best) next = { name: null, daysUntil: daysBetween(now, best.at), startsAt: best.at.toISOString(), basis: "cycle", cycleDays: best.cycleDays };
  }

  // 3. 이전 세일 최저가 — 할인 중에 본 값만(history 의 low). 스냅샷이 아직 못 담은 지금 할인가도 본 값이다
  const seen = [
    ...history.filter((h) => h.low).map((h) => ({ ...h.low!, platform: h.platform })),
    ...(onSale ? [{ price: onSale.currentPrice!, at: now.toISOString(), pct: onSale.discountPct!, platform: onSale.platform }] : []),
  ].sort((a, b) => a.price - b.price)[0];
  const lowest = seen
    ? { price: seen.price, pct: seen.pct, at: seen.at, saleName: seen.platform === CALENDAR_PLATFORM ? steamSaleAt(seen.at) : null }
    : null;

  // 4. 다음 세일 예상가 — 정가가 있는 행에만 곱한다. 같은 할인율은 한 번만 말한다
  const estimates: Estimate[] = [];
  const same = sameSaleRate(next, history);
  const steamList = priced.find((r) => r.platform === CALENDAR_PLATFORM)?.listPrice ?? null;
  if (same && steamList) {
    estimates.push({ price: salePrice(steamList, same.pct), list: steamList, pct: same.pct, basis: "same-sale", saleName: same.saleName, year: same.year });
  }
  const recent = recentRate(priced, history);
  const recentList = recent ? priced.find((r) => r.platform === recent.platform)?.listPrice ?? null : null;
  if (recent && recentList && !estimates.some((e) => e.pct === recent.pct)) {
    estimates.push({ price: salePrice(recentList, recent.pct), list: recentList, pct: recent.pct, basis: "recent", at: recent.at });
  }
  // 4-c. 이 게임의 할인 기록이 하나도 없을 때만. 제 기록이 있으면 남의 통계는 덜 맞는 말이다
  const neverSold = history.every((h) => h.sales.length === 0) && !onSale;
  const peer = neverSold && steamList && input.peers ? peerFor(input.peers, steamList) : null;
  if (peer && steamList) {
    estimates.push({ price: salePrice(steamList, peer.pct), list: steamList, pct: peer.pct, basis: "peers", count: peer.count, days: peer.days });
  }

  if (!running && !next && estimates.length === 0 && !lowest) return null;
  return { running, current, next, lowest, estimates, external: history.some((h) => h.external) };
}
