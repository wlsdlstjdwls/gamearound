// 가격 스냅샷을 플랫폼 하나의 할인 기록 요약으로 접는다. 판단(진행 중, 다음은 언제, 얼마쯤)은 forecast/index 가 한다.
//
// 2026-12-16 할인 한 번(시작부터 끝까지)을 sales 로 따로 남긴다. 예상가를 "기록 최저가" 하나로 말하던 때는
// 이전 세일 최저가와 다음 세일 예상가가 늘 같은 숫자였다(사용자 "예상이랑 이전 세일하고 똑같은데?").
// 할인 한 번마다 할인율이 있어야 "작년 같은 세일의 할인율", "가장 최근 세일의 할인율" 을 고를 수 있다.

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 할인이 다시 시작했다고 보는 최소 간격(일).
 * 스토어 행사는 1~2주 간다(스팀 계절 세일 7~18일, PlayStation 정기 할인 2주). 그보다 짧은 간격의 "재시작" 은
 * 같은 행사를 수집이 한 번 놓쳤다(할인율 0 으로 읽었다) 다시 본 것이라 새 주기로 세지 않는다.
 */
export const MIN_CYCLE_DAYS = 14;

/** 한 플랫폼의 가격 스냅샷 한 점 */
export type HistoryPoint = { t: string; price: number; discountPct: number; external?: boolean };

/**
 * 할인 한 번. first 는 할인으로 본 첫 점, last 는 마지막 점, until 은 할인이 아닌 값을 처음 다시 본 때다(아직 할인 중이면 null).
 * until 이 따로 있는 이유: 바깥 기록(IsThereAnyDeal)은 값이 바뀐 순간만 남겨 할인 한 번이 점 하나다 — first 와 last 가 같아
 * 12-04 에 시작해 이듬해 1-05 에 끝난 할인이 그 사이의 겨울 세일과 겹친다는 것을 last 로는 알 수 없다.
 * started 는 할인이 아닌 점 뒤에 시작을 본 경우만 참이다 — 첫 스냅샷부터 할인 중이면 언제 시작했는지 모른다
 */
export type SaleEpisode = { first: string; last: string; until: string | null; started: boolean; pct: number };

/** 한 플랫폼의 할인 기록 요약(스냅샷에서 뽑는다, summarizeHistory) */
export type PlatformHistory = {
  platform: string;
  /**
   * 할인 중에 본 가장 싼 값과 그때, 그때 할인율. 0원(무료 배포)은 세지 않는다.
   * 정가 그대로인 점은 세지 않는다 — 정가가 내려간 게임의 새 정가는 "이전 세일 최저가" 가 아니다
   */
  low: { price: number; at: string; pct: number } | null;
  /** 본 적 있는 가장 큰 할인율(0~100) */
  maxDiscountPct: number;
  /** 할인이 시작된 것을 본 시각들(오래된 순). 첫 스냅샷부터 할인 중이면 시작을 모르니 넣지 않는다 */
  saleStarts: string[];
  /** 할인 한 번씩(오래된 순) */
  sales: SaleEpisode[];
  /** 바깥 기록(IsThereAnyDeal)이 한 점이라도 섞였다. 화면이 출처를 밝힌다 */
  external: boolean;
};

/** 스냅샷 몇 점을 한 플랫폼의 할인 기록 요약으로 접는다. 순서가 섞여 와도 된다 */
export function summarizeHistory(platform: string, points: HistoryPoint[]): PlatformHistory {
  const sorted = [...points].sort((a, b) => a.t.localeCompare(b.t));
  let low: PlatformHistory["low"] = null;
  let maxDiscountPct = 0;
  const saleStarts: string[] = [];
  const sales: SaleEpisode[] = [];
  let open: SaleEpisode | null = null;
  let closedAt: string | null = null;
  let prevOnSale: boolean | null = null;
  for (const p of sorted) {
    if (p.price > 0 && p.discountPct > 0 && (low === null || p.price < low.price)) low = { price: p.price, at: p.t, pct: p.discountPct };
    if (p.discountPct > maxDiscountPct) maxDiscountPct = p.discountPct;
    const onSale = p.discountPct > 0;
    if (onSale && prevOnSale === false) {
      const last = saleStarts.at(-1);
      if (!last || Date.parse(p.t) - Date.parse(last) >= MIN_CYCLE_DAYS * DAY_MS) saleStarts.push(p.t);
    }
    if (onSale) {
      const prev = sales.at(-1);
      // 끝난 지 짧게 다시 보이면 같은 행사다(위 MIN_CYCLE_DAYS 와 같은 이유) — 새 할인으로 세지 않고 이어 붙인다
      if (!open && prev && closedAt && Date.parse(p.t) - Date.parse(closedAt) < MIN_CYCLE_DAYS * DAY_MS) {
        open = prev;
        open.until = null;
      }
      if (!open) {
        open = { first: p.t, last: p.t, until: null, started: prevOnSale === false, pct: p.discountPct };
        sales.push(open);
      }
      open.last = p.t;
      open.pct = Math.max(open.pct, p.discountPct);
    } else if (open) {
      closedAt = p.t;
      open.until = p.t;
      open = null;
    }
    prevOnSale = onSale;
  }
  return { platform, low, maxDiscountPct, saleStarts, sales, external: points.some((p) => p.external === true) };
}

/**
 * 지난 시작 간격으로 다음 시작을 민다. 간격은 평균이다 — 기록이 짧아(2026-09 부터) 더 정교한 추정은 근거가 못 된다.
 * 기준 시각(from) 뒤의 첫 회차를 돌려준다. 시작이 둘 미만이면 null.
 */
export function nextByCycle(saleStarts: string[], from: Date): { at: Date; cycleDays: number } | null {
  if (saleStarts.length < 2) return null;
  const times = saleStarts.map((s) => Date.parse(s));
  const interval = (times[times.length - 1] - times[0]) / (times.length - 1);
  if (interval < MIN_CYCLE_DAYS * DAY_MS) return null;
  let at = times[times.length - 1] + interval;
  while (at <= from.getTime()) at += interval;
  return { at: new Date(at), cycleDays: Math.round(interval / DAY_MS) };
}
