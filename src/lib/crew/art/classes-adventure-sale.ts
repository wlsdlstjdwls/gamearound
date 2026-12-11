// 클래스 그림: 모험 계열(전사, 마법사, 궁수, 힐러)과 세일 계열(세일 헌터, 찜 수집가, 번들 사냥꾼, 최저가 감별사).
// 십자 무늬는 쓰지 않는다(종교 상징으로 읽힌다, 2026-12-11). 힐러 표시는 하트다.
// 시안(classes.js)과 같은 좌표다.

import { dome, HEART, hood, robe, sleeves } from "@/lib/crew/art/class-kit";
import { dot, ell, onMats, poly, rect, stamp, withOutline } from "@/lib/crew/art/pixel";
import type { ClassArt } from "@/lib/crew/art/types";

export const warrior: ClassArt = {
  moods: ["brave", "grin", "smug"],
  cloth(g) {
    rect(g, 11, 19, 20, 24, "metal"); rect(g, 11, 25, 20, 26, "leather");
    ell(g, 10.5, 20.5, 2.6, 2.2, "metal"); ell(g, 21.5, 20.5, 2.6, 2.2, "metal");
  },
  hat(g, r) {
    const T = r.T;
    withOutline(g, (t) => { dome(t, r, "metal"); rect(t, r.hx0 - 1, T + 5, r.hx1 + 1, T + 6, "metal"); rect(t, 15, T + 7, 16, T + 8, "metal"); });
    withOutline(g, (t) => { rect(t, 15, T - 4, 16, T - 1, "red"); rect(t, 17, T - 4, 18, T - 3, "red"); });
  },
  prop(g, { R, L }) {
    withOutline(g, (t) => {
      rect(t, R.x + 1, R.y - 14, R.x + 2, R.y - 3, "blade"); rect(t, R.x - 1, R.y - 2, R.x + 4, R.y - 2, "gold");
      rect(t, R.x + 1, R.y - 1, R.x + 2, R.y + 1, "leather");
    });
    withOutline(g, (t) => {
      rect(t, L.x - 7, L.y - 8, L.x - 1, L.y - 1, "red"); rect(t, L.x - 6, L.y, L.x - 2, L.y, "red");
      rect(t, L.x - 5, L.y + 1, L.x - 3, L.y + 1, "red");
    });
  },
  detail(o, r) {
    const sx = r.L.x - 4, sy = r.L.y - 5;
    dot(o, [[sx, sy - 2], [sx, sy - 1], [sx - 2, sy], [sx - 1, sy], [sx, sy], [sx + 1, sy], [sx + 2, sy], [sx - 1, sy + 1], [sx, sy + 1], [sx + 1, sy + 1], [sx - 1, sy + 2], [sx + 1, sy + 2]], "#f2c14e");
    if (r.clothed) dot(o, [[15, 25], [16, 25]], "#f2c14e");
  },
};

export const wizard: ClassArt = {
  moods: ["smug", "star", "smile"],
  cloth(g) { robe(g, "purple"); rect(g, 10, 24, 21, 24, "gold"); },
  hat(g, r) {
    const T = r.T;
    withOutline(g, (t) => {
      poly(t, [[r.hx0 + 2, T + 4], [r.hx1 - 1, T + 4], [19, T - 5], [23, T - 7], [14, T - 3]], "purple");
      rect(t, r.hx0 - 2, T + 3, r.hx1 + 2, T + 4, "purple");
    });
  },
  prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x + 1, R.y - 11, R.x + 2, R.y + 4, "wood"); ell(t, R.x + 2, R.y - 13, 2.7, 2.7, "gem"); }); },
  detail(o, r) { const T = r.T; dot(o, [[16, T - 1], [15, T], [16, T], [17, T], [16, T + 1]], "#f2c14e"); dot(o, [[r.R.x + 1, r.R.y - 14]], "#ffffff"); },
};

export const archer: ClassArt = {
  moods: ["brave", "wink", "smile"],
  cloth(g) { rect(g, 11, 19, 20, 26, "forest"); rect(g, 11, 24, 20, 24, "leather"); },
  hat(g, r) { hood(g, r, "forest"); withOutline(g, (t) => rect(t, r.hx1 - 2, r.T - 3, r.hx1 - 1, r.T + 1, "red")); },
  prop(g, { L }) {
    withOutline(g, (t) => ell(t, L.x - 1, L.y - 5, 4.5, 7.5, "wood", (x, y) => {
      const dx = (x + 0.5 - (L.x - 1)) / 3.3, dy = (y + 0.5 - (L.y - 5)) / 6.3;
      return x <= L.x - 2 && dx * dx + dy * dy >= 1;
    }));
  },
  detail(o, r) {
    const { L } = r;
    for (let y = L.y - 11; y <= L.y + 1; y++) dot(o, [[L.x - 2, y]], "#e9edf2");
    if (r.clothed) dot(o, [[12, 20], [13, 21], [14, 22], [15, 23]], "#6b4529");
  },
};

