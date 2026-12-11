"use client";
// 도감 칸 목록과 거르기(기획서 7.1). 칩 `전체 | 모험 | 세일 | 라운지 | 인디 | 레어`(1차 끝자리는 레어, 2026-12-11 사용자 결정) + 종족 고르기.
// 거르기는 주소가 아니라 화면 안 상태다 — 192칸을 이미 다 받아 두어 서버에 물을 것이 없고, 누른 순간 바로 바뀐다(규약 6장).
// 종족별로 묶어 세운다(종족 순서가 번호 순서라 묶음 안에서도 번호순이다).
import { useState } from "react";
import { CrewTileFace, CrewTileUnknown } from "@/components/crew/crew-tile";
import { ChipButton } from "@/components/ui/chip";
import { SelectCore } from "@/components/ui/select/core";
import { CREW_CARDS, CREW_RACES, type CrewCard, type CrewFamily } from "@/lib/crew/catalog";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import { WORLD } from "@/lib/crew/world";

type Filter = "all" | CrewFamily | "rare";
const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: "all", label: M.filterAll },
  ...(Object.keys(WORLD.families) as CrewFamily[]).map((k) => ({ key: k, label: WORLD.families[k].name })),
  { key: "rare", label: M.filterRare },
];
const ALL_RACES = "all";

export function DexBoard({
  owned,
  profileCode,
  onOpen,
}: {
  owned: ReadonlyMap<string, { rare: boolean }>;
  profileCode: string | null;
  onOpen: (card: CrewCard) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [race, setRace] = useState<string>(ALL_RACES);

  // 메모를 손으로 두지 않는다 — React 컴파일러가 owned, filter, race 로 묶어 준다
  const groups = (() => {
    const show = (c: CrewCard) =>
      (race === ALL_RACES || c.race === race) &&
      (filter === "all" || (filter === "rare" ? Boolean(owned.get(c.code)?.rare) : c.family === filter));
    return CREW_RACES.map((r) => {
      const cards = CREW_CARDS.filter((c) => c.race === r.key && show(c));
      const have = CREW_CARDS.filter((c) => c.race === r.key && owned.has(c.code)).length;
      return { race: r, cards, have };
    }).filter((g) => g.cards.length > 0);
  })();
  const shown = groups.reduce((n, g) => n + g.cards.length, 0);

  return (
    <section aria-label={M.boardLabel} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={M.filterLabel} className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <ChipButton key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
            </ChipButton>
          ))}
        </div>
        <SelectCore
          label={M.raceLabel}
          hideLabel
          selectedValue={race}
          options={[{ value: ALL_RACES, label: M.raceAll }, ...CREW_RACES.map((r) => ({ value: r.key, label: r.name }))]}
          onPick={setRace}
          className="w-36"
        />
        <span className="ml-auto text-[13px] text-dim">{fill(M.shownCount, { 개수: shown })}</span>
      </div>
      {groups.length === 0 && <p className="py-10 text-center text-[14px] text-dim">{M.noRare}</p>}
      {groups.map((g) => (
        <div key={g.race.key} className="flex flex-col gap-2">
          <h2 className="flex items-baseline gap-2 text-[15px] font-bold text-ink">
            {g.race.name}
            <span className="text-[12.5px] font-medium text-dim">
              {g.have} / {CREW_CARDS.length / CREW_RACES.length}
            </span>
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] sm:gap-2.5">
            {g.cards.map((c) => {
              const mine = owned.get(c.code);
              return (
                <li key={c.code}>
                  {mine ? (
                    <button
                      type="button"
                      onClick={() => onOpen(c)}
                      aria-label={fill(M.viewCard, { 이름: `${c.name}${mine.rare ? ", 레어" : ""}` })}
                      className="press lift block h-full w-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                    >
                      <CrewTileFace card={c} rare={mine.rare} isProfile={profileCode === c.code} />
                    </button>
                  ) : (
                    <CrewTileUnknown card={c} />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
