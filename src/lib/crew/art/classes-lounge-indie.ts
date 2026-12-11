// 클래스 그림: 라운지 계열(공략 장인, 방구석 리뷰어, 밤샘 게이머, 업적 사냥꾼)과 인디 계열(인디 탐험가, 선행 체험단, 스피드러너, 도트 장인).
// 시안(classes.js)과 같은 좌표다.

import { dome, hood, hw, robe, sleeves } from "@/lib/crew/art/class-kit";
import { dot, ell, onMats, rect, withOutline, type Pt } from "@/lib/crew/art/pixel";
import type { ClassArt } from "@/lib/crew/art/types";

export const guideMaster: ClassArt = {
  moods: ["smile", "smug", "star"],
  cloth(g) { robe(g, "robe"); },
  hat(g, r) {
    withOutline(g, (t) => { ell(t, 16, r.T + 4, hw(r), 4.5, "navy", (_x, y) => y <= r.T + 2); rect(t, r.hx0 - 2, r.T - 1, r.hx1 + 2, r.T, "navy"); });
    withOutline(g, (t) => rect(t, r.hx1 + 1, r.T + 1, r.hx1 + 1, r.T + 5, "gold"));
  },
  prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x - 1, R.y - 5, R.x + 5, R.y, "book"); rect(t, R.x - 1, R.y + 1, R.x + 5, R.y + 1, "shirt"); }); },
  detail(o, r) {
    const { R, E } = r;
    dot(o, [[R.x + 2, R.y - 4], [R.x + 1, R.y - 3], [R.x + 3, R.y - 3], [R.x + 2, R.y - 2]], "#f2c14e");
    dot(o, [[16, r.T - 2]], "#f2c14e");
    if (r.clothed) dot(o, [[14, 19], [15, 20], [16, 20], [17, 19]], "#eef1f5");
    // 안경: 눈이 화면(로봇)이거나 눈구멍(해골)인 종족은 안경이 얼굴을 가린다.
    if (r.key !== "robot" && r.key !== "skeleton") {
      const fr: Pt[] = [];
      for (const x0 of [E.lx - 1, E.rx - 1]) {
        for (let x = x0; x <= x0 + 3; x++) fr.push([x, E.y - 1], [x, E.y + 3]);
        for (let y = E.y; y <= E.y + 2; y++) fr.push([x0, y], [x0 + 3, y]);
      }
      for (let x = E.lx + 3; x <= E.rx - 2; x++) fr.push([x, E.y]);
      dot(o, fr, "#161b26");
    }
  },
};

export const reviewer: ClassArt = {
  moods: ["open", "smile", "wink"],
  cloth(g) { rect(g, 11, 19, 20, 26, "gray"); sleeves(g, "gray"); rect(g, 13, 23, 18, 25, "gray"); },
  hat(g, r) {
    const T = r.T, w = hw(r);
    withOutline(g, (t) => {
      ell(t, 16, T + 6, w + 2, 7.5, "headset", (x, y) => {
        const dx = (x + 0.5 - 16) / (w + 0.6), dy = (y + 0.5 - (T + 6)) / 6.2;
        return y <= T + 5 && dx * dx + dy * dy > 1;
      });
      rect(t, r.hx0 - 2, T + 6, r.hx0, T + 9, "headset"); rect(t, r.hx1, T + 6, r.hx1 + 2, T + 9, "headset");
    });
  },
  prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x - 1, R.y - 7, R.x + 6, R.y - 2, "white"); rect(t, R.x + 2, R.y - 1, R.x + 3, R.y + 1, "wood"); }); },
  detail(o, r) {
    const { R } = r;
    for (const x of [R.x, R.x + 2, R.x + 4]) dot(o, [[x, R.y - 5], [x, R.y - 4]], "#f2c14e");
    dot(o, [[R.x + 5, R.y - 5], [R.x + 5, R.y - 4]], "#c3cad4");
    const mx = r.hx0 - 1;
    dot(o, [[mx, r.T + 10], [mx + 1, r.T + 11], [mx + 2, r.T + 11]], "#262b38");
    if (r.clothed) dot(o, [[14, 20], [14, 21], [17, 20], [17, 21]], "#ffffff");
  },
};

