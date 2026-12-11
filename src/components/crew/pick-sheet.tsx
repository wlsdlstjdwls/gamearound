"use client";
// 고르는 팩(기획서 5장): 별 5개로 종족과 계열을 골라, 그 안에서 아직 없는 카드를 받는다.
// 고를 수 없는 조합(이미 다 모은 칸)은 단추를 미리 끈다 — 눌러 보고 거절당하지 않게. 남은 칸 수를 칩 옆에 적는다.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChipButton } from "@/components/ui/chip";
import { CREW_CARDS, CREW_FAMILIES, CREW_RACES, type CrewFamily, type CrewRaceKey } from "@/lib/crew/catalog";
import { CREW_PICK_COST } from "@/lib/crew/constants";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import { WORLD } from "@/lib/crew/world";

const left = (owned: ReadonlyMap<string, unknown>, race: CrewRaceKey, family: CrewFamily) =>
  CREW_CARDS.filter((c) => c.race === race && c.family === family && !owned.has(c.code)).length;

export function PickPanel({
  owned,
  stars,
  busy,
  onPick,
}: {
  owned: ReadonlyMap<string, unknown>;
  stars: number;
  busy: boolean;
  onPick: (race: CrewRaceKey, family: CrewFamily) => void;
}) {
  // 처음 고른 칸은 아직 빈 자리가 있는 첫 조합이다 — 다 모은 조합에서 시작하면 단추가 꺼진 채로 열린다
  const [start] = useState(() => {
    for (const r of CREW_RACES) for (const f of CREW_FAMILIES) if (left(owned, r.key, f) > 0) return { race: r.key, family: f };
    return { race: CREW_RACES[0].key, family: CREW_FAMILIES[0] };
  });
  const [race, setRace] = useState<CrewRaceKey>(start.race);
  const [family, setFamily] = useState<CrewFamily>(start.family);
  const remain = left(owned, race, family);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[14px] text-mut">{fill(M.pickHint, { 비용: CREW_PICK_COST })}</p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-semibold text-ink">{M.pickRace}</legend>
        <div className="flex flex-wrap gap-1.5">
          {CREW_RACES.map((r) => (
            <ChipButton key={r.key} active={race === r.key} onClick={() => setRace(r.key)}>
              {r.name}
            </ChipButton>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-semibold text-ink">{M.pickFamily}</legend>
        <div className="flex flex-wrap gap-1.5">
          {CREW_FAMILIES.map((f) => (
            <ChipButton key={f} active={family === f} onClick={() => setFamily(f)}>
              {WORLD.families[f].name} <span className="ml-1 opacity-70">{left(owned, race, f)}</span>
            </ChipButton>
          ))}
        </div>
      </fieldset>
      {remain === 0 && <p className="text-[13px] text-dim">{M.pickDone}</p>}
      <Button
        variant="primary"
        size="md"
        className="self-end"
        loading={busy}
        disabled={remain === 0 || stars < CREW_PICK_COST}
        onClick={() => onPick(race, family)}
      >
        {stars < CREW_PICK_COST ? M.notEnoughStars : fill(M.pickConfirm, { 비용: CREW_PICK_COST })}
      </Button>
    </div>
  );
}
