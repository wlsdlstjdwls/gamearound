// 팩 찢기(fitin 카드팩 무대 1단계를 옮겼다). 무대 어디서든 좌우로 민다 — 끝까지 가면 바로, 80% 넘게 찢고 놓아도 열린다.
// 덜 찢고 놓으면 다시 붙고 "끝까지 밀어야 열려요" 로 바뀐다. 누르기만 해도 저절로 찢긴다(손가락이 익숙하지 않은 사람).
// 찢긴 윗단은 위로 날아가고 종잇조각이 캔버스에서 튄다. clip-path 와 transform 만 바꿔 매 프레임 다시 그리는 면이 작다.
import { TEAR } from "@/components/crew/stage/constants";
import { addFx, buzz, type Life } from "@/components/crew/stage/fx";

export interface TearParts {
  stage: HTMLElement;
  wrap: HTMLElement;
  torn: HTMLElement;
  rest: HTMLElement;
  rip: HTMLElement;
  line: HTMLElement;
  canvas: HTMLCanvasElement;
}

/** 팩 폭(px). 그림의 viewBox 폭과 같다 */
const PW = 224;
/** 윗단 높이(px). 이 아래가 봉지 몸통이다 */
const TOP_H = 58;

export function attachTear(p: TearParts, life: Life, opts: { onOpen: (dir: number) => void; onRetry: () => void; isControl: (t: EventTarget | null) => boolean }) {
  let opened = false;
  let x0: number | null = null;
  let prog = 0;
  let dir = 1;
  let anim = 0;
  let lastStep = 0;

  const jag = (from: number, to: number) => {
    const n = Math.max(1, Math.round(Math.abs(to - from) / 6));
    return Array.from({ length: n + 1 }, (_, k) => `${from + ((to - from) * k) / n}px ${k % 2 ? TOP_H - 4 : TOP_H}px`).join(",");
  };
  const setTear = (v: number) => {
    prog = v;
    const x = dir > 0 ? v * PW : PW - v * PW;
    const a = Math.min(TEAR.maxTilt, v * 34) * dir;
    if (dir > 0) {
      p.torn.style.clipPath = v ? `polygon(0 0, ${x}px 0, ${jag(x, 0)})` : "inset(0 100% 0 0)";
      p.rest.style.clipPath = `inset(0 0 0 ${x}px)`;
      p.rip.style.clipPath = `inset(0 ${PW - x}px 0 0)`;
    } else {
      p.torn.style.clipPath = v ? `polygon(${x}px 0, ${PW}px 0, ${jag(PW, x)})` : "inset(0 0 0 100%)";
      p.rest.style.clipPath = `inset(0 ${PW - x}px 0 0)`;
      p.rip.style.clipPath = `inset(0 0 0 ${x}px)`;
    }
    p.torn.style.transformOrigin = `${x}px ${TOP_H}px`;
    p.torn.style.transform = `rotate(${a}deg) translateY(${-v * 4}px)`;
    p.line.style.opacity = String(1 - v * 1.6);
  };
  setTear(0);

  const easeOut = (k: number) => 1 - (1 - k) ** 3;
  const easeBack = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
  const tween = (from: number, to: number, ms: number, ease: (k: number) => number, done?: () => void) => {
    cancelAnimationFrame(anim);
    const t0 = performance.now();
    const step = (t: number) => {
      if (!life.alive) return;
      const k = Math.min(1, (t - t0) / ms);
      setTear(from + (to - from) * ease(k));
      if (k < 1) anim = requestAnimationFrame(step);
      else done?.();
    };
    step(t0);
  };

  // 종잇조각: 캔버스 하나에 그린다(조각마다 DOM 을 만들면 무겁다)
  const ctx = p.canvas.getContext("2d");
  type Shred = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; vr: number; light: boolean; life: number };
  let shreds: Shred[] = [];
  const ink = getComputedStyle(p.stage).getPropertyValue("--crew-fx-ink").trim();
  const paper = getComputedStyle(p.stage).getPropertyValue("--crew-fx-5").trim();
  const frame = getComputedStyle(p.stage).getPropertyValue("--crew-frame").trim();
  const burst = () => {
    const W = (p.canvas.width = p.stage.clientWidth * 2);
    p.canvas.height = p.stage.clientHeight * 2;
    const r = p.wrap.getBoundingClientRect();
    const s = p.stage.getBoundingClientRect();
    const cy = (r.top - s.top) * 2 + TOP_H;
    for (let i = 0; i < TEAR.shreds; i += 1) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 8 + Math.random() * 12;
      shreds.push({ x: W / 2 + (Math.random() - 0.5) * 380, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: 8 + Math.random() * 14, h: 5 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, light: i % 3 === 0, life: 1 });
    }
    const tick = () => {
      if (!life.alive || !ctx) return;
      ctx.clearRect(0, 0, p.canvas.width, p.canvas.height);
      shreds = shreds.filter((q) => q.life > 0);
      for (const q of shreds) {
        q.vy += 0.45;
        q.x += q.vx;
        q.y += q.vy;
        q.vx *= 0.98;
        q.rot += q.vr;
        q.life -= 0.012;
        ctx.save();
        ctx.globalAlpha = Math.min(1, q.life * 2);
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot);
        ctx.fillStyle = q.light ? paper : frame;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-q.w / 2, -q.h / 2);
        ctx.lineTo(q.w / 2, -q.h / 2 + 2);
        ctx.lineTo(q.w / 2 - 2, q.h / 2);
        ctx.lineTo(-q.w / 2 + 3, q.h / 2 - 1);
        ctx.closePath();
        ctx.fill();
        if (q.light) ctx.stroke();
        ctx.restore();
      }
      if (shreds.length) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const open = () => {
    if (opened) return;
    opened = true;
    x0 = null;
    cancelAnimationFrame(anim);
    setTear(1);
    p.wrap.classList.remove("cs-pack--idle", "cs-pack--seal");
    p.wrap.classList.add("cs-pack--opened");
    buzz(40);
    burst();
    const cur = getComputedStyle(p.torn).transform;
    const fling = p.torn.animate(
      [{ transform: cur }, { transform: `translate(${dir * 30}px, -70px) rotate(${dir * 34}deg)`, offset: 0.25 }, { transform: `translate(${dir * 110}px, -560px) rotate(${dir * 70}deg)` }],
      { duration: TEAR.flingMs, easing: "cubic-bezier(.2,.6,.3,1)", fill: "forwards" },
    );
    fling.onfinish = () => (p.torn.style.visibility = "hidden");
    addFx(p.stage, ["cs-beam"], 1400);
    p.wrap.animate([{ transform: "none" }, { transform: "scale(1.03, .97)" }, { transform: "none" }], { duration: 300, easing: "ease-out" });
    opts.onOpen(dir);
  };

  const down = (e: PointerEvent) => {
    if (opened || opts.isControl(e.target)) return;
    cancelAnimationFrame(anim);
    x0 = e.clientX;
    p.wrap.classList.remove("cs-pack--idle", "cs-pack--seal");
    try {
      p.stage.setPointerCapture(e.pointerId);
    } catch {
      // 이미 놓친 포인터
    }
  };
  const move = (e: PointerEvent) => {
    if (x0 == null || opened) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) < 3 && prog === 0) return;
    if (prog === 0) dir = dx >= 0 ? 1 : -1;
    const v = Math.max(0, Math.min(1, (dx * dir) / TEAR.fullPx));
    if (Math.floor(v * 10) !== lastStep) {
      lastStep = Math.floor(v * 10);
      buzz(6);
    }
    setTear(v);
    if (v >= 1) open();
  };
  const up = (e: PointerEvent) => {
    if (opened || x0 == null) return;
    const moved = Math.abs(e.clientX - x0) > TEAR.tapSlop;
    x0 = null;
    if (!moved) {
      dir = 1;
      return tween(0, 1, TEAR.tapMs, easeOut, open);
    }
    if (prog >= TEAR.autoOpen) return tween(prog, 1, TEAR.snapMs, easeOut, open);
    tween(prog, 0, TEAR.backMs, easeBack, () => {
      p.wrap.classList.add("cs-pack--seal");
      buzz(15);
      opts.onRetry();
      life.later(() => p.wrap.classList.add("cs-pack--idle"), 460);
    });
  };
  p.stage.addEventListener("pointerdown", down);
  p.stage.addEventListener("pointermove", move);
  p.stage.addEventListener("pointerup", up);
  p.stage.addEventListener("pointercancel", up);

  return {
    /** 건너뛰기: 찢는 연출 없이 연다 */
    skip() {
      if (opened) return;
      opened = true;
      opts.onOpen(1);
    },
    detach() {
      cancelAnimationFrame(anim);
      p.stage.removeEventListener("pointerdown", down);
      p.stage.removeEventListener("pointermove", move);
      p.stage.removeEventListener("pointerup", up);
      p.stage.removeEventListener("pointercancel", up);
    },
  };
}

