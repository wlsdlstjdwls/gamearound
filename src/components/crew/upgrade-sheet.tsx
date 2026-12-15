"use client";
// 등급 올리기 시트(fitin 별 조각 교환 시트 "등급을 올릴 카드를 골라요" 를 옮겼다, 2026-12-15 사용자 "등급 올리기 있잖아").
// 별은 새 카드를 고르는 데가 아니라 가진 카드의 등급을 한 칸 올리는 데 쓴다 — 앞서 있던 "별로 카드 고르기" 는 이 시트로 바뀌었다.
// 한 칸 더 올릴 수 있는 카드(가장 높은 등급이 아닌 것)를 칸으로 늘어놓고, 고른 뒤 단추를 누르면 그 카드를 크게 열어
// 두구두구 연출과 함께 올린다(부르는 쪽 onChoose). 시크릿 색 카드도 등급을 올릴 수 있어 원래 색 다음에 놓는다(fitin 같음).
import { useState } from "react";
import { ShinyMark } from "@/components/crew/crew-card";
import { CrewTileFace } from "@/components/crew/crew-tile";
import { Button } from "@/components/ui/button";
import { ChipButton } from "@/components/ui/chip";
import { SelectCore } from "@/components/ui/select/core";
import { CREW_CARDS, CREW_RACES, type CrewCard } from "@/lib/crew/catalog";
import type { Book } from "@/lib/crew/draw";
import { nextGrade, type CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import { cn } from "@/lib/cn";

type Cell = { card: CrewCard; grade: CrewGrade; shiny: boolean; key: string };

/** 거르기(2026-12-15 사용자 "여기도 필터가 필요하진 않나"): 지금 등급(일반, 레어), 시크릿 색, 종족. 도감 거르기 줄과 같은 꼴 */
type Filter = "all" | "normal" | "rare" | "shiny";
const ALL_RACES = "all";
const pass = (c: Cell, f: Filter, race: string) =>
  (race === ALL_RACES || c.card.race === race) &&
  (f === "all" || (f === "shiny" ? c.shiny : !c.shiny && c.grade === (f === "normal" ? 0 : 1)));

function cellsOf(book: Book): Cell[] {
  const of = (m: ReadonlyMap<string, CrewGrade>, shiny: boolean) =>
    CREW_CARDS.flatMap((card) => {
      const grade = m.get(card.code);
      return grade !== undefined && nextGrade(grade) ? [{ card, grade, shiny, key: `${card.code}|${shiny ? "s" : "o"}` }] : [];
    });
  return [...of(book.orig, false), ...of(book.shiny, true)];
}

export function UpgradePanel({ book, stars, onChoose }: { book: Book; stars: number; onChoose: (card: CrewCard, shiny: boolean) => void }) {
  const all = cellsOf(book);
  const [filter, setFilter] = useState<Filter>("all");
  const [race, setRace] = useState<string>(ALL_RACES);
  const cells = all.filter((c) => pass(c, filter, race));
  const [picked, setPicked] = useState<string | null>(null);
  const hasShiny = all.some((c) => c.shiny);
  const chips: { key: Filter; label: string }[] = [
    { key: "all", label: M.filterAll },
    { key: "normal", label: M.gradeNormal },
    { key: "rare", label: M.gradeRare },
    ...(hasShiny ? [{ key: "shiny" as const, label: M.statShiny }] : []),
  ];
  const cell = cells.find((c) => c.key === picked) ?? null;
  const next = cell ? nextGrade(cell.grade) : null;
  const enough = next ? stars >= next.cost : false;

  // 폭을 못 박는다: 데스크톱 시트는 폭이 내용을 따라가서(sheet__panel width auto) 거르기로 카드 수가 바뀔 때마다 판이 좁아졌다 넓어졌다 했다
  // (2026-12-15 사용자 "필터 누를 때마다 팝업 너비가 바뀜"). 폭은 카드 무대 시트(.sheet[data-stage])와 같은 480px 이다
  return (
    <div className="flex flex-col gap-4 sm:w-[min(calc(92vw-2rem),480px)]">
      <p className="text-[14px] text-mut">{fill(M.upgradeHint, { 별: stars })}</p>
      {all.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={M.filterLabel} className="flex flex-wrap gap-1.5">
            {chips.map((f) => (
              <ChipButton key={f.key} outline active={filter === f.key} onClick={() => setFilter(f.key)}>
                {f.label}
                {f.key === "shiny" && <ShinyMark className="ml-1" />}
              </ChipButton>
            ))}
          </div>
          <SelectCore
            label={M.raceLabel}
            hideLabel
            size="box"
            selectedValue={race}
            options={[{ value: ALL_RACES, label: M.raceAll }, ...CREW_RACES.map((r) => ({ value: r.key, label: r.name }))]}
            onPick={setRace}
            className="w-32"
          />
        </div>
      )}
      {/* 목록 높이는 고정한다 — 거르기를 바꿀 때마다 시트가 늘었다 줄었다 하지 않게(fitin 도 세 줄 높이를 늘 잡는다) */}
      {cells.length === 0 ? (
        <p className="grid h-[44vh] place-items-center text-center text-[14px] text-dim">{all.length === 0 ? M.upgradeNone : M.noOwned}</p>
      ) : (
        <div role="radiogroup" aria-label={M.upgradeTitle} className="grid h-[44vh] auto-rows-min grid-cols-4 gap-1.5 overflow-y-auto overscroll-contain p-0.5">
          {cells.map((c) => (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={picked === c.key}
              onClick={() => setPicked(c.key)}
              className={cn("press rounded-[var(--radius-lg)] p-0.5 outline-offset-1", picked === c.key && "outline outline-2 outline-ink")}
            >
              <CrewTileFace card={c.card} grade={c.grade} shiny={c.shiny} />
            </button>
          ))}
        </div>
      )}
      {/* 안내 줄 자리는 늘 비워 둔다 — 카드를 고를 때마다 줄이 생겼다 사라지며 시트 높이가 출렁였다(2026-12-15 사용자) */}
      <p className="h-5 text-center text-[13px] leading-5 text-dim">{cell && next && !enough ? fill(M.upgradeNeed, { 부족: next.cost - stars, 별: stars }) : null}</p>
      <Button variant="primary" size="lg" className="w-full" disabled={!cell || !enough} onClick={() => cell && onChoose(cell.card, cell.shiny)}>
        {cell && next ? fill(M.upgrade, { 비용: next.cost, 등급: M.stage.gradeTo[next.to] }) : M.upgradePickFirst}
      </Button>
    </div>
  );
}
