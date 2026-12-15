// 3D 카드 돌리기(fitin 카드팩 무대의 showCard, loop 를 옮겼다). 팩에서 나온 카드와 도감 크게 보기가 같이 쓴다.
// - 처음(뒷면)에는 끌거나 누르면 반 바퀴만 돌아 앞면에서 멈춘다. 그 뒤로는 끄는 대로 돌고 놓으면 관성으로 돌다 멈춘다.
// - 앞면이 보이는 순간 onReveal 을 한 번 부른다. 가만히 두면 둥실 떠 있다(idle).
// - 잠금(isLocked) 동안은 돌리지 않는다 — 업그레이드 두구두구 중에 카드를 뒤집으면 연출이 뒷면에서 터졌다(fitin 2026-12-12).
import { SPIN } from "@/components/crew/stage/constants";
import { applySpin, buzz, type Life, type SpinState } from "@/components/crew/stage/fx";

export interface SpinHandle {
  /** 앞면으로 돌린다(건너뛰기) */
  showFront: () => void;
  isIdle: () => boolean;
  detach: () => void;
}

const nearest = (a: number) => Math.round(a / 180) * 180;

export function attachSpin(card: HTMLElement, life: Life, opts: { front?: boolean; onReveal?: () => void; isLocked?: () => boolean }): SpinHandle {
  const s: SpinState = { rx: 0, ry: opts.front ? 180 : 0, vx: 0, vy: 0, dragging: false, idle: 0 };
  const gloss = [...card.querySelectorAll<HTMLElement>(".cs-gloss")];
  let revealed = Boolean(opts.front);
  let firstDone = Boolean(opts.front);
  let tapFlip = false;
  let target = 0;
  let lastX = 0;
  let lastY = 0;
  let lastT = 0;
  let moved = 0;
  let frame = 0;

  const firstFlip = (sign: number) => {
    target = Math.round(s.ry / 360) * 360 + 180 * sign;
    tapFlip = true;
    s.vx = 0;
    s.vy = 0;
    buzz(10);
  };

  const down = (e: PointerEvent) => {
    if ((!firstDone && tapFlip) || opts.isLocked?.()) return;
    s.dragging = true;
    tapFlip = false;
    moved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = performance.now();
    s.vx = 0;
    s.vy = 0;
    try {
      card.setPointerCapture(e.pointerId);
    } catch {
      // 이미 놓친 포인터
    }
  };
  const move = (e: PointerEvent) => {
    if (!s.dragging) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastT);
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (!firstDone) {
      if (!tapFlip && moved > SPIN.tapSlop) {
        s.dragging = false;
        firstFlip(Math.sign(dx) || 1);
      }
      return;
    }
    s.ry += dx * SPIN.dragGain;
    s.rx -= dy * SPIN.dragGain;
    s.vy = ((dx * SPIN.dragGain) / dt) * 16;
    s.vx = ((-dy * SPIN.dragGain) / dt) * 16;
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = now;
  };
  const up = () => {
    const was = s.dragging;
    s.dragging = false;
    if (!firstDone) {
      if (was && !tapFlip) firstFlip(1);
      return;
    }
    if (moved < SPIN.tapSlop) {
      target = nearest(s.ry) + 180;
      tapFlip = true;
      s.vx = 0;
      s.vy = 0;
    }
  };
  card.addEventListener("pointerdown", down);
  card.addEventListener("pointermove", move);
  card.addEventListener("pointerup", up);
  card.addEventListener("pointercancel", up);

  const loop = () => {
    if (!life.alive) return;
    if (!s.dragging) {
      if (tapFlip) {
        const tx = Math.round(s.rx / 360) * 360;
        s.ry += (target - s.ry) * SPIN.flipEase;
        s.rx += (tx - s.rx) * SPIN.flipEase;
        if (Math.abs(target - s.ry) < 0.4 && Math.abs(tx - s.rx) < 0.4) {
          s.ry = target;
          s.rx = tx;
          tapFlip = false;
          if (revealed) firstDone = true;
        }
      } else if (firstDone && Math.abs(s.vx) + Math.abs(s.vy) > SPIN.stopSpeed) {
        s.ry += s.vy;
        s.rx += s.vx;
        s.vy *= SPIN.friction;
        s.vx *= SPIN.friction;
      } else {
        // 멈추면 가까운 앞면(또는 아직 안 뒤집었으면 가까운 면)으로 돌아온다
        const ty = revealed ? Math.round((s.ry - 180) / 360) * 360 + 180 : nearest(s.ry);
        const tx = Math.round(s.rx / 360) * 360;
        s.ry += (ty - s.ry) * SPIN.settleEase;
        s.rx += (tx - s.rx) * SPIN.settleEase;
        if (Math.abs(ty - s.ry) < SPIN.snapDeg) s.ry = ty;
        if (Math.abs(tx - s.rx) < SPIN.snapDeg) s.rx = tx;
        s.vx = 0;
        s.vy = 0;
      }
    }
    const still = firstDone && !s.dragging && !tapFlip && Math.abs(s.vx) + Math.abs(s.vy) < SPIN.stopSpeed;
    s.idle = Math.max(0, Math.min(1, s.idle + (still ? SPIN.idleIn : -SPIN.idleOut)));
    applySpin(card, s, gloss);
    // 앞면이 이쪽을 보기 시작한 순간(두 축의 코사인 곱이 음수로 넘어감)
    if (!revealed && Math.cos((s.ry * Math.PI) / 180) * Math.cos((s.rx * Math.PI) / 180) < -0.2) {
      revealed = true;
      opts.onReveal?.();
    }
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);

  return {
    showFront() {
      target = 180;
      tapFlip = true;
    },
    isIdle: () => s.idle > 0.5,
    detach() {
      cancelAnimationFrame(frame);
      card.removeEventListener("pointerdown", down);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerup", up);
      card.removeEventListener("pointercancel", up);
    },
  };
}
