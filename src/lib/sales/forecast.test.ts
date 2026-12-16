import { describe, expect, it } from "vitest";
import { occurrenceIn, STEAM_SALES } from "@/lib/sales/calendar";
import { forecastDiscount, nextByCycle, steamSaleAt, summarizeHistory, type ForecastRow } from "@/lib/sales/forecast";

const now = new Date("2026-10-26T00:00:00Z");
const row = (over: Partial<ForecastRow>): ForecastRow => ({
  platform: "steam",
  currentPrice: 30_000,
  listPrice: 30_000,
  discountPct: 0,
  discountEndsAt: null,
  discountName: null,
  ...over,
});
const halloween = STEAM_SALES.find((s) => s.key === "halloween")!;
const iso = (d: Date, plusDays = 0) => new Date(d.getTime() + plusDays * 86_400_000).toISOString();

describe("summarizeHistory", () => {
  it("할인 중 최저가, 최대 할인율, 할인 시작, 할인 한 번씩을 뽑는다", () => {
    const h = summarizeHistory("ps5", [
      { t: "2026-07-01T00:00:00Z", price: 50_000, discountPct: 0 },
      { t: "2026-07-10T00:00:00Z", price: 25_000, discountPct: 50 },
      { t: "2026-07-20T00:00:00Z", price: 50_000, discountPct: 0 },
      { t: "2026-09-10T00:00:00Z", price: 30_000, discountPct: 40 },
    ]);
    expect(h.low).toEqual({ price: 25_000, at: "2026-07-10T00:00:00Z", pct: 50 });
    expect(h.maxDiscountPct).toBe(50);
    expect(h.saleStarts).toEqual(["2026-07-10T00:00:00Z", "2026-09-10T00:00:00Z"]);
    expect(h.sales).toEqual([
      { first: "2026-07-10T00:00:00Z", last: "2026-07-10T00:00:00Z", until: "2026-07-20T00:00:00Z", started: true, pct: 50 },
      { first: "2026-09-10T00:00:00Z", last: "2026-09-10T00:00:00Z", until: null, started: true, pct: 40 },
    ]);
  });

  it("첫 점부터 할인 중이면 시작을 모르니 세지 않는다", () => {
    const h = summarizeHistory("ps5", [{ t: "2026-07-01T00:00:00Z", price: 20_000, discountPct: 60 }]);
    expect(h.saleStarts).toEqual([]);
    expect(h.sales[0].started).toBe(false);
  });

  it("짧은 간격의 재시작은 같은 행사로 본다", () => {
    const h = summarizeHistory("ps5", [
      { t: "2026-07-01T00:00:00Z", price: 50_000, discountPct: 0 },
      { t: "2026-07-02T00:00:00Z", price: 25_000, discountPct: 50 },
      { t: "2026-07-03T00:00:00Z", price: 50_000, discountPct: 0 },
      { t: "2026-07-04T00:00:00Z", price: 20_000, discountPct: 60 },
    ]);
    expect(h.saleStarts).toEqual(["2026-07-02T00:00:00Z"]);
    expect(h.sales).toEqual([{ first: "2026-07-02T00:00:00Z", last: "2026-07-04T00:00:00Z", until: null, started: true, pct: 60 }]);
  });

  it("0원과 정가 그대로인 값은 세일 최저가로 치지 않는다", () => {
    expect(summarizeHistory("epic", [{ t: "2026-07-01T00:00:00Z", price: 0, discountPct: 100 }]).low).toBeNull();
    // 정가가 내려간 게임의 새 정가는 세일 값이 아니다
    expect(summarizeHistory("ps5", [{ t: "2026-07-01T00:00:00Z", price: 10_000, discountPct: 0 }]).low).toBeNull();
  });
});

describe("nextByCycle", () => {
  it("평균 간격으로 기준 뒤 첫 회차를 민다", () => {
    const c = nextByCycle(["2026-06-01T00:00:00Z", "2026-07-01T00:00:00Z", "2026-07-31T00:00:00Z"], now);
    expect(c?.cycleDays).toBe(30);
    expect(c?.at.toISOString()).toBe("2026-10-29T00:00:00.000Z");
  });

  it("시작이 하나면 간격이 없다", () => {
    expect(nextByCycle(["2026-06-01T00:00:00Z"], now)).toBeNull();
  });
});

