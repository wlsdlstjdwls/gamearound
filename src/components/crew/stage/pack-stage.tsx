"use client";
// 팩 열기 무대(2026-12-14, fitin-app 카드팩 무대를 옮겼다 — 사용자 "fitin-app 참고해서 한 거 맞냐, 이벤트가 왜 이렇게 다르냐").
// 흐름: 팩을 밀어 찢는다 → 카드가 봉지에서 나온다 → 끌거나 눌러 뒤집는다 → 결과 연출과 문구 → 아래 단추(프로필, 한 번 더 열기).
// 여러 장은 카드 묶음을 한 장씩 넘긴 뒤 결과 모음으로 바뀐다. 건너뛰기는 언제든 끝으로 간다.
// 누른 순간 화면이 먼저 바뀐다(규약 6장): 서버 결과를 기다리는 동안에도 팩은 바로 서 있고 찢을 수 있다. 결과가 늦으면 찢은 채 기다린다.
// 프레임마다 움직이는 것(찢기, 돌리기, 효과 층)은 stage/*.ts 가 DOM 을 직접 만진다. 여기서는 단계, 문구, 단추만 상태로 둔다.
// 그래서 무대 root 와 카드 요소의 className, style 은 React 가 바꾸지 않게 고정해 둔다(덮어쓰면 붙여 둔 클래스가 날아간다).
import { crewPixelFont } from "@/components/crew/pixel-font";
import "@/components/crew/stage/stage.css";
import "@/components/crew/stage/stage-card.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CrewTileFace } from "@/components/crew/crew-tile";
import { bulkCaption, gradeBefore, isGain, revealCaption, stampFor, upgradedCaption, type Caption } from "@/components/crew/stage/captions";
import { TIMING } from "@/components/crew/stage/constants";
import { attachDeck } from "@/components/crew/stage/deck";
import { createLife, reducedMotion, type Life } from "@/components/crew/stage/fx";
import { fitStage, measureCards } from "@/components/crew/stage/layout";
import { StagePack } from "@/components/crew/stage/pack-art";
import { playSingle } from "@/components/crew/stage/single";
import { SpinCard } from "@/components/crew/stage/spin-card";
import { attachTear, unwrap } from "@/components/crew/stage/tear";
import { Button } from "@/components/ui/button";
import { crewCard } from "@/lib/crew/catalog";
import type { CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import type { OpenedCardDto } from "@/server/services/crew/dto";

const S = M.stage;
type Phase = "pack" | "single" | "deck" | "grid";
/** 묶음 끝 칸의 도장: 오른 등급, 시크릿 색, 새 카드 */
const gainStamp = (r: OpenedCardDto) => (r.outcome === "upgrade" ? (r.grade === 2 ? S.stampEpic : S.stampRare) : r.shiny ? S.stampSecret : S.stampNew);
const isControl = (t: EventTarget | null) => (t as Element | null)?.closest?.(".cs-skip, .cs-gtile") != null;

export interface PackStageProps {
  pending: number;
  results: readonly OpenedCardDto[] | null;
  packsLeft: number;
  isProfile: (code: string, shiny: boolean) => boolean;
  onSetProfile: (code: OpenedCardDto["code"], shiny: boolean) => void;
  onAgain: (count: number) => void;
  onClose: () => void;
  onCardTap: (card: OpenedCardDto, grade: CrewGrade) => void;
}

export function PackStage({ pending, results, packsLeft, isProfile, onSetProfile, onAgain, onClose, onCardTap }: PackStageProps) {
  const st = useRef<HTMLDivElement>(null);
  const pack = useRef<HTMLDivElement>(null);
  const torn = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  const rip = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const aura = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const life = useRef<Life | null>(null);
  const cardH = useRef<number | undefined>(undefined);
  const tear = useRef<ReturnType<typeof attachTear> | null>(null);
  const skipNow = useRef<(() => void) | null>(null);

  const [openDir, setOpenDir] = useState<number | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [phase, setPhase] = useState<Phase>("pack");
  const [tearHint, setTearHint] = useState<string>(S.hintTear);
  const [inHand, setInHand] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [caption, setCaption] = useState<(Caption & { on: boolean }) | null>(null);
  const [ready, setReady] = useState(false);
  const [raised, setRaised] = useState<ReadonlySet<number>>(new Set());
  const [count, setCount] = useState("");

  const list = results ?? [];
  const bulk = list.length > 1 || (!results && pending > 1);
  // 오른 카드는 두구두구가 끝나기 전까지 오르기 전 등급으로 보인다. 별로 바뀐 결과의 등급은 이미 가진 등급이다(lib/crew/draw)
  const shownGrade = (i: number): CrewGrade => (raised.has(i) ? list[i].grade : gradeBefore(list[i]));
  const say = (c: Caption | null, on: boolean) => setCaption((prev) => (c ? { ...c, on } : prev && { ...prev, on }));

  // 붙일 때: 수명, 배율, 찢기
  useEffect(() => {
    const stage = st.current!;
    const l = createLife();
    life.current = l;
    fitStage(stage);
    const ro = new ResizeObserver(() => fitStage(stage, cardH.current));
    ro.observe(stage);
    const t = attachTear(
      { stage, wrap: pack.current!, torn: torn.current!, rest: rest.current!, rip: rip.current!, line: line.current!, canvas: canvas.current! },
      l,
      { onOpen: setOpenDir, onRetry: () => setTearHint(S.hintTearMore), isControl },
    );
    tear.current = t;
    // 움직임 줄이기: 찢기, 봉지, 카드 묶음을 건너뛰고 바로 결과로
    if (reducedMotion())
      l.later(() => {
        setSkipped(true);
        if (pack.current) pack.current.style.display = "none";
        t.skip();
      }, 0);
    return () => {
      l.end();
      ro.disconnect();
      t.detach();
    };
  }, []);

  // 찢었고 결과가 왔으면 카드(또는 묶음, 건너뛴 여러 장은 결과 모음)로
  useEffect(() => {
    if (openDir == null || !results || phase !== "pack") return;
    const next: Phase = results.length === 1 ? "single" : skipped ? "grid" : "deck";
    const id = window.setTimeout(() => setPhase(next), skipped ? 0 : TIMING.afterOpen);
    return () => window.clearTimeout(id);
  }, [openDir, results, phase, skipped]);

  // 한 장
  useEffect(() => {
    if (phase !== "single" || !results) return;
    const stage = st.current!;
    cardH.current = measureCards(wrap.current!);
    fitStage(stage, cardH.current);
    const run = playSingle(
      { stage, wrap: wrap.current!, card: card.current!, aura: aura.current, pack: pack.current },
      results[0],
      life.current!,
      { fromPack: !skipped, dir: openDir ?? 1 },
      { say, onInHand: () => setInHand(true), onRevealed: () => setRevealed(true), onUpgraded: () => setRaised(new Set([0])), onReady: () => setReady(true) },
    );
    skipNow.current = () => run.spin.showFront();
    return run.stop;
    // 단계가 바뀔 때 한 번만 붙인다(결과, 방향은 그 사이 바뀌지 않는다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // 여러 장: 카드 묶음
  useEffect(() => {
    if (phase !== "deck" || !results) return;
    const stage = st.current!;
    const l = life.current!;
    cardH.current = measureCards(deck.current!);
    fitStage(stage, cardH.current);
    const dks = [...deck.current!.querySelectorAll<HTMLElement>(".cs-dk")];
    const ctl = attachDeck(stage, dks, results, l, {
      onShow: (i, ph) => {
        setCount(`${i + 1} / ${results.length}`);
        say(ph === "upgraded" ? upgradedCaption(results[i], S.hintNext) : revealCaption(results[i], S.hintNext), false);
        l.later(() => say(null, true), 120);
      },
      onHideCaption: () => say(null, false),
      onUpgraded: (i) => setRaised((s) => new Set(s).add(i)),
      onDark: (on) => {
        stage.classList.toggle("is-dark", on);
        stage.querySelector(".cs-rdark")?.classList.toggle("cs-rdark--on", on);
      },
      onFinish: () => setPhase("grid"),
      isControl,
    });
    unwrap(pack.current!, deck.current!, openDir ?? 1, l, { card: TIMING.unwrapMs, dropDelay: TIMING.dropDelay, drop: TIMING.dropMs, squash: TIMING.squashMs }, () => undefined);
    l.later(() => ctl.start(), TIMING.deckStart);
    skipNow.current = ctl.finish;
    return ctl.detach;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // 결과 모음
  useEffect(() => {
    if (phase !== "grid" || !results) return;
    const stage = st.current!;
    const l = life.current!;
    stage.classList.add("is-grid");
    l.later(() => say(bulkCaption(results), false), 0);
    l.later(() => say(null, true), 200 + results.length * TIMING.gridStagger);
    l.later(() => setReady(true), results.length * TIMING.gridStagger);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const skip = () => {
    if (phase === "pack") {
      setSkipped(true);
      if (pack.current) pack.current.style.display = "none";
      tear.current?.skip();
    } else skipNow.current?.();
  };

  const showSkip = (phase === "pack" || (phase === "single" && !revealed) || phase === "deck") && !(phase === "pack" && skipped);
  const hint =
    phase === "pack" ? (openDir == null ? tearHint : results ? null : M.openingLabel) : phase === "single" && inHand && !revealed ? S.hintFlip : null;
  const single = results?.length === 1 ? results[0] : null;
  const again = Math.min(packsLeft, bulk ? list.length : 1);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={st} className={`cs ${crewPixelFont.variable}`}>
        <div className="cs-rdark" />
        <div ref={aura} className="cs-aura" />
        <canvas ref={canvas} className="cs-shreds" />
        {showSkip && (
          <button type="button" className="cs-skip" onClick={skip}>
            {M.skip}
          </button>
        )}
        {phase === "deck" && count && <p className="cs-count" aria-live="polite">{count}</p>}

        {phase !== "grid" && (
          <StagePack pending={pending} packRef={pack} tornRef={torn} restRef={rest} ripRef={rip} lineRef={line} />
        )}

        {phase === "single" && single && (
          <>
            <div className="cs-shadow" />
            <div ref={wrap} className="cs-cardwrap">
              <SpinCard cardRef={card} card={crewCard(single.code)} grade={shownGrade(0)} shiny={single.shiny} stamp={stampFor(single)} />
            </div>
          </>
        )}

        {phase === "deck" && (
          <div ref={deck} className="cs-deck">
            {list.map((r, i) => (
              <div key={`${r.code}-${i}`} className="cs-dk">
                <SpinCard card={crewCard(r.code)} grade={shownGrade(i)} shiny={r.shiny} stamp={stampFor(r)} />
              </div>
            ))}
          </div>
        )}

        {phase === "grid" && (
          <ul className="cs-grid" style={{ "--cs-cols": Math.min(3, list.length), "--cs-rows": Math.ceil(list.length / 3) } as CSSProperties}>
            {list.map((r, i) => (
              <li key={`${r.code}-${i}`} className="cs-gtile" style={{ animationDelay: `${i * TIMING.gridStagger}ms` }}>
                <button type="button" className="press" onClick={() => onCardTap(r, r.grade)} aria-label={fill(M.viewCard, { 이름: crewCard(r.code).name })}>
                  <CrewTileFace card={crewCard(r.code)} grade={r.grade} shiny={r.shiny} />
                </button>
                {isGain(r) && <span className="cs-gstamp">{gainStamp(r)}</span>}
              </li>
            ))}
          </ul>
        )}

        {hint && (
          <p className="cs-hint" aria-live="polite">
            {phase === "pack" && openDir == null && <span aria-hidden className="cs-hand">👆 </span>}
            {hint}
          </p>
        )}
        <div className={caption?.on ? "cs-caption cs-caption--on" : "cs-caption"} aria-live="polite">
          {caption && (
            <>
              <b>
                {caption.rainbow && caption.title.startsWith(caption.rainbow) ? (
                  <>
                    <span className="cs-rainbow">{caption.rainbow}</span>
                    {caption.title.slice(caption.rainbow.length)}
                  </>
                ) : (
                  caption.title
                )}
              </b>
              <small>{caption.sub}</small>
            </>
          )}
        </div>
      </div>

      <div className={ready ? "flex gap-2 px-4 pb-4 pt-3 transition-opacity duration-base" : "pointer-events-none flex gap-2 px-4 pb-4 pt-3 opacity-0 transition-opacity duration-base"} aria-hidden={!ready}>
        {single ? (
          <Button variant="primary" size="lg" className="flex-1" disabled={!ready || isProfile(single.code, single.shiny)} onClick={() => onSetProfile(single.code, single.shiny)}>
            {isProfile(single.code, single.shiny) ? M.isProfile : M.setProfile}
          </Button>
        ) : (
          <Button variant="primary" size="lg" className="flex-1" disabled={!ready} onClick={onClose}>
            {S.toDex}
          </Button>
        )}
        {again > 0 ? (
          <Button variant="soft" size="lg" className="flex-1" disabled={!ready} onClick={() => onAgain(again)}>
            {bulk ? fill(S.openAgainBulk, { 개수: again }) : S.openAgain}
          </Button>
        ) : (
          single && (
            <Button variant="soft" size="lg" className="flex-1" disabled={!ready} onClick={onClose}>
              {S.toDex}
            </Button>
          )
        )}
      </div>
    </div>
  );
}
