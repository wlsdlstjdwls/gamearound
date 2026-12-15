// 카드 그림 창의 도트 배경(하늘, 구름이나 별, 들판, 발밑 타원 받침). 캐릭터와 같은 굵기의 도트로 그려
// 매끈한 그라데이션 위에 도트 캐릭터만 떠 보이던 것을 없앤다(2026-12-15 사용자 "도트 감성", "배경도 도트로").
// 하늘은 몇 단의 면으로 나누고 단 사이를 바둑판 점으로 섞는다 — 옛 게임기의 디더링 문법이다. 장식 띠가 아니라 그림 속 하늘이다.
// 들판과 타원 받침은 GBA 시절 몬스터 대결 화면의 구도다(2026-12-15 사용자 "포켓몬 같은 도트 감성") — 캐릭터가 받침 위에 선다.
// 같은 종족은 늘 같은 배경이다(종족 이름으로 씨앗을 정한다). 결과는 sprite 와 같은 가로 줄 묶음(Run)이다.

import type { CrewRaceKey } from "@/lib/crew/catalog";
import type { Run } from "@/lib/crew/art/pixel";
import { WORLD } from "@/lib/crew/world";

/** 배경 격자 폭, 높이(도트). 큰 카드 그림 창(260 × 208px)에 6px 도트로 맞는 크기다 — 캐릭터 도트와 굵기가 같다 */
export const BD_W = 44;
export const BD_H = 35;
/** 들판 높이(도트). 지평선이 창 가운데보다 조금 아래에 온다 — 대결 화면처럼 받침이 들판 위에 놓인다 */
const GROUND = 13;
/** 발밑 타원 받침: 가로, 세로 반지름(도트)과 중심이 창 아래에서 떨어진 거리. 캐릭터 몸 폭보다 넉넉하다 */
const BASE_RX = 16;
const BASE_RY = 3.6;
const BASE_FROM_BOTTOM = 3.6;
/** 하늘을 나누는 단 수. 넷이면 위아래 색이 이어져 보이고 더 늘리면 그냥 그라데이션처럼 매끈해졌다 */
const SKY_STEPS = 4;
/** 이보다 어두운 하늘(밝기 0~1)은 구름 대신 별 점을 찍는다(광산, 고요한 언덕처럼 밤인 고향) */
const NIGHT = 0.35;
/** 밤하늘 별 점, 땅에 흩는 점 수. 더 많으면 지저분해 캐릭터가 묻혔다 */
const STARS = 9;
const SPECKS = 18;

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const css = ([r, g, b]: Rgb) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;
const lum = ([r, g, b]: Rgb) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

/** 종족마다 같은 값이 나오는 작은 난수(mulberry32) */
function seeded(key: string) {
  let s = [...key].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0, 7);
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 구름 한 덩이(도트 모양). 위가 둥글고 아래가 평평한 옛 게임 구름 */
const CLOUD = ["..####....", ".######.##", "##########", ".########."] as const;

