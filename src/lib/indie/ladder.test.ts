import { describe, expect, it } from "vitest";
import { daysToMonthConfirm, LADDER, LADDER_STEPS, ladderStepOf, rookieDaysLeft } from "@/lib/indie/ladder";

describe("성장 사다리", () => {
  it("표는 네 단계를 순서대로 든다", () => {
    expect(LADDER.map((s) => s.key)).toEqual([...LADDER_STEPS]);
  });

  it("높은 단계부터 고른다", () => {
    expect(ladderStepOf({ live: false, fameRank: 1, rookieRank: 1 })).toBe("entry");
    expect(ladderStepOf({ live: true, fameRank: 3, rookieRank: 1 })).toBe("fame");
    expect(ladderStepOf({ live: true, fameRank: null, rookieRank: 5 })).toBe("rookie");
    expect(ladderStepOf({ live: true, fameRank: null, rookieRank: null })).toBe("indie");
  });

  it("확정까지 남은 날은 한국 날짜로 센다", () => {
    expect(daysToMonthConfirm(new Date("2026-11-30T05:00:00Z"))).toBe(1); // KST 11-30
    expect(daysToMonthConfirm(new Date("2026-11-30T16:00:00Z"))).toBe(31); // KST 12-01 01:00
    expect(daysToMonthConfirm(new Date("2026-02-01T03:00:00Z"))).toBe(28);
  });

  it("슈퍼루키 기간이 끝나면 null", () => {
    expect(rookieDaysLeft(0)).toBe(30);
    expect(rookieDaysLeft(29)).toBe(1);
    expect(rookieDaysLeft(30)).toBeNull();
  });
});
