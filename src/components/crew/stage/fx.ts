// 팩 열기 무대의 한 번 터지고 끝나는 효과(반짝이, 고리, 섬광, 어둠, 도장)와 카드 회전 적용, 진동.
// React 상태로 돌리지 않는다 — 프레임마다 transform 을 바꾸는 일이라 다시 그리면 끊긴다(fitin 무대와 같은 이유).
// 효과 층은 끝나면 꼭 뗀다: 투명해진 층도 GPU 메모리를 잡아 여러 장 열기에서 폰 웹뷰가 꺼졌다(fitin 2026-12-14).
import { FX_TONES, LAYOUT } from "@/components/crew/stage/constants";

/** 무대 하나가 쓰는 타이머를 한 번에 정리한다. 무대를 뗀 뒤 늦게 도는 타이머가 떨어진 DOM 을 건드리지 않게 */
export function createLife() {
  let alive = true;
  const timers = new Set<number>();
  const loops = new Set<number>();
  return {
    get alive() {
      return alive;
    },
    later(fn: () => void, ms: number) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (alive) fn();
      }, ms);
      timers.add(id);
    },
    every(fn: () => void, ms: number) {
      const id = window.setInterval(() => alive && fn(), ms);
      loops.add(id);
      return () => {
        window.clearInterval(id);
        loops.delete(id);
      };
    },
    end() {
      alive = false;
      timers.forEach((id) => window.clearTimeout(id));
      loops.forEach((id) => window.clearInterval(id));
    },
  };
}
export type Life = ReturnType<typeof createLife>;

/** 진동. 안 되는 기기(아이폰 사파리, 데스크톱)에서는 조용히 넘어간다 */
export function buzz(pattern: number | number[]) {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // 사용자가 아직 화면을 건드리지 않았으면 막힌다. 연출에는 지장이 없다
  }
}

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 효과 층을 붙이고 ms 뒤에 뗀다 */
export function addFx(st: HTMLElement, classes: readonly string[], ms: number): HTMLElement[] {
  const els = classes.map((c) => {
    const el = document.createElement("div");
    el.className = c;
    return el;
  });
  st.append(...els);
  window.setTimeout(() => els.forEach((el) => el.remove()), ms);
  return els;
}

const SPARK_PATH = "M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z";

/** 네 갈래 반짝이 하나. tone 은 --crew-fx-{n} 색 */
export function sparkAt(st: HTMLElement, x: number, y: number, tone: number, size: number, delayS = 0, lifeMs = 1400) {
  const el = document.createElement("div");
  el.className = `cs-spark cs-tone-${((tone % FX_TONES) + FX_TONES) % FX_TONES}`;
  el.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;animation-delay:${delayS}s`;
  el.innerHTML = `<svg viewBox="0 0 24 24"><path d="${SPARK_PATH}" fill="currentColor"/></svg>`;
  st.appendChild(el);
  window.setTimeout(() => el.remove(), lifeMs + delayS * 1000);
}

/** 아래에서 위로 오르는 빛가루 하나 */
export function dustAt(st: HTMLElement, x: number, y: number, delayS = 0, lifeMs = 2600) {
  const el = document.createElement("div");
  el.className = "cs-dust";
  el.style.cssText = `left:${x}px;top:${y}px;animation-delay:${delayS}s`;
  st.appendChild(el);
  window.setTimeout(() => el.remove(), lifeMs + delayS * 1000);
}

/** 무대 안 카드 중심과 반지름(카드 반폭, 반높이에 여유를 곱한 값) */
export function cardOrbit(st: HTMLElement) {
  const r = st.getBoundingClientRect();
  const cy = parseFloat(st.style.getPropertyValue("--cs-cy")) || r.height / 2;
  const hw = parseFloat(st.style.getPropertyValue("--cs-hw")) || LAYOUT.cardW / 2;
  const hh = parseFloat(st.style.getPropertyValue("--cs-hh")) || hw * 1.6;
  return { w: r.width, h: r.height, cx: r.width / 2, cy, rx: hw * LAYOUT.sparkReach, ry: hh * LAYOUT.sparkReach };
}

/** 카드 둘레에 반짝이를 고리로 피운다. tones 를 주면 그 색만 돈다 */
export function sparkRing(st: HTMLElement, n: number, opts: { spread?: number; delayStep?: number; delay?: number; tones?: readonly number[]; lifeMs?: number } = {}) {
  const o = cardOrbit(st);
  const { spread = 1, delayStep = 0.04, delay = 0, tones, lifeMs = 1800 } = opts;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
    const d = spread * (1 + Math.random() * 0.25);
    const tone = tones ? tones[i % tones.length] : i;
    sparkAt(st, o.cx + Math.cos(a) * o.rx * d, o.cy + Math.sin(a) * o.ry * d, tone, 14 + Math.random() * 16, delay + i * delayStep, lifeMs);
  }
}

export interface SpinState {
  rx: number;
  ry: number;
  vx: number;
  vy: number;
  dragging: boolean;
  /** 0 이면 가만, 1 이면 둥실 떠 있다 */
  idle: number;
}

/** 프레임마다 카드 기울기와 광택 위치를 적용한다. 광택은 넓은 층을 transform 으로 옮긴다(면을 다시 그리지 않게) */
/** 앞면이 정면을 똑바로 보고 있나(뒤집기 각 180, 끄덕 각 0) */
const facingFront = (s: SpinState) => ((s.ry % 360) + 360) % 360 === 180 && ((s.rx % 360) + 360) % 360 === 0;

/**
 * 돌림 각을 카드에 쓴다. fitin 의 "가만히 두면 둥실 떠서 기우뚱" 은 뺐다(2026-12-14 사용자 "카드가 너무 왔다 갔다 해서 읽기 피곤하고 흐려 보여").
 * 멈춰서 앞면을 보면 cs-flat 으로 3D 를 통째로 내린다 — 180도 두 번 돌린 판, translateZ 2px 가 남아 있으면
 * 크롬이 카드를 3D 층으로 그려 글자가 뭉갰다. 평평할 때는 transform 을 비운다
 */
export function applySpin(card: HTMLElement, s: SpinState, gloss: readonly HTMLElement[]) {
  const flat = s.idle >= 1 && facingFront(s);
  card.classList.toggle("cs-flat", flat);
  card.style.transform = flat ? "" : `rotateX(${s.rx}deg) rotateY(${s.ry}deg)`;
  if (flat) return;
  const sh = ((((s.ry + s.rx) % 360) + 360) % 360) / 3.6;
  const tx = `translateX(${(-sh * 4) / 3}%)`;
  for (const g of gloss) g.style.transform = tx;
}