function paint(race: CrewRaceKey): (string | null)[][] {
  const w = WORLD.races[race];
  const top = hex(w.sky[0]), bottom = hex(w.sky[1]), ground = hex(w.ground);
  const rnd = seeded(race);
  const o: (string | null)[][] = Array.from({ length: BD_H }, () => Array<string | null>(BD_W).fill(null));
  const skyH = BD_H - GROUND;

  // 하늘: 단마다 한 색. 단 경계는 세 줄에 걸쳐 아랫색을 4분의 1, 절반, 4분의 3 섞는다(순서 디더).
  // 한 줄만 바둑판으로 섞으면 점선 띠처럼 보였다(2026-12-15 화면 확인)
  const band = (y: number) => Math.min(SKY_STEPS - 1, Math.floor((y / skyH) * SKY_STEPS));
  const tone = (i: number) => css(mix(top, bottom, i / (SKY_STEPS - 1)));
  const BAYER = [0, 2, 3, 1] as const;
  for (let y = 0; y < skyH; y++) {
    const i = band(y);
    // next: 경계 바로 위 줄(아랫색 1/4), first: 경계 줄(윗색 절반), second: 그 아래 줄(윗색 1/4)
    const next = band(y + 1) !== i && i < SKY_STEPS - 1;
    const first = i > 0 && band(y - 1) !== i;
    const second = i > 0 && y >= 2 && band(y - 2) !== i && !first;
    for (let x = 0; x < BD_W; x++) {
      const t = BAYER[(x % 2) + 2 * (y % 2)];
      let c = tone(i);
      if (next && t === 0) c = tone(i + 1);
      else if (first && t < 2) c = tone(i - 1);
      else if (second && t === 0) c = tone(i - 1);
      o[y][x] = c;
    }
  }

  // 하늘 장식: 밝은 하늘은 구름 두 덩이, 어두운 하늘은 별 점
  if (lum(mix(top, bottom, 0.5)) < NIGHT) {
    const star = css(mix(bottom, WHITE, 0.55));
    for (let k = 0; k < STARS; k++) o[Math.floor(rnd() * (skyH - 4))][Math.floor(rnd() * BD_W)] = star;
  } else {
    const cloud = css(mix(bottom, WHITE, 0.7));
    const shade = css(mix(bottom, WHITE, 0.35));
    const spots = [Math.floor(rnd() * 10), BD_W - 12 - Math.floor(rnd() * 8)];
    spots.forEach((cx, n) => {
      const cy = 2 + n * 5 + Math.floor(rnd() * 3);
      CLOUD.forEach((row, j) => [...row].forEach((ch, i) => {
        if (ch === "#" && cy + j < skyH) o[cy + j][cx + i] = j === CLOUD.length - 1 ? shade : cloud;
      }));
    });
  }

  // 들판: 땅색을 옅게 편 면. 지평선 줄은 조금 진하게, 풀 점은 드문드문
  const field = css(mix(ground, WHITE, 0.42)), horizon = css(mix(ground, WHITE, 0.22));
  const tuft = css(mix(ground, WHITE, 0.08));
  for (let y = skyH; y < BD_H; y++) for (let x = 0; x < BD_W; x++) o[y][x] = y === skyH ? horizon : field;
  for (let k = 0; k < SPECKS; k++) {
    const y = skyH + 2 + Math.floor(rnd() * (GROUND - 3)), x = Math.floor(rnd() * (BD_W - 1));
    o[y][x] = tuft;
    if (k % 3 === 0) o[y][x + 1] = tuft;
  }

  // 받침: 땅색 타원, 윗가장자리는 밝게, 아랫가장자리와 둘레는 진하게, 가운데 발밑은 살짝 그늘
  const cx = BD_W / 2, cy = BD_H - BASE_FROM_BOTTOM;
  const inside = (x: number, y: number, rx: number, ry: number) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  const rim = css(mix(ground, BLACK, 0.38)), lit = css(mix(ground, WHITE, 0.22)), base = css(ground);
  const shadow = css(mix(ground, BLACK, 0.18));
  for (let y = 0; y < BD_H; y++) for (let x = 0; x < BD_W; x++) {
    if (!inside(x, y, BASE_RX, BASE_RY)) continue;
    const edge = !inside(x, y - 1, BASE_RX, BASE_RY) || !inside(x, y + 1, BASE_RX, BASE_RY) || !inside(x - 1, y, BASE_RX, BASE_RY) || !inside(x + 1, y, BASE_RX, BASE_RY);
    const upper = y + 0.5 < cy;
    o[y][x] = edge ? (upper ? lit : rim) : inside(x, y, BASE_RX * 0.55, BASE_RY * 0.6) ? shadow : base;
  }
  return o;
}

const cache = new Map<CrewRaceKey, Run[]>();

export function crewBackdrop(race: CrewRaceKey): Run[] {
  const hit = cache.get(race);
  if (hit) return hit;
  const o = paint(race);
  const runs: Run[] = [];
  for (let y = 0; y < BD_H; y++) {
    for (let x = 0; x < BD_W; ) {
      const c = o[y][x];
      let n = 1;
      while (x + n < BD_W && o[y][x + n] === c) n++;
      if (c) runs.push({ x, y, w: n, c });
      x += n;
    }
  }
  cache.set(race, runs);
  return runs;
}
