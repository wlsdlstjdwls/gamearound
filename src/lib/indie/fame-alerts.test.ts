import { describe, expect, it } from "vitest";
import { fameAlertPhase, fameAlertWhere, kstMonthStart } from "@/lib/indie/fame-alerts";

/** 한국 시각으로 그날 03시(일일 크론이 도는 때) */
const kst = (ymd: string) => new Date(`${ymd}T03:20:00+09:00`);

describe("이번 달 순위 알림 때", () => {
  it("월초 사흘은 시작 알림이다", () => {
    expect(fameAlertPhase(kst("2026-12-01"))).toBe("start");
    expect(fameAlertPhase(kst("2026-12-03"))).toBe("start");
    expect(fameAlertPhase(kst("2026-12-04"))).toBeNull();
  });

  it("확정 사흘 전부터 말일까지는 마감 임박이다", () => {
    expect(fameAlertPhase(kst("2026-12-28"))).toBeNull();
    expect(fameAlertPhase(kst("2026-12-29"))).toBe("closing");
    expect(fameAlertPhase(kst("2026-12-31"))).toBe("closing");
  });

  it("2월에도 두 구간이 겹치지 않는다", () => {
    expect(fameAlertPhase(kst("2027-02-03"))).toBe("start");
    expect(fameAlertPhase(kst("2027-02-25"))).toBeNull();
    expect(fameAlertPhase(kst("2027-02-26"))).toBe("closing");
  });

  it("UTC 로는 전날이어도 한국 날짜로 가른다", () => {
    // 2026-12-01 01:00 KST = 2026-11-30 16:00 UTC
    expect(fameAlertPhase(new Date("2026-11-30T16:00:00Z"))).toBe("start");
  });

  it("달의 시작은 한국 자정이다", () => {
    expect(kstMonthStart("2026-12").toISOString()).toBe("2026-11-30T15:00:00.000Z");
  });
});

describe("마감 임박 글의 지금 자리", () => {
  const base = { title: "빛의 조각", slug: "light", score: 40, monthLikes: 8, gapUp: null, needLikes: 0 };

  it("순위 안이면 몇 위인지와 한 계단 위까지", () => {
    expect(fameAlertWhere({ ...base, rank: 3, gapUp: 4 })).toBe("지금 3위예요. 2위까지 4점 남았어요");
  });

  it("1위면 자리를 지키라고 한다", () => {
    expect(fameAlertWhere({ ...base, rank: 1 })).toBe("지금 1위예요. 자리를 지켜 보세요");
  });

  it("찜 문턱 전이면 남은 찜을 말한다", () => {
    expect(fameAlertWhere({ ...base, rank: null, monthLikes: 2, needLikes: 3 })).toBe("이번 달 찜 2개. 3개를 더 받으면 순위에 올라요");
  });

  it("문턱은 넘었지만 순위 밖이면 10위까지 남은 점수", () => {
    expect(fameAlertWhere({ ...base, rank: null, gapUp: 7 })).toBe("10위까지 7점 남았어요");
  });
});