/** 봉지 폭(px, stage.css 의 .cs-pack). 카드가 처음에 봉지 폭 안에 들어가도록 시작 크기를 정한다 */
const PACK_W = 224;
/** 봉지 안에 숨을 때 남길 폭 여백 비율. 딱 맞추면 봉지 가장자리 사이로 카드 모서리가 비쳤다 */
const HIDE_FIT = 0.94;
/** fitin 의 카드 시작 크기. 우리 카드가 봉지보다 커서 폭에 맞춘 크기가 이보다 작으면 그 크기를 쓴다 */
const FITIN_START = 0.84;
/** 카드 아랫변을 봉지 바닥에서 이만큼(px) 위에 둔다. 봉지 아래로 카드가 비치지 않게 */
const BOTTOM_GAP = 8;
/** 카드가 봉지 안 제자리에서 기다리는 몫(카드 장면 시간 비율). fitin 은 .3 이지만 우리 카드가 봉지보다 커서,
 *  봉지가 아래로 충분히 빠지기 전에 커지면 봉지 옆으로 삐져나왔다 — 봉지가 절반쯤 빠질 때까지 기다린다 */
const HOLD = 0.5;
/** 기다리는 동안 카드가 서서히 보이는 몫(fitin .3) */
const FADE = 0.3;