export const nightGamer: ClassArt = {
  moods: ["sleepy", "teary", "grin"],
  cloth(g) { rect(g, 11, 19, 20, 26, "hood"); sleeves(g, "hood", 26); },
  hat(g, r) { hood(g, r, "hood"); },
  prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x + 1, R.y - 7, R.x + 4, R.y - 1, "can"); rect(t, R.x + 1, R.y - 8, R.x + 4, R.y - 8, "metal"); }); },
  detail(o, r) {
    const { R } = r;
    dot(o, [[R.x + 3, R.y - 6], [R.x + 2, R.y - 5], [R.x + 3, R.y - 4], [R.x + 2, R.y - 3]], "#ffffff");
    const zx = Math.min(r.hx1 + 2, 27), zy = Math.max(r.T - 2, 0);
    dot(o, [[zx, zy], [zx + 1, zy], [zx + 2, zy], [zx + 1, zy + 1], [zx, zy + 2], [zx + 1, zy + 2], [zx + 2, zy + 2]], "#cfe0ff");
    if (r.clothed) dot(o, [[14, 20], [14, 21], [17, 20], [17, 21]], "#cfd6df");
  },
};

export const achievementHunter: ClassArt = {
  moods: ["star", "grin", "smug"],
  cloth(g) { rect(g, 11, 19, 20, 26, "redcoat"); sleeves(g, "redcoat"); },
  hat(g, r) {
    const T = Math.max(r.T, 3);
    withOutline(g, (t) => {
      rect(t, 11, T - 1, 20, T + 1, "gold"); rect(t, 11, T - 3, 11, T - 2, "gold");
      rect(t, 15, T - 4, 16, T - 2, "gold"); rect(t, 20, T - 3, 20, T - 2, "gold");
    });
  },
  prop(g, { R }) {
    withOutline(g, (t) => {
      rect(t, R.x + 1, R.y - 9, R.x + 5, R.y - 6, "gold"); rect(t, R.x + 2, R.y - 5, R.x + 4, R.y - 5, "gold");
      rect(t, R.x + 3, R.y - 4, R.x + 3, R.y - 3, "gold"); rect(t, R.x + 1, R.y - 2, R.x + 5, R.y - 1, "gold");
      rect(t, R.x, R.y - 9, R.x, R.y - 7, "gold"); rect(t, R.x + 6, R.y - 9, R.x + 6, R.y - 7, "gold");
    });
  },
  detail(o, r) {
    const T = Math.max(r.T, 3);
    dot(o, [[13, T], [18, T]], "#5ee0f0"); dot(o, [[15, T], [16, T]], "#e0534a");
    dot(o, [[r.R.x + 2, r.R.y - 8]], "#fff6c8");
    if (r.clothed) {
      dot(o, [[13, 20], [14, 20]], "#4a78d6"); dot(o, [[13, 21], [14, 21], [13, 22], [14, 22]], "#f2c14e");
      dot(o, [[17, 20]], "#3fae6a"); dot(o, [[17, 21], [17, 22]], "#f2c14e");
    }
  },
};

export const indieExplorer: ClassArt = {
  moods: ["open", "smile", "brave"],
  cloth(g) { rect(g, 11, 19, 20, 26, "khaki"); sleeves(g, "khaki", 22); },
  hat(g, r) { withOutline(g, (t) => { dome(t, r, "khaki", 1, 6, 4); rect(t, r.hx0 - 3, r.T + 5, r.hx1 + 3, r.T + 5, "khaki"); }); },
  prop(g, { R }) {
    withOutline(g, (t) => {
      rect(t, R.x + 2, R.y - 10, R.x + 4, R.y - 10, "metal"); rect(t, R.x + 1, R.y - 8, R.x + 5, R.y - 8, "metal");
      rect(t, R.x + 1, R.y - 7, R.x + 5, R.y - 2, "lamp"); rect(t, R.x + 1, R.y - 1, R.x + 5, R.y - 1, "metal");
      rect(t, R.x + 2, R.y - 9, R.x + 2, R.y - 9, "metal"); rect(t, R.x + 4, R.y - 9, R.x + 4, R.y - 9, "metal");
    });
  },
  detail(o, r) {
    const { R } = r;
    for (let y = R.y - 7; y <= R.y - 2; y++) dot(o, [[R.x + 3, y]], "#6e7b8c");
    dot(o, [[R.x + 2, R.y - 5], [R.x + 4, R.y - 5]], "#ffffff");
    const band: Pt[] = [];
    for (let x = r.hx0 + 1; x < r.hx1; x++) band.push([x, r.T + 4]);
    dot(o, band, "#7a5c32");
    if (r.clothed) for (let y = 19; y <= 26; y++) dot(o, [[12, y], [19, y]], "#6b4529");
  },
};

