import { describe, expect, it } from "vitest";
import { crewSprite } from "@/lib/crew/art";
import { CREW_CARDS, CREW_TOTAL, crewFlavor, findCrewCard, isCrewCode } from "@/lib/crew/catalog";

describe("도감 목록", () => {
  it("종족 12 × 클래스 16 = 192장이고 번호가 1부터 빈틈없이 이어진다", () => {
    expect(CREW_TOTAL).toBe(192);
    expect(CREW_CARDS.map((c) => c.no)).toEqual(Array.from({ length: 192 }, (_, i) => i + 1));
  });

  it("번호는 종족 순서 × 16 + 클래스 순서 + 1 이다(순서가 바뀌면 회원 도감이 흔들린다)", () => {
    expect(findCrewCard("human.warrior")?.no).toBe(1);
    expect(findCrewCard("human.guideMaster")?.no).toBe(9);
    expect(findCrewCard("ghost.nightGamer")?.no).toBe(123);
    expect(findCrewCard("dragon.pixelArtisan")?.no).toBe(176);
    expect(findCrewCard("mushroom.pixelArtisan")?.no).toBe(192);
  });

  it("코드가 겹치지 않고 모르는 코드는 거른다", () => {
    expect(new Set(CREW_CARDS.map((c) => c.code)).size).toBe(192);
    expect(isCrewCode("cat.saleHunter")).toBe(true);
    expect(isCrewCode("cat.unknown")).toBe(false);
  });

  it("능력치는 1~9, 체력은 10 단위다", () => {
    for (const c of CREW_CARDS) {
      for (const s of c.stats) expect(s >= 1 && s <= 9).toBe(true);
      expect(c.hp % 10).toBe(0);
    }
    expect(findCrewCard("human.warrior")).toMatchObject({ hp: 90, stats: [7, 3, 4, 4], mood: "brave" });
  });

  it("설명 글이 192장 모두 다르다", () => {
    expect(new Set(CREW_CARDS.map(crewFlavor)).size).toBe(192);
  });

  it("모든 카드가 그림을 가진다", () => {
    for (const c of CREW_CARDS) expect(crewSprite(c.race, c.cls, c.mood).length).toBeGreaterThan(50);
  });
});
