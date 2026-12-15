import { describe, expect, it } from "vitest";
import { CREW_CARDS } from "@/lib/crew/catalog";
import { applyResult, drawPack, drawPick, emptyBook, pickCandidates, type Book, type Rng } from "@/lib/crew/draw";
import type { CrewGrade } from "@/lib/crew/grades";

/** 정해 둔 값을 차례로 내는 난수 */
const seq = (...vals: number[]): Rng => { let i = 0; return () => vals[i++ % vals.length]; };
/** 재현 가능한 의사 난수(mulberry32) — 분포 확인용 */
const seeded = (seed: number): Rng => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const bookOf = (orig: [string, CrewGrade][], shiny: [string, CrewGrade][] = []): Book => ({ orig: new Map(orig), shiny: new Map(shiny) });
const all = (g: CrewGrade): [string, CrewGrade][] => CREW_CARDS.map((c) => [c.code, g]);

describe("drawPack", () => {
  it("빈 책에서는 늘 일반 새 카드 — 없는 카드가 레어로 나오지 않는다", () => {
    const rng = seeded(1);
    for (let i = 0; i < 500; i++) {
      const r = drawPack(emptyBook(), null, rng);
      expect(r.outcome).toBe("new");
      expect(r.grade).toBe(0);
    }
  });
  it("가진 일반은 레어 굴림이 맞으면 레어로 한 칸", () => {
    // 레어 굴림 0(맞음), 후보 고르기 0, 시크릿 굴림 0.99(빗나감)
    const r = drawPack(bookOf([["human.warrior", 0]]), null, seq(0, 0, 0.99));
    expect(r).toMatchObject({ code: "human.warrior", outcome: "upgrade", from: 0, grade: 1, shiny: false });
  });
  it("에픽은 레어로 가진 카드에서만, 위 등급부터 굴린다", () => {
    const r = drawPack(bookOf([["human.warrior", 1]]), null, seq(0, 0, 0.99));
    expect(r).toMatchObject({ outcome: "upgrade", from: 1, grade: 2 });
  });
  it("다 가졌고 오르지도 않으면 별 1개", () => {
    const r = drawPack(bookOf(all(2)), null, seq(0.5));
    expect(r).toMatchObject({ outcome: "star", stars: 1, grade: 2 });
  });
  it("시크릿 색: 처음이면 시크릿 일반 새 카드", () => {
    // 레어 굴림 없음(빈 책), 새 카드 고르기 0, 시크릿 굴림 0(맞음)
    const r = drawPack(emptyBook(), null, seq(0, 0));
    expect(r).toMatchObject({ outcome: "new", shiny: true, grade: 0 });
  });
  it("시크릿 색: 이미 있고 못 오르면 별", () => {
    const code = CREW_CARDS[0].code;
    const book = bookOf(all(0).filter(([c]) => c !== code), [[code, 0]]);
    // 레어 굴림 0.99(빗나감) → 없는 카드 하나(그 카드), 시크릿 0(맞음), 레어 승급 0.99(빗나감)
    const r = drawPack(book, null, seq(0.99, 0, 0, 0.99));
    expect(r).toMatchObject({ code, outcome: "star", shiny: true, stars: 1 });
  });
  it("레어 비율은 5% 근처", () => {
    const rng = seeded(7);
    const book = bookOf(all(0));
    let ups = 0;
    for (let i = 0; i < 20000; i++) if (drawPack(book, null, rng).outcome === "upgrade") ups++;
    expect(ups / 20000).toBeGreaterThan(0.04);
    expect(ups / 20000).toBeLessThan(0.065);
  });
});

describe("drawPick", () => {
  it("고른 종족, 계열에서 없는 카드만 일반으로", () => {
    const r = drawPick(emptyBook(), "human", "adventure", seq(0, 0.99));
    expect(r).toMatchObject({ outcome: "new", grade: 0, shiny: false });
    expect(CREW_CARDS.find((c) => c.code === r?.code)).toMatchObject({ race: "human", family: "adventure" });
  });
  it("다 모은 조합은 null", () => {
    const book = bookOf(pickCandidates(emptyBook(), "human", "adventure").map((c) => [c.code, 0]));
    expect(drawPick(book, "human", "adventure", seq(0))).toBeNull();
  });
});

describe("applyResult", () => {
  it("등급은 오르기만 하고 시크릿은 따로 쌓인다", () => {
    let b = emptyBook();
    b = applyResult(b, { code: "human.warrior", grade: 1, from: 0, shiny: false, outcome: "upgrade", stars: 0 });
    b = applyResult(b, { code: "human.warrior", grade: 0, from: null, shiny: true, outcome: "new", stars: 0 });
    expect(b.orig.get("human.warrior")).toBe(1);
    expect(b.shiny.get("human.warrior")).toBe(0);
    const same = applyResult(b, { code: "human.warrior", grade: 1, from: null, shiny: false, outcome: "star", stars: 1 });
    expect(same).toBe(b);
  });
});
