"use client";
// 도감 카드 크게 보기(fitin 카드 보기 시트를 옮겼다). 팩에서 나온 카드와 같은 3D 카드라 끌어서 마음대로 돌려 본다.
// 등급 올리기(fitin 한 칸씩 올리기: 레어 별 5, 에픽 별 10)를 누르면 두구두구가 바로 시작되고(누른 순간 화면이 먼저 바뀐다, 규약 6장),
// 서버 답이 오면 번쩍 바뀐다. 에픽은 그 뒤에 큰 등장을 이어 붙인다. 실패하면 연출을 거두고 그 등급으로 둔다(알림은 부르는 쪽이 띄운다).
// 가진 등급 아래 모습은 칩으로 골라 본다(fitin 카드 보기 등급 칩) — 등급은 내려가지 않고 아래 모습도 가진 것으로 본다.
// 무대 높이는 시트가 정하고 넘치지 않는다.
import { crewPixelFont } from "@/components/crew/pixel-font";
import "@/components/crew/stage/stage.css";
import "@/components/crew/stage/stage-card.css";
import { useEffect, useRef, useState } from "react";
import { TIMING } from "@/components/crew/stage/constants";
import { createLife, type Life } from "@/components/crew/stage/fx";
import { fitStage, measureCards } from "@/components/crew/stage/layout";
import { ambient, bigEntrance, runUpgrade } from "@/components/crew/stage/moments";
import { SpinCard } from "@/components/crew/stage/spin-card";
import { attachSpin } from "@/components/crew/stage/spin";
import { Button } from "@/components/ui/button";
import { ChipButton } from "@/components/ui/chip";
import type { CrewCard as Card } from "@/lib/crew/catalog";
import { CREW_GRADES, nextGrade, type CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";

/** 열자마자 올릴 때 기다리는 시간(ms). 시트가 올라오는 시간(약 .4초)이 끝난 뒤 두구두구가 시작된다 */
const AUTO_UPGRADE_MS = 500;

export interface CardViewerProps {
  card: Card;
  /** 가진 가장 높은 등급 */
  grade: CrewGrade;
  shiny: boolean;
  stars: number;
  isProfile: boolean;
  /** 한 칸 올린다. 성공하면 true */
  onUpgrade: () => Promise<boolean>;
  onSetProfile: () => void;
  /** 열자마자 한 칸 올린다(등급 올리기 시트에서 골라 열었을 때) */
  autoUpgrade?: boolean;
}

export function CardViewer({ card, grade, shiny, stars, isProfile, onUpgrade, onSetProfile, autoUpgrade = false }: CardViewerProps) {
  const st = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLDivElement>(null);
  const life = useRef<Life | null>(null);
  const [owned, setOwned] = useState<CrewGrade>(grade);
  const [view, setView] = useState<CrewGrade>(grade);
  const [charging, setCharging] = useState(false);
  const upgradeRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const stage = st.current!;
    const c = el.current!;
    const l = createLife();
    life.current = l;
    const fit = () => fitStage(stage, measureCards(stage));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    c.classList.add("cs-revealed");
    if (grade > 0 || shiny) stage.classList.add("is-rare");
    const spin = attachSpin(c, l, { front: true, isLocked: () => c.classList.contains("cs-charge") });
    const stop = ambient(stage, l);
    // 시트가 다 펼쳐진 뒤 시작해야 두구두구가 보인다
    if (autoUpgrade) l.later(() => upgradeRef.current(), AUTO_UPGRADE_MS);
    return () => {
      l.end();
      ro.disconnect();
      spin.detach();
      stop();
    };
    // 카드 한 장에 한 번 붙인다(카드가 바뀌면 부르는 쪽이 key 로 새로 그린다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = nextGrade(owned);
  const upgrade = () => {
    if (!next) return;
    const stage = st.current!;
    const c = el.current!;
    const l = life.current!;
    setCharging(true);
    setView(owned);
    const answer = onUpgrade();
    runUpgrade(stage, c, l, () => undefined);
    // 두구두구가 끝날 무렵 서버 답을 확인한다. 답이 늦으면 그때까지 기다린다
    const drumEnd = new Promise((r) => l.later(() => r(null), TIMING.drumMs - 50));
    void Promise.all([answer, drumEnd]).then(([ok]) => {
      if (!l.alive) return;
      setCharging(false);
      if (ok) {
        setOwned(next.to);
        setView(next.to);
        stage.classList.add("is-rare");
        if (next.to === 2) bigEntrance(stage, c, l, M.stage.stampEpic);
      } else {
        c.classList.remove("cs-charge", "cs-upgraded");
        if (owned === 0 && !shiny) stage.classList.remove("is-rare");
      }
    });
  };

  const canUpgrade = next !== null && stars >= next.cost;
  // 열자마자 올리기(autoUpgrade)가 붙인 효과에서 부른다. 렌더마다 최신 upgrade 를 가리키게 효과에서 넣는다
  useEffect(() => {
    upgradeRef.current = () => canUpgrade && upgrade();
  });
  const looks = CREW_GRADES.filter((g) => g.level <= owned);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={st} className={`cs ${crewPixelFont.variable}`}>
        <div className="cs-aura cs-aura--on" />
        <div className="cs-shadow" />
        <div className="cs-cardwrap">
          <SpinCard cardRef={el} card={card} grade={view} shiny={shiny} />
        </div>
        <p className="cs-hint">{M.stage.viewerHint}</p>
      </div>
      <div className="flex flex-col gap-2 px-4 pb-4 pt-3">
        {looks.length > 1 && (
          <div role="group" aria-label={M.gradeLabel} className="flex justify-center gap-1.5">
            {looks.map((g) => (
              <ChipButton key={g.level} outline active={view === g.level} disabled={charging} onClick={() => setView(g.level)}>
                {g.name}
              </ChipButton>
            ))}
          </div>
        )}
        {/* 한 줄 자리를 늘 잡아 둔다 — 등급을 올려 문구가 바뀌거나 비어도 아래 단추가 오르내리지 않게 */}
        <p className="h-5 text-center text-[12.5px] leading-5 text-dim">
          {next === null ? M.upgradeMax : canUpgrade ? null : fill(M.upgradeNeed, { 부족: next.cost - stars, 별: stars })}
        </p>
        <div className="flex gap-2">
          {next && (
            <Button variant="soft" size="lg" className="flex-1" disabled={!canUpgrade || charging} onClick={upgrade}>
              {fill(M.upgrade, { 비용: next.cost, 등급: M.stage.gradeTo[next.to] })}
            </Button>
          )}
          <Button variant="primary" size="lg" className="flex-1" disabled={isProfile || charging} onClick={onSetProfile}>
            {isProfile ? M.isProfile : M.setProfile}
          </Button>
        </div>
      </div>
    </div>
  );
}
