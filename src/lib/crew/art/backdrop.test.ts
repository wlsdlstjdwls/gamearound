import { describe, expect, it } from "vitest";
import { BD_H, BD_W, crewBackdrop } from "@/lib/crew/art/backdrop";
import { CREW_RACES } from "@/lib/crew/catalog";

describe("crewBackdrop", () => {
  it("종족마다 창 전체를 빈칸 없이 칠한다", () => {
    for (const { key: race } of CREW_RACES) {
      const filled = crewBackdrop(race).reduce((n, r) => n + r.w, 0);
      expect(filled).toBe(BD_W * BD_H);
    }
  });
  it("같은 종족은 늘 같은 그림이다", () => {
    expect(crewBackdrop("human")).toBe(crewBackdrop("human"));
  });
});
