import { describe, expect, it } from "vitest";
import { CREW_CARDS } from "@/lib/crew/catalog";
import { applyResult, drawPack, drawPick, pickCandidates, settle, type Owned, type Rng } from "@/lib/crew/draw";

/** 정해 둔 값을 차례로 내는 난수 */
const seq = (...vals: number[]): Rng => { let i = 0; return () => vals[i++ % vals.length]; };
/** 재현 가능한 의사 난수(mulberry32) — 분포 확인용 */
const seeded = (seed: number): Rng => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const none: Owned = new Map();

describe("settle", () => {
  it("처음 얻는 일반, 레어", () => {
    expect(settle(none, "human.warrior", false)).toMatchObject({ outcome: "new", stars: 0 });
    expect(settle(none, "human.warrior", true)).toMatchObject({ outcome: "newRare", stars: 0 });
  });
  it("중복 일반은 별 1, 가진 일반의 레어는 올리기, 가진 레어는 별 3", () => {
    const normal: Owned = new Map([["human.warrior", { rare: false }]]);
    const rare: Owned = new Map([["human.warrior", { rare: true }]]);
    expect(settle(normal, "human.warrior", false)).toMatchObject({ outcome: "dupe", stars: 1 });
    expect(settle(normal, "human.warrior", true)).toMatchObject({ outcome: "upgrade", stars: 0 });
    expect(settle(rare, "human.warrior", true)).toMatchObject({ outcome: "rareDupe", stars: 3 });
    expect(settle(rare, "human.warrior", false)).toMatchObject({ outcome: "dupe", stars: 1 });
  });
});

describe("drawPack", () => {
  it("난수 0 이면 첫 카드, 레어 문턱 아래면 레어", () => {
    expect(drawPack(none, null, seq(0, 0.05))).toMatchObject({ code: "human.warrior", rare: true });
    expect(drawPack(none, null, seq(0, 0.5))).toMatchObject({ code: "human.warrior", rare: false });
  });
  it("난수가 1 에 붙어도 목록 밖으로 나가지 않는다", () => {
    expect(drawPack(none, null, seq(0.9999999, 0.5)).code).toBe("mushroom.pixelArtisan");
  });
  it("세일 팩은 절반이 세일 계열이다", () => {
    expect(drawPack(none, "sale", seq(0.1, 0, 0.5)).code).toBe("human.saleHunter");
    const rng = seeded(7);
    let sale = 0, rare = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const r = drawPack(none, "sale", rng);
      if (CREW_CARDS.find((c) => c.code === r.code)!.family === "sale") sale++;
      if (r.rare) rare++;
    }
    // 절반 + 나머지 절반의 1/4 = 62.5%, 레어 10%
    expect(sale / n).toBeGreaterThan(0.6);
    expect(sale / n).toBeLessThan(0.65);
    expect(rare / n).toBeGreaterThan(0.09);
    expect(rare / n).toBeLessThan(0.11);
  });
});

describe("고르는 팩", () => {
  it("고른 종족, 계열 안에서 아직 없는 카드만 나온다", () => {
    const owned: Owned = new Map([["cat.saleHunter", { rare: false }], ["cat.wishCollector", { rare: false }]]);
    expect(pickCandidates(owned, "cat", "sale").map((c) => c.code)).toEqual(["cat.bundleHunter", "cat.priceJudge"]);
    expect(drawPick(owned, "cat", "sale", seq(0.9, 0.5))).toMatchObject({ code: "cat.priceJudge", outcome: "new" });
  });
  it("다 모았으면 null", () => {
    const owned: Owned = new Map(["saleHunter", "wishCollector", "bundleHunter", "priceJudge"].map((k) => [`cat.${k}`, { rare: false }]));
    expect(drawPick(owned, "cat", "sale", seq(0))).toBeNull();
  });
});

describe("applyResult", () => {
  it("여러 장을 열 때 앞 장이 뒷 장의 중복 판정에 들어간다", () => {
    const a = applyResult(none, settle(none, "elf.archer", false));
    expect(settle(a, "elf.archer", false).outcome).toBe("dupe");
    const b = applyResult(a, settle(a, "elf.archer", true));
    expect(b.get("elf.archer")).toEqual({ rare: true });
    // 레어를 가진 뒤 일반이 나와도 레어가 지워지지 않는다
    expect(applyResult(b, settle(b, "elf.archer", false)).get("elf.archer")).toEqual({ rare: true });
  });
});