export const betaTester: ClassArt = {
  moods: ["star", "open", "smile"],
  cloth(g) { robe(g, "white"); },
  hat(g, r) {
    onMats(g, r.headMats, r.hx0 - 1, r.hx1 + 1, r.T + 3, r.T + 3, "headset");
    withOutline(g, (t) => { rect(t, 11, r.T + 2, 14, r.T + 4, "visor"); rect(t, 17, r.T + 2, 20, r.T + 4, "visor"); });
  },
  prop(g, { R }) {
    withOutline(g, (t) => { rect(t, R.x, R.y - 8, R.x + 5, R.y, "wood"); rect(t, R.x + 1, R.y - 7, R.x + 4, R.y - 1, "white"); rect(t, R.x + 2, R.y - 9, R.x + 3, R.y - 9, "metal"); });
  },
  detail(o, r) {
    const { R } = r;
    dot(o, [[R.x + 1, R.y - 5], [R.x + 2, R.y - 4], [R.x + 3, R.y - 5], [R.x + 4, R.y - 6]], "#3fae6a");
    dot(o, [[R.x + 1, R.y - 2], [R.x + 2, R.y - 2], [R.x + 3, R.y - 2]], "#9aa3b2");
    dot(o, [[12, r.T + 3], [18, r.T + 3]], "#d8ddff");
    if (r.clothed) dot(o, [[12, 21], [12, 22], [12, 23], [13, 21], [13, 22], [12, 24]], "#5b6cff");
  },
};

export const speedrunner: ClassArt = {
  moods: ["open", "brave", "grin"],
  cloth(g, r) {
    rect(g, 11, 19, 20, 25, "green"); sleeves(g, "green");
    rect(g, 11, 26, 20, 27, "pants"); rect(g, 12, 28, 14, 29, r.skin); rect(g, 17, 28, 19, 29, r.skin);
    rect(g, 11, 30, 14, 30, "shirt"); rect(g, 17, 30, 20, 30, "shirt");
  },
  hat(g, r) {
    const T = r.T + 4;
    onMats(g, r.headMats, r.hx0 - 1, r.hx1 + 1, T, T + 1, "red");
    withOutline(g, (t) => { rect(t, r.hx0 - 3, T + 2, r.hx0 - 1, T + 2, "red"); rect(t, r.hx0 - 4, T + 3, r.hx0 - 3, T + 3, "red"); });
  },
  prop(g, { R }) { withOutline(g, (t) => { ell(t, R.x + 3.5, R.y - 1.5, 3.7, 3.7, "gold"); rect(t, R.x + 3, R.y - 7, R.x + 4, R.y - 6, "gold"); }); },
  detail(o, r) {
    const cx = r.R.x + 3, cy = r.R.y - 2;
    dot(o, [[cx - 1, cy - 1], [cx, cy - 1], [cx + 1, cy - 1], [cx - 1, cy], [cx + 1, cy], [cx - 1, cy + 1], [cx, cy + 1], [cx + 1, cy + 1], [cx + 2, cy], [cx - 2, cy], [cx, cy - 2], [cx, cy + 2]], "#ffffff");
    dot(o, [[cx, cy], [cx, cy - 1], [cx + 1, cy]], "#161b26");
    if (r.clothed) {
      dot(o, [[15, 19], [15, 20], [15, 21], [15, 22], [15, 23], [15, 24]], "#cfd6df");
      dot(o, [[11, 21], [11, 22], [20, 21], [20, 22]], "#ffffff");
      dot(o, [[13, 30], [18, 30]], "#e0534a");
    }
  },
};

export const pixelArtisan: ClassArt = {
  moods: ["wink", "smile", "star"],
  cloth(g) { rect(g, 11, 19, 20, 26, "navy"); sleeves(g, "navy", 22); rect(g, 12, 21, 19, 27, "apron"); },
  hat(g, r) {
    withOutline(g, (t) => { ell(t, 15, r.T + 3, hw(r) + 1, 3.2, "beret", (_x, y) => y <= r.T + 4); rect(t, 15, r.T - 1, 15, r.T - 1, "beret"); });
  },
  prop(g, { R }) {
    withOutline(g, (t) => ell(t, R.x + 3, R.y - 3, 4, 3, "wood"));
    withOutline(g, (t) => { rect(t, R.x + 6, R.y - 11, R.x + 6, R.y - 5, "wood"); rect(t, R.x + 6, R.y - 12, R.x + 6, R.y - 12, "red"); });
  },
  detail(o, r) {
    const { R } = r;
    dot(o, [[R.x + 1, R.y - 4]], "#e0534a"); dot(o, [[R.x + 3, R.y - 5]], "#4a78d6"); dot(o, [[R.x + 5, R.y - 4]], "#f2c14e"); dot(o, [[R.x + 2, R.y - 2]], "#3fae6a");
    dot(o, [[R.x + 4, R.y - 2]], "#75502a");
    if (r.clothed) { dot(o, [[13, 23], [18, 25], [16, 22]], "#e0534a"); dot(o, [[14, 26], [17, 22]], "#4a78d6"); }
  },
};
