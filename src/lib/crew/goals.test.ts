import { describe, expect, it } from "vitest";
import { gradeCounts } from "@/lib/crew/goals";

describe("gradeCounts", () => {
  it("레어 이상, 에픽을 센다", () => {
    const orig = new Map([["human.warrior", 0], ["elf.wizard", 1], ["dwarf.archer", 2]] as const);
    expect(gradeCounts({ orig: new Map(orig), shiny: new Map() })).toEqual({ rare: 2, epic: 1 });
  });
});