export const healer: ClassArt = {
  moods: ["smile", "wink", "teary"],
  cloth(g) { robe(g, "white"); },
  hat(g, r) { withOutline(g, (t) => { dome(t, r, "white", 1.5, 6, 3); rect(t, r.hx0, r.T + 4, r.hx1, r.T + 4, "white"); }); },
  prop(g, { R }) {
    withOutline(g, (t) => {
      rect(t, R.x + 2, R.y - 8, R.x + 3, R.y - 7, "glass"); ell(t, R.x + 3, R.y - 3.5, 3.4, 3.6, "potion");
      rect(t, R.x + 2, R.y - 9, R.x + 3, R.y - 9, "leather");
    });
  },
  detail(o, r) {
    const x = 14, y = r.T;
    dot(o, [[x, y], [x + 2, y], [x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x + 3, y + 1], [x, y + 2], [x + 1, y + 2], [x + 2, y + 2], [x + 1, y + 3]], "#f07fb0");
    dot(o, [[r.R.x + 1, r.R.y - 5]], "#ffffff");
    if (r.clothed) dot(o, [[11, 19], [12, 20], [13, 21], [14, 22], [15, 23], [16, 24]], "#f07fb0");
  },
};

export const saleHunter: ClassArt = {
  moods: ["grin", "star", "smug"],
  cloth(g) {
    rect(g, 11, 19, 20, 26, "shirt"); rect(g, 11, 19, 13, 26, "vest"); rect(g, 18, 19, 20, 26, "vest");
    sleeves(g, "shirt", 22);
  },
  hat(g, r) { withOutline(g, (t) => { dome(t, r, "orange", 1); rect(t, r.hx1 - 3, r.T + 5, r.hx1 + 5, r.T + 5, "orange"); }); },
  prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x, R.y - 6, R.x + 6, R.y - 1, "orange"); rect(t, R.x - 1, R.y - 5, R.x - 1, R.y - 2, "orange"); }); },
  detail(o, r) {
    const x = r.R.x + 2, y = r.R.y - 5;
    dot(o, [[x, y], [x + 3, y], [x + 2, y + 1], [x + 1, y + 2], [x, y + 3], [x + 3, y + 3]], "#ffffff");
    dot(o, [[r.R.x, r.R.y - 4]], "#161b26");
    if (r.clothed) dot(o, [[19, 23], [12, 22]], "#977645");
  },
};

export const wishCollector: ClassArt = {
  moods: ["star", "smile", "wink"],
  cloth(g) { rect(g, 11, 19, 20, 26, "pink"); rect(g, 14, 19, 17, 26, "shirt"); sleeves(g, "pink"); },
  hat(g, r) {
    withOutline(g, (t) => { ell(t, 13, r.T + 1, 2.4, 1.9, "pink"); ell(t, 19, r.T + 1, 2.4, 1.9, "pink"); rect(t, 15, r.T, 16, r.T + 2, "pink"); });
  },
  prop(g, { R }) { withOutline(g, (t) => stamp(t, R.x - 1, R.y - 7, HEART, "red")); },
  detail(o, r) {
    dot(o, [[r.R.x + 1, r.R.y - 6], [r.R.x, r.R.y - 5]], "#ffffff");
    if (r.clothed) dot(o, [[15, 21], [16, 21], [15, 24], [16, 24]], "#f07fb0");
  },
};

export const bundleHunter: ClassArt = {
  moods: ["grin", "brave", "open"],
  cloth(g) { rect(g, 11, 19, 20, 26, "olive"); },
  hat(g, r) {
    onMats(g, r.headMats, r.hx0 - 1, r.hx1 + 1, r.T, r.T + 4, "olive");
    withOutline(g, (t) => { rect(t, r.hx1 + 1, r.T + 4, r.hx1 + 2, r.T + 5, "olive"); rect(t, r.hx1 + 2, r.T + 6, r.hx1 + 3, r.T + 6, "olive"); });
  },
  prop(g, { R }) {
    withOutline(g, (t) => rect(t, R.x - 1, R.y - 3, R.x + 5, R.y + 1, "box"));
    withOutline(g, (t) => rect(t, R.x, R.y - 8, R.x + 4, R.y - 4, "box"));
    withOutline(g, (t) => rect(t, R.x + 1, R.y - 12, R.x + 3, R.y - 9, "box"));
  },
  detail(o, r) {
    const { R } = r;
    for (const [x, y0, y1] of [[R.x + 2, R.y - 3, R.y + 1], [R.x + 2, R.y - 8, R.y - 4], [R.x + 2, R.y - 12, R.y - 9]]) {
      for (let y = y0; y <= y1; y++) dot(o, [[x, y]], "#e9d6a6");
    }
    if (r.clothed) dot(o, [[12, 21], [13, 21], [18, 21], [19, 21], [12, 22], [19, 22]], "#63672f");
  },
};

export const priceJudge: ClassArt = {
  moods: ["smug", "brave", "star"],
  cloth(g) { rect(g, 10, 19, 21, 27, "tan"); sleeves(g, "tan"); rect(g, 10, 23, 21, 23, "leather"); },
  hat(g, r) { withOutline(g, (t) => { dome(t, r, "tweed", 1.5, 6, 4); rect(t, r.hx0 - 2, r.T + 4, r.hx1 + 2, r.T + 4, "tweed"); }); },
  prop(g, { R }) {
    withOutline(g, (t) => {
      rect(t, R.x, R.y - 2, R.x + 1, R.y + 1, "wood"); ell(t, R.x + 3, R.y - 6, 3.7, 3.7, "gold"); ell(t, R.x + 3, R.y - 6, 2.4, 2.4, "glass");
    });
  },
  detail(o, r) {
    dot(o, [[r.R.x + 2, r.R.y - 7]], "#ffffff");
    dot(o, [[13, r.T + 1], [17, r.T + 1], [15, r.T + 3], [19, r.T + 3]], "#7a6343");
    if (r.clothed) dot(o, [[14, 19], [15, 20], [16, 20], [17, 19]], "#a88a5c");
  },
};
