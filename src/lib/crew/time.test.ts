import { describe, expect, it } from "vitest";
import { crewDay, nextKstMidnight } from "@/lib/crew/time";

describe("한국 자정", () => {
  it("한국 오후면 그날 자정(UTC 15시)", () => {
    const now = Date.UTC(2026, 11, 11, 6, 0); // 한국 15시
    expect(crewDay(now)).toBe("2026-12-11");
    expect(nextKstMidnight(now).toISOString()).toBe("2026-12-11T15:00:00.000Z");
  });
  it("UTC 로는 전날이어도 한국 새벽이면 한국 날짜를 따른다", () => {
    const now = Date.UTC(2026, 11, 11, 16, 30); // 한국 12일 01:30
    expect(crewDay(now)).toBe("2026-12-12");
    expect(nextKstMidnight(now).toISOString()).toBe("2026-12-12T15:00:00.000Z");
  });
});
