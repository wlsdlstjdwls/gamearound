// 여러 장 열기의 카드 묶음(fitin showBulk 를 옮겼다). 맨 위 카드를 옆으로 밀거나 눌러 한 장씩 넘긴다.
// - 끄는 동안 카드가 손가락을 따라 기울고 광택이 움직인다. 다음 카드는 바로 아래에 앞면으로 보인다.
// - 새 레어는 미리 보이지 않게 뒷면으로 놓였다가, 차례가 오면 무대가 어두워지고 그 자리에서 뒤집히며 번쩍 드러난다.
// - 업그레이드는 두구두구가 끝날 때까지 넘기지 않는다(건너뛰기만, fitin 2026-12-12).
// - 다 넘기면 onFinish. 문구와 장 수는 React 가 그리고, 여기서는 알려 주기만 한다.
import { DECK, DRUM_BUZZ, TIMING } from "@/components/crew/stage/constants";
import { addFx, applySpin, buzz, sparkAt, cardOrbit, type Life, type SpinState } from "@/components/crew/stage/fx";
import { upgradeBurst } from "@/components/crew/stage/moments";
import { isBigReveal } from "@/components/crew/stage/captions";
import type { OpenedCardDto } from "@/server/services/crew/dto";

export interface DeckHooks {
  /** i 번째 카드가 맨 위에 섰다(장 수, 문구를 바꾼다). phase: 공개 순간, 업그레이드 끝 */
  onShow: (i: number, phase: "reveal" | "upgraded") => void;
  onHideCaption: () => void;
  /** 업그레이드 카드가 레어로 바뀌는 순간(카드 앞면을 레어로 다시 그린다) */
  onUpgraded: (i: number) => void;
  onDark: (on: boolean) => void;
  onFinish: () => void;
  isControl: (t: EventTarget | null) => boolean;
}

