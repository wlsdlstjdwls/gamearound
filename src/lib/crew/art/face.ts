// 표정: 눈, 입, 볼. 명암을 넣은 뒤(Paint)에 찍는다 — 얼굴 칸이 명암 규칙에 뭉개지지 않게.
// 시안(pixel.js)의 eyes, mouth, cheeks 를 그대로 옮겼다.

import { dot, INK, WHITE, type Paint } from "@/lib/crew/art/pixel";

export const MOODS = ["smile", "grin", "brave", "open", "wink", "sleepy", "smug", "star", "teary"] as const;
export type Mood = (typeof MOODS)[number];

/** 두 눈의 왼쪽 칸 x, 눈 맨 위 y, 입 y, 볼 y. */
export type FaceSpot = { lx: number; rx: number; y: number; mouth: number; cheek: number };

const BLUSH = "#f7a1a1", TEAR = "#6cc4ff", MOUTH_IN = "#e0534a";

type EyeFn = (o: Paint, x: number, y: number, ink?: string) => void;

const eyeOpen: EyeFn = (o, x, y, ink = INK) => {
  dot(o, [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1], [x, y + 2], [x + 1, y + 2]], ink);
  dot(o, [[x, y]], WHITE);
};
const eyeClosed: EyeFn = (o, x, y, ink = INK) => dot(o, [[x - 1, y + 2], [x, y + 1], [x + 1, y + 1], [x + 2, y + 2]], ink);
const eyeLine: EyeFn = (o, x, y, ink = INK) => dot(o, [[x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1]], ink);
const eyeHalf: EyeFn = (o, x, y, ink = INK) =>
  dot(o, [[x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x, y + 2], [x + 1, y + 2]], ink);
const eyeStar: EyeFn = (o, x, y, ink = INK) => { eyeOpen(o, x, y, ink); dot(o, [[x + 1, y + 2]], WHITE); };

export function eyes(o: Paint, E: FaceSpot, mood: Mood, ink = INK) {
  const { lx, rx, y } = E;
  const pair = (fl: EyeFn, fr: EyeFn = fl) => { fl(o, lx, y, ink); fr(o, rx, y, ink); };
  if (mood === "grin") pair(eyeClosed);
  else if (mood === "wink") pair(eyeClosed, eyeOpen);
  else if (mood === "sleepy") {
    pair(eyeLine);
    dot(o, [[lx, y + 2], [lx + 1, y + 2], [rx, y + 2], [rx + 1, y + 2]], "#7a8aa6");
  } else if (mood === "smug") pair(eyeHalf);
  else if (mood === "star") pair(eyeStar);
  else pair(eyeOpen);
  if (mood === "brave") dot(o, [[lx - 1, y - 2], [lx, y - 2], [lx + 1, y - 1], [rx + 2, y - 2], [rx + 1, y - 2], [rx, y - 1]], ink);
  if (mood === "teary") dot(o, [[lx, y + 3], [lx, y + 4], [rx + 1, y + 3]], TEAR);
  if (mood === "star") dot(o, [[rx + 4, y - 3], [rx + 3, y - 2], [rx + 5, y - 2], [rx + 4, y - 1]], "#ffe39a");
}

export function mouth(o: Paint, m: number, mood: Mood, ink = INK, cx = 16) {
  const L = cx - 2;
  if (mood === "open") {
    dot(o, [[L + 1, m], [L + 2, m], [L + 1, m + 1], [L + 2, m + 1]], ink);
    dot(o, [[L + 1, m + 1], [L + 2, m + 1]], MOUTH_IN);
  } else if (mood === "grin" || mood === "star") {
    dot(o, [[L, m], [L + 3, m], [L + 1, m + 1], [L + 2, m + 1]], ink);
    dot(o, [[L + 1, m], [L + 2, m]], WHITE);
  } else if (mood === "brave") dot(o, [[L, m], [L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink);
  else if (mood === "smug") dot(o, [[L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink);
  else if (mood === "teary") dot(o, [[L, m + 1], [L + 1, m], [L + 2, m + 1], [L + 3, m]], ink);
  else if (mood === "sleepy") dot(o, [[L + 1, m], [L + 2, m], [L + 1, m + 1], [L + 2, m + 1]], ink);
  else if (mood === "wink") {
    dot(o, [[L, m], [L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink);
    dot(o, [[L + 2, m + 2]], MOUTH_IN);
  } else dot(o, [[L, m], [L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink);
}

export function cheeks(o: Paint, E: FaceSpot, c = BLUSH) {
  dot(o, [[E.lx - 2, E.cheek], [E.lx - 1, E.cheek], [E.rx + 2, E.cheek], [E.rx + 3, E.cheek]], c);
}

export function face(o: Paint, E: FaceSpot, mood: Mood) {
  eyes(o, E, mood);
  mouth(o, E.mouth, mood);
  cheeks(o, E);
}
