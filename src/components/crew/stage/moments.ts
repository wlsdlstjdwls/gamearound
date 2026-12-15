// 결과마다 한 번 터지는 연출 묶음(fitin 카드팩 무대의 공개, 업그레이드, 큰 등장을 우리 등급에 맞춰 옮겼다).
// 우리 등급은 일반, 레어 둘뿐이라 fitin 의 "에픽 큰 등장" 을 새 레어에 쓴다 — 레어가 가장 높은 등급이라 가장 크게 반긴다.
// 카드 클래스(cs-charge, cs-upgraded, cs-rarepop)는 stage.css 가 그린다. 색 띠, 꽉 찬 색면은 쓰지 않는다(전역 지시).
import { DRUM_BUZZ, TIMING } from "@/components/crew/stage/constants";
import { addFx, buzz, cardOrbit, dustAt, sparkAt, sparkRing, type Life } from "@/components/crew/stage/fx";

const SILVER_TONES = [5, 3, 5, 4] as const;

/** 앞면이 보이는 순간: 고리 두 겹과 둘레 반짝이. 레어는 무지개 반짝이가 더 많다 */
export function revealBurst(st: HTMLElement, rare: boolean) {
  buzz(rare ? [40, 40, 40, 40, 90] : [30, 40, 70]);
  addFx(st, ["cs-ring", "cs-ring cs-ring--late"], 900);
  sparkRing(st, rare ? 20 : 12, { delayStep: 0.05, tones: rare ? undefined : SILVER_TONES });
}

/**
 * 큰 등장(새 레어). 무대가 잠깐 어두워졌다가 무지개 고리 두 번, 흰 섬광, 크게 찍히는 RARE, 카드가 툭 커지고 반짝이 물결.
 * sparks 가 false 면 반짝이는 같이 터지는 다른 연출(업그레이드 터짐)에 맡긴다
 */
export function bigEntrance(st: HTMLElement, card: HTMLElement, life: Life, stampText: string, sparks = true) {
  addFx(st, ["cs-dim"], 1100);
  buzz(30);
  life.later(() => {
    const fx = addFx(st, ["cs-rring", "cs-rring cs-rring--late", "cs-flash", "cs-bigstamp"], 1700);
    fx[3].textContent = stampText;
    card.classList.add("cs-upgraded", "cs-rarepop");
    buzz([70, 40, 70, 40, 180]);
    if (!sparks) return;
    sparkRing(st, 12, { delayStep: 0.015, lifeMs: 2200 });
    sparkRing(st, 12, { spread: 1.4, delay: 0.25, delayStep: 0.015, lifeMs: 2200 });
  }, TIMING.bigDelay);
}

/** 업그레이드: 두구두구(점점 빨라지는 콩콩, 테두리에 흰빛이 차오름) 뒤 번쩍하며 레어로. done 은 레어로 바뀐 순간 */
export function runUpgrade(st: HTMLElement, card: HTMLElement, life: Life, done: () => void) {
  card.classList.add("cs-charge");
  buzz(DRUM_BUZZ);
  life.later(() => {
    card.classList.remove("cs-charge");
    card.classList.add("cs-upgraded");
    st.classList.add("is-rare");
    buzz([60, 40, 120]);
    addFx(st, ["cs-flash"], 800);
    sparkRing(st, 20, { delayStep: 0.03, lifeMs: 2000 });
    done();
  }, TIMING.drumMs);
}

/**
 * 여러 장 열기에서 등급이 오르는 순간(fitin 2026-12-12 "업그레이드 효과가 약하다, 빵빠레는 안 된다").
 * 화면 전체 축하는 넣지 않고 카드 둘레에서만 세게 터진다: 섬광, 충격파 고리 세 겹, 카드 튕김, 무대 흔들림, 반짝이 두 물결, 빛가루
 */
export function upgradeBurst(st: HTMLElement, card: HTMLElement, life: Life) {
  addFx(st, ["cs-flash cs-flash--up", "cs-ring cs-ring--up", "cs-ring cs-ring--up cs-ring--late", "cs-ring cs-ring--up cs-ring--last"], 1600);
  card.classList.add("cs-rarepop");
  life.later(() => card.classList.remove("cs-rarepop"), 950);
  st.animate(
    [{ translate: "0 0" }, { translate: "-6px 3px" }, { translate: "6px -2px" }, { translate: "-4px 2px" }, { translate: "3px -1px" }, { translate: "0 0" }],
    { duration: 380, easing: "ease-out" },
  );
  buzz([80, 40, 80, 40, 200]);
  sparkRing(st, 10, { delayStep: 0.012, tones: SILVER_TONES });
  sparkRing(st, 10, { spread: 1.35, delay: 0.22, delayStep: 0.012, tones: SILVER_TONES });
  const o = cardOrbit(st);
  for (let i = 0; i < 10; i += 1) dustAt(st, o.cx + (Math.random() - 0.5) * o.rx * 1.6, o.cy + o.ry * (0.6 + Math.random() * 0.4), 0.1 + Math.random() * 0.6, 2600);
}

/**
 * 공개 뒤: 카드 둘레(카드 밖)에 반짝이가 피었다 진다. 레어는 빛가루가 오른다. 멈춤 함수를 돌려준다.
 * 앞면을 주기적으로 훑던 빛(fitin)은 뺐다 — 글자 위를 지나가 읽기를 끊었다(2026-12-14 사용자)
 */
export function ambient(st: HTMLElement, life: Life) {
  const stopSpark = life.every(() => {
    const o = cardOrbit(st);
    const a = Math.random() * Math.PI * 2;
    const rare = st.classList.contains("is-rare");
    const tone = rare ? Math.floor(Math.random() * 6) : SILVER_TONES[Math.floor(Math.random() * SILVER_TONES.length)];
    const d = 0.95 + Math.random() * 0.2;
    sparkAt(st, o.cx + Math.cos(a) * o.rx * d, o.cy + Math.sin(a) * o.ry * d, tone, 8 + Math.random() * 12, 0, 1200);
    if (rare) dustAt(st, o.cx + (Math.random() - 0.5) * o.rx * 1.8, o.cy + o.ry * (0.7 + Math.random() * 0.3));
  }, TIMING.sparkleEvery);
  return stopSpark;
}