/**
 * 봉지가 열린 뒤 카드가 나오는 장면 — fitin 카드팩 무대 unwrap 을 다시 옮겼다(2026-12-15 사용자 "봉지 빠지는 연출 fitin-app 참고").
 * fitin 주석 그대로: "카드는 봉지 안 제자리에 있고, 봉지만 기울며 아래로 빠지고 흐려진다".
 *   봉지: (찢을 때 살짝 눌린 뒤) 아랫변을 축으로(transform-origin 50% 100%) 뒤로 넘어가며 아래로 빠지고 흐려진다(.3초 뒤, .95초).
 *   카드: 봉지 뒤(z 가 봉지보다 아래) 제자리에서 작게 기다리다가, 봉지가 빠지면 제 크기로 커진다.
 * fitin 과 다른 점은 둘뿐이다: 카드 시작 크기를 봉지 폭에 맞추고(우리 카드가 봉지보다 크다), 카드 윗부분은 찢긴 입 위로
 * 나와 있게 아랫변을 봉지 바닥에 맞춘다 — 봉지에 꽂힌 채 보이다가 봉지만 빠진다. 기다리는 몫(HOLD)도 위 이유로 늘렸다.
 * 앞선 판(카드가 입으로 솟아오르기, 바로 커지기)은 "어색하다", "봉지를 뚫고 나온다" 로 거절됐다.
 */
export function unwrap(pack: HTMLElement, target: HTMLElement, dir: number, life: Life, ms: { card: number; dropDelay: number; drop: number; squash: number }, done: () => void) {
  const st = target.parentElement!;
  const num = (n: string) => parseFloat(st.style.getPropertyValue(n)) || 0;
  const k = num("--cs-k") || 1;
  const pk = num("--cs-pk") || 1;
  const s0 = Math.min(FITIN_START, ((PACK_W * pk) / (target.offsetWidth * k)) * HIDE_FIT);
  const P = pack.getBoundingClientRect();
  const T = target.getBoundingClientRect();
  // 카드 아랫변을 봉지 바닥 조금 위에, 가로 가운데는 봉지 가운데에
  const dy = P.bottom - BOTTOM_GAP * pk - (T.height * s0) / 2 - (T.top + T.height / 2);
  const dx = P.left + P.width / 2 - (T.left + T.width / 2);
  const start = `translate(${dx / k}px, ${dy / k}px) scale(${s0})`;
  pack.style.zIndex = "6";
  target.style.zIndex = "2";
  const rise = target.animate(
    [
      { transform: start, opacity: 0, offset: 0 },
      { transform: start, opacity: 1, offset: FADE },
      { transform: start, opacity: 1, offset: HOLD, easing: "cubic-bezier(.3,.7,.3,1)" },
      { transform: "none", opacity: 1, offset: 1 },
    ],
    { duration: ms.card, fill: "both" },
  );
  // 처음 눌림은 찢을 때(open) 이미 한 번 했다 — fitin 도 unwrap 에서 다시 누르지 않는다
  pack.style.transformOrigin = "50% 100%";
  pack.animate(
    [
      { transform: "perspective(700px) translateY(0) rotateX(0) scale(1)", opacity: 1 },
      { transform: `perspective(700px) translateY(520px) rotateX(26deg) rotate(${dir * 4}deg) scale(.92)`, opacity: 0 },
    ],
    { duration: ms.drop, delay: ms.dropDelay, easing: "cubic-bezier(.45,0,.75,.5)", fill: "forwards" },
  );
  life.later(() => {
    pack.style.display = "none";
    target.style.zIndex = "7";
    // 끝 상태(transform none)는 원래 모습과 같다. 채움(fill)을 남겨 두면 돌리기 쪽 transform 과 겹칠 수 있어 거둔다
    rise.cancel();
    buzz(20);
    done();
  }, Math.max(ms.card, ms.dropDelay + ms.drop));
}
