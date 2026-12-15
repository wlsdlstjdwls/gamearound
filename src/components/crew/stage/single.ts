// 한 장 열기(fitin showCard, reveal 을 옮겼다): 봉지에서 카드가 나오고 → 끌거나 눌러 뒤집으면 → 결과에 맞는 연출과 문구.
// - 새 카드: 고리와 반짝이, NEW 도장. 이미 가진 카드: '가진 카드' 도장과 받은 별.
// - 업그레이드: '가진 카드' 로 뒤집히고 "그런데 잠깐만요" → 두구두구 → 번쩍 레어.
// - 에픽으로 오름: 두구두구 끝에 큰 등장(EPIC 도장)을 이어 붙인다. 처음 얻은 시크릿 색: 바로 큰 등장(SECRET 도장) — fitin 규칙.
import { TIMING } from "@/components/crew/stage/constants";
import { bigStamp, gradeBefore, isBigReveal, revealCaption, upgradedCaption, type Caption } from "@/components/crew/stage/captions";
import type { Life } from "@/components/crew/stage/fx";
import { ambient, bigEntrance, revealBurst, runUpgrade } from "@/components/crew/stage/moments";
import { attachSpin, type SpinHandle } from "@/components/crew/stage/spin";
import { unwrap } from "@/components/crew/stage/tear";
import { CREW_MESSAGES as M } from "@/lib/crew/messages";
import type { OpenedCardDto } from "@/server/services/crew/dto";

export interface SingleParts {
  stage: HTMLElement;
  wrap: HTMLElement;
  card: HTMLElement;
  aura: HTMLElement | null;
  pack: HTMLElement | null;
}

export interface SingleHooks {
  /** 문구를 바꾼다. on 이 false 면 내려 두기만 한다(바꾼 뒤 띄운다) */
  say: (c: Caption | null, on: boolean) => void;
  /** 카드가 손에 들려 뒤집을 수 있게 됐다(뒤집기 안내를 띄운다) */
  onInHand: () => void;
  onRevealed: () => void;
  onUpgraded: () => void;
  onReady: () => void;
}

export function playSingle(p: SingleParts, res: OpenedCardDto, life: Life, opts: { fromPack: boolean; dir: number }, hooks: SingleHooks): { spin: SpinHandle; stop: () => void } {
  let locked = false;
  let stopAmbient: (() => void) | null = null;

  const reveal = () => {
    hooks.onRevealed();
    const rareNow = gradeBefore(res) > 0 || isBigReveal(res);
    if (rareNow) p.stage.classList.add("is-rare");
    p.wrap.classList.add("cs-cardwrap--pop");
    p.card.classList.add("cs-revealed");
    p.aura?.classList.add("cs-aura--on");
    revealBurst(p.stage, rareNow);
    hooks.say(revealCaption(res, M.stage.capSpin), false);
    life.later(() => hooks.say(null, true), TIMING.captionIn);
    stopAmbient = ambient(p.stage, life);

    if (res.outcome === "upgrade") {
      locked = true;
      life.later(() => {
        hooks.say(null, false);
        runUpgrade(p.stage, p.card, life, () => {
          hooks.onUpgraded();
          hooks.say(upgradedCaption(res, M.stage.capUpgradedSub), false);
          life.later(() => hooks.say(null, true), 300);
          const epic = res.grade === 2;
          if (epic) bigEntrance(p.stage, p.card, life, bigStamp(res));
          life.later(() => {
            locked = false;
            hooks.onReady();
          }, epic ? TIMING.bigReadyMs : TIMING.readyMs);
        });
      }, TIMING.upgradeDelay);
      return;
    }
    if (isBigReveal(res)) {
      bigEntrance(p.stage, p.card, life, bigStamp(res));
      life.later(hooks.onReady, TIMING.bigReadyMs);
      return;
    }
    life.later(hooks.onReady, TIMING.readyMs);
  };

  const spin = attachSpin(p.card, life, { onReveal: reveal, isLocked: () => locked });

  if (opts.fromPack && p.pack) {
    unwrap(p.pack, p.wrap, opts.dir, life, { card: TIMING.unwrapMs, dropDelay: TIMING.dropDelay, drop: TIMING.dropMs, squash: TIMING.squashMs }, hooks.onInHand);
  } else {
    // 건너뛰기, 움직임 줄이기: 봉지 없이 바로 앞면으로
    p.wrap.animate([{ transform: "translateY(120px) scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 900, easing: "cubic-bezier(.18,.9,.25,1.15)", fill: "both" });
    spin.showFront();
  }

  return {
    spin,
    stop() {
      spin.detach();
      stopAmbient?.();
    },
  };
}
