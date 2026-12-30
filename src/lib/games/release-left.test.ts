import { describe, expect, it } from "vitest";
import { daysUntil, releaseLeftText } from "@/lib/games/release-left";

const TODAY = "2026-12-30";

describe("releaseLeftText", () => {
  it("오늘과 지난 날은 오늘 출시, 하루 뒤는 내일", () => {
    expect(releaseLeftText("2026-12-30", TODAY)).toBe("오늘 출시");
    expect(releaseLeftText("2026-12-29", TODAY)).toBe("오늘 출시");
    expect(releaseLeftText("2026-12-31", TODAY)).toBe("내일");
  });

  it("2주까지는 날로 적는다(해를 넘겨도)", () => {
    expect(releaseLeftText("2027-01-04", TODAY)).toBe("5일 뒤");
    expect(releaseLeftText("2027-01-13", TODAY)).toBe("14일 뒤");
  });

  it("8주까지는 주로, 그 뒤는 달로 적는다", () => {
    expect(releaseLeftText("2027-01-14", TODAY)).toBe("2주 뒤");
    expect(releaseLeftText("2027-01-28", TODAY)).toBe("4주 뒤");
    expect(releaseLeftText("2027-02-24", TODAY)).toBe("8주 뒤");
    expect(releaseLeftText("2027-02-25", TODAY)).toBe("약 2개월 뒤");
    expect(releaseLeftText("2027-11-29", TODAY)).toBe("약 11개월 뒤");
  });

  it("날 수는 날짜 열쇠로 센다", () => {
    expect(daysUntil("2027-01-04", TODAY)).toBe(5);
    expect(daysUntil("2026-12-25", TODAY)).toBe(-5);
  });
});
