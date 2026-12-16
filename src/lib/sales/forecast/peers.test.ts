import { describe, expect, it } from "vitest";
import { bandOf, parsePeerStats, PEER_MIN_COUNT, peerFor } from "@/lib/sales/forecast/peers";

describe("peers", () => {
  it("정가를 정가대 칸으로 나눈다", () => {
    expect(bandOf(9_900)).toBe(0);
    expect(bandOf(10_000)).toBe(1);
    expect(bandOf(32_000)).toBe(2);
    expect(bandOf(64_800)).toBe(3);
  });

  it("표본이 모자란 칸은 말하지 않는다", () => {
    const stats = [{ band: 3, pct: 20, days: 56, count: PEER_MIN_COUNT - 1 }];
    expect(peerFor(stats, 64_800)).toBeNull();
    expect(peerFor([{ ...stats[0], count: PEER_MIN_COUNT }], 64_800)?.pct).toBe(20);
  });

  it("담긴 값의 모양이 틀리면 빈 목록이다", () => {
    expect(parsePeerStats(null)).toEqual([]);
    expect(parsePeerStats({ stats: [{ band: "x" }] })).toEqual([]);
    expect(parsePeerStats({ stats: [{ band: 0, pct: 25, days: null, count: 30 }], at: "2026-12-16" })).toHaveLength(1);
  });
});