export function attachDeck(st: HTMLElement, dks: HTMLElement[], list: readonly OpenedCardDto[], life: Life, hooks: DeckHooks) {
  const n = list.length;
  const cards = dks.map((d) => d.querySelector<HTMLElement>(".cs-card")!);
  const glosses = cards.map((c) => [...c.querySelectorAll<HTMLElement>(".cs-gloss")]);
  const hidden = (i: number) => isBigReveal(list[i]);
  // 돌림 기준각: 180 = 앞면. 새 레어는 뒷면(0)으로 놓였다가 차례에 뒤집힌다
  const baseRy: number[] = list.map((_, i) => (hidden(i) ? 0 : 180));
  let cur = 0;
  let finished = false;
  let busy = false;
  let lock = false;
  let on = false;
  let rareStop: (() => void) | null = null;
  const tilt = { rx: 0, ry: 0, tx: 0, ty: 0 };
  const spin: SpinState = { rx: 0, ry: 180, vx: 0, vy: 0, dragging: false, idle: 0 };

  const place = () => {
    dks.forEach((d, i) => {
      const depth = i - cur;
      d.style.zIndex = String(n - i);
      if (depth < 0) return;
      d.style.display = depth > DECK.maxDepth ? "none" : "";
      d.classList.toggle("cs-dk--rest", depth > 0);
      const hide = depth > 2 || (depth > 0 && hidden(i));
      d.style.transform = depth === 0 ? "" : `translateY(${depth * DECK.depthY}px) scale(${1 - depth * DECK.depthScale})`;
      d.style.opacity = hide ? "0" : "1";
    });
  };
  // 차례를 기다리는 카드도 앞면이면 평평하게 둔다(뒷면으로 숨긴 새 레어만 3D)
  cards.forEach((c, i) => {
    c.classList.toggle("cs-flat", baseRy[i] === 180);
    c.style.transform = baseRy[i] === 180 ? "" : `rotateY(${baseRy[i]}deg)`;
  });

  let frame = 0;
  const tiltLoop = () => {
    if (!life.alive || finished) return;
    tilt.rx += (tilt.tx - tilt.rx) * 0.2;
    tilt.ry += (tilt.ty - tilt.ry) * 0.2;
    const c = cards[cur];
    if (c && !c.classList.contains("cs-charge")) {
      // 손을 떼고 기울기가 돌아오면 딱 붙여 평평하게 그린다(fx.applySpin 의 cs-flat)
      const rest = !dragging() && Math.abs(tilt.rx) + Math.abs(tilt.ry) < 0.3;
      if (rest) Object.assign(tilt, { rx: 0, ry: 0 });
      spin.idle = rest ? 1 : 0;
      spin.rx = tilt.rx;
      spin.ry = baseRy[cur] + tilt.ry;
      applySpin(c, spin, glosses[cur]);
    }
    frame = requestAnimationFrame(tiltLoop);
  };

  const present = (i: number) => {
    const item = list[i];
    const c = cards[i];
    hooks.onHideCaption();
    if (hidden(i)) {
      hooks.onDark(true);
      buzz(30);
      life.later(() => {
        if (finished || cur !== i) return;
        const t0 = performance.now();
        let shown = false;
        const flip = (now: number) => {
          if (!life.alive || finished || cur !== i) return;
          const k = Math.min(1, (now - t0) / TIMING.rareFlipMs);
          // 살짝 넘쳤다가 앞면에 멈춘다
          baseRy[i] = 180 * (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
          if (!shown && baseRy[i] >= 90) {
            shown = true;
            c.classList.add("cs-revealed");
            addFx(st, ["cs-flash"], 800);
            buzz([70, 40, 70, 40, 160]);
            hooks.onShow(i, "reveal");
          }
          if (k < 1) requestAnimationFrame(flip);
          else baseRy[i] = 180;
        };
        requestAnimationFrame(flip);
      }, TIMING.rareDark);
      // 차례 동안 둘레에 은은한 반짝이
      rareStop = life.every(() => {
        if (finished || cur !== i) return rareStop?.();
        const o = cardOrbit(st);
        const a = Math.random() * Math.PI * 2;
        sparkAt(st, o.cx + Math.cos(a) * o.rx * 1.15, o.cy + Math.sin(a) * o.ry * 1.1, Math.floor(Math.random() * 6), 8 + Math.random() * 10, 0, 1300);
      }, TIMING.rareSparkEvery);
      return;
    }
    life.later(() => {
      if (finished || cur !== i) return;
      c.classList.add("cs-revealed");
      buzz([20, 30, 40]);
    }, 80);
    hooks.onShow(i, "reveal");
    if (item.outcome !== "upgrade") return;
    lock = true;
    life.later(() => {
      if (finished || cur !== i) return;
      tilt.tx = 0;
      tilt.ty = 0;
      c.classList.add("cs-charge");
      buzz(DRUM_BUZZ);
      life.later(() => {
        c.classList.remove("cs-charge");
        c.classList.add("cs-upgraded");
        hooks.onUpgraded(i);
        if (finished || cur !== i) return;
        upgradeBurst(st, c, life);
        hooks.onShow(i, "upgraded");
        life.later(() => cur === i && (lock = false), 900);
      }, TIMING.drumMs);
    }, 80 + TIMING.upgradeDelay);
  };

  const next = (dir: number) => {
    if (finished || busy || lock) return;
    busy = true;
    const i = cur;
    const d = dks[i];
    const k = parseFloat(st.style.getPropertyValue("--cs-k")) || 1;
    const fly = d.animate(
      [{ transform: d.style.transform || "none", opacity: 1 }, { transform: `translate(${(dir * DECK.flyX) / k}px, -40px) rotate(${dir * 24}deg)`, opacity: 0 }],
      { duration: TIMING.deckFlyMs, easing: "cubic-bezier(.4,0,.8,.6)", fill: "forwards" },
    );
    buzz(12);
    hooks.onHideCaption();
    Object.assign(tilt, { rx: 0, ry: 0, tx: 0, ty: 0 });
    if (hidden(i)) hooks.onDark(false);
    rareStop?.();
    fly.onfinish = () => {
      fly.cancel();
      d.style.display = "none";
    };
    cur += 1;
    place();
    life.later(() => {
      busy = false;
      if (finished) return;
      if (cur >= n) finish();
      else present(cur);
    }, hidden(Math.min(cur, n - 1)) ? TIMING.deckNextRare : TIMING.deckNext);
  };

  let px0: number | null = null;
  const dragging = () => px0 != null;
  let py0 = 0;
  let pt0 = 0;
  let pid = -1;
  const down = (e: PointerEvent) => {
    if (!on || finished || busy || lock || hooks.isControl(e.target)) return;
    px0 = e.clientX;
    py0 = e.clientY;
    pt0 = performance.now();
    pid = e.pointerId;
    dks[cur].getAnimations().forEach((a) => a.cancel());
    dks[cur].style.transition = "none";
    try {
      st.setPointerCapture(e.pointerId);
    } catch {
      // 이미 놓친 포인터
    }
  };
  const move = (e: PointerEvent) => {
    if (px0 == null || e.pointerId !== pid || finished) return;
    const dx = e.clientX - px0;
    const dy = e.clientY - py0;
    const k = parseFloat(st.style.getPropertyValue("--cs-k")) || 1;
    dks[cur].style.transform = `translate(${dx / k}px, ${(dy * 0.35) / k}px) rotate(${dx * 0.05}deg)`;
    tilt.ty = Math.max(-DECK.maxTiltY, Math.min(DECK.maxTiltY, dx * DECK.tiltGain));
    tilt.tx = Math.max(-DECK.maxTiltX, Math.min(DECK.maxTiltX, -dy * DECK.tiltGain));
  };
  const up = (e: PointerEvent) => {
    if (px0 == null || e.pointerId !== pid) return;
    const dx = e.clientX - px0;
    const dy = e.clientY - py0;
    const v = Math.abs(dx) / Math.max(1, performance.now() - pt0);
    px0 = null;
    const d = dks[cur];
    d.style.transition = "";
    tilt.tx = 0;
    tilt.ty = 0;
    if (Math.abs(dx) + Math.abs(dy) < DECK.tapSlop) return next(-1);
    if (Math.abs(dx) > DECK.swipePx || (Math.abs(dx) > DECK.flickPx && v > DECK.flickSpeed)) return next(Math.sign(dx));
    const from = d.style.transform || "none";
    d.style.transform = "";
    d.animate([{ transform: from }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.3,1.5,.5,1)" });
  };
  st.addEventListener("pointerdown", down);
  st.addEventListener("pointermove", move);
  st.addEventListener("pointerup", up);
  st.addEventListener("pointercancel", up);

  const finish = () => {
    if (finished) return;
    finished = true;
    rareStop?.();
    hooks.onDark(false);
    hooks.onFinish();
  };

  place();
  frame = requestAnimationFrame(tiltLoop);

  return {
    /** 카드 묶음이 봉지에서 다 올라온 뒤 부른다 */
    start() {
      if (finished) return;
      on = true;
      present(0);
    },
    finish,
    detach() {
      cancelAnimationFrame(frame);
      st.removeEventListener("pointerdown", down);
      st.removeEventListener("pointermove", move);
      st.removeEventListener("pointerup", up);
      st.removeEventListener("pointercancel", up);
    },
  };
}
