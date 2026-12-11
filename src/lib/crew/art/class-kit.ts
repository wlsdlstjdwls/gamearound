// 클래스 그림이 같이 쓰는 부품: 소매, 로브, 둥근 모자, 두건, 하트.
// 시안(classes.js) 위쪽의 도우미를 옮겼다.

import type { Mat } from "@/lib/crew/art/materials";
import { ell, rect, withOutline, type Grid } from "@/lib/crew/art/pixel";
import type { RaceRef } from "@/lib/crew/art/types";

export const hw = (r: RaceRef) => (r.hx1 - r.hx0) / 2;

export const sleeves = (g: Grid, m: Mat, y1 = 24) => { rect(g, 9, 20, 10, y1, m); rect(g, 21, 20, 22, y1, m); };

export const robe = (g: Grid, m: Mat) => { rect(g, 10, 19, 21, 28, m); sleeves(g, m); };

/** 둥근 모자 몸통: 머리 위에 반타원 */
export const dome = (t: Grid, r: RaceRef, m: Mat, extra = 1.5, h = 6, cut = 4) =>
  ell(t, 16, r.T + 5, hw(r) + extra, h, m, (_x, y) => y <= r.T + cut);

/** 두건: 머리 위 반타원 + 양옆으로 늘어진 천 */
export const hood = (g: Grid, r: RaceRef, m: Mat) => withOutline(g, (t) => {
  ell(t, 16, r.T + 6, hw(r) + 2.5, 7.5, m, (_x, y) => y <= r.T + 5);
  rect(t, r.hx0 - 1, r.T + 5, r.hx0, r.T + 11, m);
  rect(t, r.hx1, r.T + 5, r.hx1 + 1, r.T + 11, m);
});

export const HEART = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."] as const;
