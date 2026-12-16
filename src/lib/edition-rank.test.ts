import { describe, expect, it } from "vitest";
import { editionRank, prefersStandardSku } from "@/lib/edition-rank";

// 사례는 2026-12-16 Xbox 점검에서 디럭스가 기본판 대신 붙어 있던 행과 그 형제 SKU 다
describe("editionRank", () => {
  it.each([
    ["프리스타일 풋볼 2", 0],
    ["프리스타일 풋볼 2 스탠다드 에디션", 0],
    ["Wolfenstein II: Standard Edition", 0],
    ["디아블로 IV — 일반판", 0],
    ["Back 4 Blood", 0],
    ["프리스타일 풋볼 2 디럭스 에디션", 2],
    ["귀멸의 칼날 히노카미 혈풍담2 얼티밋 에디션", 2],
    ["DREDGE: Complete Edition", 2],
    ["Candivity: Gold Edition", 2],
    ["Legendary Spell(Deluxe Edition)", 2],
    ["Halo Wars 2: 완전판", 2],
    ["Taxi Life - Supporter Edition", 1],
    ["더 크루 2 Special Edition", 1],
    ["This War of Mine: Final Cut", 1],
    ["Surviving Mars: Relaunched (PC)", 1],
  ])("%s → %i", (title, rank) => {
    expect(editionRank(title)).toBe(rank);
  });
});

describe("prefersStandardSku", () => {
  it("기본판 게임에 디럭스가 붙어 있으면 기본판으로 바꾼다", () => {
    expect(prefersStandardSku({ gameTitle: "FreeStyle Football 2", current: "프리스타일 풋볼 2 디럭스 에디션", candidate: "프리스타일 풋볼 2 스탠다드 에디션" })).toBe(true);
    expect(prefersStandardSku({ gameTitle: "DREDGE", current: "DREDGE: Complete Edition", candidate: "DREDGE" })).toBe(true);
  });

  it("게임 행 자체가 에디션이면 그대로 둔다", () => {
    expect(prefersStandardSku({ gameTitle: "CODE VEIN Deluxe Edition", current: "CODE VEIN Deluxe Edition", candidate: "CODE VEIN" })).toBe(false);
  });

  it("이름에 웃돈 낱말이 든 게임은 그대로 둔다", () => {
    expect(prefersStandardSku({ gameTitle: "Ultimate Sheep Raccoon", current: "Ultimate Sheep Raccoon", candidate: "Ultimate Sheep Raccoon Demo" })).toBe(false);
  });

  it("기본판인지 모르는 이름 붙은 판으로는 바꾸지 않는다", () => {
    expect(prefersStandardSku({ gameTitle: "Taxi Life", current: "Taxi Life - Complete Edition", candidate: "Taxi Life - Supporter Edition" })).toBe(false);
  });

  it("이미 기본판이 붙어 있으면 바꾸지 않는다", () => {
    expect(prefersStandardSku({ gameTitle: "Towerborne", current: "Towerborne", candidate: "Towerborne Deluxe Edition" })).toBe(false);
  });
});
