// 도감 카드 그림의 픽셀 엔진. 32 × 32 격자에 재료를 칠하고, 규칙으로 외곽선과 명암을 넣고, 얼굴을 찍는다.
// 시안(docs/design/캐릭터카드-2026-12-11/도감/pixel.js)을 그대로 옮겼다. 그림이 시안과 한 칸도 다르면 안 되니
// 좌표 계산을 "정리"하지 않는다.
// 해상도는 32 로 확정(2026-12-11 사용자 "32 × 32 가 더 낫다"). 64 로 올리지 않는다.
// 명암 규칙: 빈칸이 칠한 칸과 닿으면 외곽선, 오른쪽이나 아래가 비거나 다른 재료면 그늘, 위가 비면 밝은 칸.
// 소품, 모자는 withOutline 으로 둘레 1칸을 먼저 깔아 몸과 갈린다.

import { MAT, OUTLINE, type Mat } from "@/lib/crew/art/materials";

export const N = 32;
export const INK = OUTLINE;
export const WHITE = "#ffffff";

/** 재료를 칠하는 격자. 명암을 넣기 전 단계다. */
export type Grid = (Mat | null)[][];
/** 색을 칠한 격자. 명암을 넣은 뒤 얼굴, 무늬를 찍는 단계다. */
export type Paint = (string | null)[][];
export type Pt = readonly [number, number];

export const grid = (): Grid => Array.from({ length: N }, () => Array<Mat | null>(N).fill(null));
export const inb = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N;

export function rect(g: Grid, x0: number, y0: number, x1: number, y1: number, m: Mat) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) g[y][x] = m;
}

export function ell(
  g: Grid, cx: number, cy: number, rx: number, ry: number, m: Mat,
  keep: (x: number, y: number) => boolean = () => true,
) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1 && keep(x, y)) g[y][x] = m;
  }
}

export function poly(g: Grid, pts: readonly Pt[], m: Mat) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + 0.5, py = y + 0.5;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) g[y][x] = m;
  }
}

/** 문자 그림: '#' 칸을 재료로 칠한다(하트처럼 작은 모양용). */
export function stamp(g: Grid, x0: number, y0: number, rows: readonly string[], m: Mat) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === "#" && inb(x0 + i, y0 + j)) g[y0 + j][x0 + i] = m;
  }));
}

/** 이미 칠한 칸 중 특정 재료 위에만 칠한다(머리띠, 고글처럼 머리 모양을 따라가야 할 때). */
export function onMats(g: Grid, mats: readonly Mat[], x0: number, x1: number, y0: number, y1: number, m: Mat) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const cur = inb(x, y) ? g[y][x] : null;
    if (cur && mats.includes(cur)) g[y][x] = m;
  }
}

const NEAR: readonly Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function withOutline(g: Grid, draw: (t: Grid) => void) {
  const t = grid();
  draw(t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (t[y][x]) {
    for (const [dx, dy] of NEAR) {
      const nx = x + dx, ny = y + dy;
      if (inb(nx, ny) && !t[ny][nx]) g[ny][nx] = "ol";
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const m = t[y][x];
    if (m) g[y][x] = m;
  }
}

export function shade(g: Grid): Paint {
  const at = (x: number, y: number) => (inb(x, y) ? g[y][x] : null);
  const out: Paint = Array.from({ length: N }, () => Array<string | null>(N).fill(null));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const m = g[y][x];
    if (!m) {
      if (NEAR.some(([dx, dy]) => at(x + dx, y + dy))) out[y][x] = OUTLINE;
      continue;
    }
    const [base, dark, light] = MAT[m];
    const dn = at(x, y + 1), rt = at(x + 1, y), up = at(x, y - 1), lf = at(x - 1, y);
    if (!dn || !rt || (dn !== m && dn !== "ol")) out[y][x] = dark;
    else if (!up || up === "ol" || (!lf && up !== m)) out[y][x] = light;
    else out[y][x] = base;
  }
  return out;
}

export const dot = (o: Paint, pts: readonly Pt[], c: string) =>
  pts.forEach(([x, y]) => { if (inb(x, y)) o[y][x] = c; });

/** 가로로 이어진 같은 색 칸을 한 줄로 묶는다. SVG rect 수를 줄여 192장을 한 화면에 그려도 가볍게. */
export type Run = { x: number; y: number; w: number; c: string };

export function toRuns(o: Paint): Run[] {
  const runs: Run[] = [];
  for (let y = 0; y < N; y++) {
    let x = 0;
    while (x < N) {
      const c = o[y][x];
      if (!c) { x++; continue; }
      let w = 1;
      while (x + w < N && o[y][x + w] === c) w++;
      runs.push({ x, y, w, c });
      x += w;
    }
  }
  return runs;
}
