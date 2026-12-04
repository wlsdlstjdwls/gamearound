import { describe, expect, it } from "vitest";
import { MIN_FOUNDED_YEAR, plausibleFoundedDate } from "./founded";

const NOW = new Date("2026-12-04T00:00:00Z");

describe("plausibleFoundedDate", () => {
  it("보통 설립일은 그대로 둔다", () => {
    expect(plausibleFoundedDate("1889-09-23", NOW)).toBe("1889-09-23");
    expect(plausibleFoundedDate("2011-03-17", NOW)).toBe("2011-03-17");
  });
  it("0년, 너무 이른 해, 미래는 버린다", () => {
    // 2026-12-04 실측: IGDB 가 Northend Games 에 준 값. DB date 에 0년이 없어 UPDATE 가 깨졌다
    expect(plausibleFoundedDate("0000-12-31", NOW)).toBeNull();
    expect(plausibleFoundedDate(`${MIN_FOUNDED_YEAR - 1}-01-01`, NOW)).toBeNull();
    expect(plausibleFoundedDate("2027-01-01", NOW)).toBeNull();
  });
  it("기원전 꼴과 빈 값은 버린다", () => {
    expect(plausibleFoundedDate("-0500-01-01", NOW)).toBeNull();
    expect(plausibleFoundedDate(null, NOW)).toBeNull();
  });
});