describe("steamSaleAt", () => {
  it("스팀 세일 기간 안의 시각에 그 세일 이름을 붙인다", () => {
    expect(steamSaleAt("2025-12-25T00:00:00Z")).toBe("겨울 세일");
    // 해를 넘긴 겨울 세일
    expect(steamSaleAt("2026-01-02T00:00:00Z")).toBe("겨울 세일");
    expect(steamSaleAt("2025-08-15T00:00:00Z")).toBeNull();
  });

  it("더는 열리지 않는 세일 이름은 붙이지 않는다", () => {
    expect(steamSaleAt("2026-02-07T00:00:00Z")).toBeNull();
  });
});

describe("forecastDiscount", () => {
  it("할인 중이면 진행 중 할인과 지금 값을 말하고, 다음 할인은 그 할인이 끝난 뒤로 센다", () => {
    const f = forecastDiscount({
      rows: [row({ currentPrice: 1_880, listPrice: 23_500, discountPct: 92, discountEndsAt: "2026-11-05T18:00:00Z", discountName: "특별 할인" })],
      history: [],
      now,
    });
    expect(f?.running).toEqual({ name: "특별 할인", pct: 92, daysLeft: 11 });
    expect(f?.current).toEqual({ price: 1_880, list: 23_500, pct: 92 });
    // 10-26 시작 할로윈 세일이 아니라, 11-05 뒤에 시작하는 회차여야 한다
    expect(f?.next?.daysUntil).toBeGreaterThan(11);
    // 스냅샷이 아직 못 담은 지금 할인가도 본 값이다
    expect(f?.lowest).toMatchObject({ price: 1_880, pct: 92 });
  });

  it("다음 세일이 스팀 세일이면 작년 같은 세일의 할인율로 예상가를 셈한다", () => {
    const last = occurrenceIn(halloween, 2025);
    const history = [
      summarizeHistory("steam", [
        { t: iso(last.startsAt, -3), price: 30_000, discountPct: 0 },
        { t: iso(last.startsAt, 1), price: 12_000, discountPct: 60 },
        { t: iso(last.endsAt, 1), price: 30_000, discountPct: 0 },
        // 더 최근 할인(-20%)이 있어도 같은 세일이 먼저다
        { t: "2026-08-01T00:00:00Z", price: 24_000, discountPct: 20 },
        { t: "2026-08-20T00:00:00Z", price: 30_000, discountPct: 0 },
      ]),
    ];
    const f = forecastDiscount({ rows: [row({})], history, now });
    expect(f?.next?.name).toBe("할로윈 세일");
    // 작년 같은 세일이 먼저, 할인율이 다른 최근 세일도 함께(사용자 "예측이 여러 개 나와도 됨")
    expect(f?.estimates).toEqual([
      { price: 12_000, list: 30_000, pct: 60, basis: "same-sale", saleName: "할로윈 세일", year: 2025 },
      { price: 24_000, list: 30_000, pct: 20, basis: "recent", at: "2026-08-01T00:00:00Z" },
    ]);
    expect(f?.lowest).toMatchObject({ price: 12_000, pct: 60, saleName: "할로윈 세일" });
  });

  it("세일 앞에 시작해 세일 뒤에 끝난 할인도 그 세일의 할인으로 본다(바깥 기록은 바뀐 순간만 남는다)", () => {
    const last = occurrenceIn(halloween, 2025);
    const history = [
      summarizeHistory("steam", [
        { t: iso(last.startsAt, -20), price: 30_000, discountPct: 0, external: true },
        { t: iso(last.startsAt, -10), price: 22_500, discountPct: 25, external: true },
        { t: iso(last.endsAt, 10), price: 30_000, discountPct: 0, external: true },
      ]),
    ];
    const f = forecastDiscount({ rows: [row({})], history, now });
    expect(f?.estimates[0]).toMatchObject({ basis: "same-sale", pct: 25 });
  });

  it("같은 세일 기록이 없으면 가장 최근 할인율로 셈한다 — 이전 최저가와 다른 값이다", () => {
    const f = forecastDiscount({
      rows: [row({ platform: "ps5", currentPrice: 60_000, listPrice: 60_000 })],
      history: [
        summarizeHistory("ps5", [
          { t: "2026-06-01T00:00:00Z", price: 60_000, discountPct: 0 },
          { t: "2026-06-10T00:00:00Z", price: 30_000, discountPct: 50 },
          { t: "2026-06-25T00:00:00Z", price: 60_000, discountPct: 0 },
          { t: "2026-08-10T00:00:00Z", price: 36_000, discountPct: 40 },
          { t: "2026-08-25T00:00:00Z", price: 60_000, discountPct: 0 },
        ]),
      ],
      now,
    });
    expect(f?.next).toMatchObject({ name: null, basis: "cycle", cycleDays: 61 });
    expect(f?.lowest).toEqual({ price: 30_000, pct: 50, at: "2026-06-10T00:00:00Z", saleName: null });
    expect(f?.estimates).toEqual([{ price: 36_000, list: 60_000, pct: 40, basis: "recent", at: "2026-08-10T00:00:00Z" }]);
  });

  it("예상가는 스토어처럼 10원 단위로 내린다", () => {
    const f = forecastDiscount({
      rows: [row({ platform: "ps5", currentPrice: 21_500, listPrice: 21_500 })],
      history: [summarizeHistory("ps5", [{ t: "2026-09-01T00:00:00Z", price: 16_120, discountPct: 25 }])],
      now,
    });
    expect(f?.estimates[0]?.price).toBe(16_120);
  });

  it("할인한 적이 없고 비슷한 게임 통계도 없으면 예상가와 이전 최저가를 말하지 않는다", () => {
    const f = forecastDiscount({ rows: [row({})], history: [], now });
    expect(f?.running).toBeNull();
    expect(f?.next?.basis).not.toBe("cycle");
    expect(f?.lowest).toBeNull();
    expect(f?.estimates).toEqual([]);
    expect(f?.current).toEqual({ price: 30_000, list: 30_000, pct: null });
  });

  it("할인한 적이 없으면 같은 정가대 비슷한 게임의 첫 할인율로 셈한다", () => {
    const peers = [
      { band: 1, pct: 21, days: 47, count: 221 },
      { band: 2, pct: 25, days: 45, count: 109 },
    ];
    const f = forecastDiscount({ rows: [row({})], history: [], now, peers });
    expect(f?.estimates).toEqual([{ price: 22_500, list: 30_000, pct: 25, basis: "peers", count: 109, days: 45 }]);
  });

  it("제 할인 기록이 있으면 비슷한 게임 통계는 쓰지 않는다", () => {
    const peers = [{ band: 2, pct: 25, days: 45, count: 109 }];
    const history = [summarizeHistory("steam", [{ t: "2026-08-01T00:00:00Z", price: 21_000, discountPct: 30 }])];
    const f = forecastDiscount({ rows: [row({})], history, now, peers });
    expect(f?.estimates.map((e) => e.basis)).toEqual(["recent"]);
  });

  it("바깥 기록이 섞였으면 external 로 알린다", () => {
    const history = [summarizeHistory("steam", [{ t: "2025-08-01T00:00:00Z", price: 21_000, discountPct: 30, external: true }])];
    expect(forecastDiscount({ rows: [row({})], history, now })?.external).toBe(true);
    expect(forecastDiscount({ rows: [row({})], history: [], now })?.external).toBe(false);
  });

  it("다른 스토어의 할인 기록은 쓰지 않는다", () => {
    const f = forecastDiscount({
      rows: [row({ platform: "ps5", currentPrice: 40_000, listPrice: 40_000 })],
      history: [summarizeHistory("xbox", [{ t: "2026-09-01T00:00:00Z", price: 20_000, discountPct: 50 }])],
      now,
    });
    expect(f).toBeNull();
  });

  it("스팀 행에 값이 없으면 스팀 일정을 붙이지 않는다", () => {
    const f = forecastDiscount({
      rows: [row({ platform: "steam", currentPrice: null, listPrice: null }), row({ platform: "ps5", currentPrice: 88_900, listPrice: 88_900 })],
      history: [summarizeHistory("ps5", [{ t: "2026-10-20T00:00:00Z", price: 88_900, discountPct: 0 }])],
      now,
    });
    expect(f).toBeNull();
  });

  it("끝난 날이 지난 할인 행은 진행 중으로 치지 않는다", () => {
    const f = forecastDiscount({ rows: [row({ currentPrice: 15_000, discountPct: 50, discountEndsAt: "2026-10-20T00:00:00Z" })], history: [], now });
    expect(f?.running).toBeNull();
    expect(f?.current.pct).toBeNull();
  });
});
