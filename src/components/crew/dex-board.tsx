"use client";
// 도감 칸 목록과 거르기(기획서 7.1). 칩 `전체 | 모은 카드 | 모험 | 세일 | 라운지 | 인디 | 레어`(1차 끝자리는 레어, 2026-12-11 사용자 결정) + 종족 고르기.
// "모은 카드" 는 2026-12-14 에 더했다 — 192칸 가운데 몇 장 안 되는 내 카드가 못 만난 칸 사이에 묻혀 찾으려면 끝까지 내려야 했다.
// 생김새(2026-12-14 사용자, 시안 C + "테두리 그리면 되잖아, 선택할 때는 테두리 없애고"): 알약 칩 한 줄에 안 고른 칩만 테두리,
//   고른 칩은 채운 면(ChipButton outline — 고른 칩의 테두리는 면과 같은 색이라 보이지 않는다), 종족 칸은 각지게, 거르기 줄 아래 구분선.
//   보기, 계열을 묶음 둘로 나눈 분할 단추는 "별로" 로 걷었다.
// 시크릿 색(2026-12-14 fitin): 하나라도 가지면 맨 위에 "오리지널 | 시크릿 컬러 ✦" 칸이 생기고, 시크릿 칸은 같은 192칸을 시크릿 색 소장으로 본다.
// 거르기는 주소가 아니라 화면 안 상태다 — 192칸을 이미 다 받아 두어 서버에 물을 것이 없고, 누른 순간 바로 바뀐다(규약 6장).
// 종족별로 묶어 세운다(종족 순서가 번호 순서라 묶음 안에서도 번호순이다).
import { useState } from "react";
import { ShinyMark } from "@/components/crew/crew-card";
import { CrewTileFace, CrewTileUnknown } from "@/components/crew/crew-tile";
import { ChipButton } from "@/components/ui/chip";
import { cn } from "@/lib/cn";
import { SelectCore } from "@/components/ui/select/core";
import { CREW_CARDS, CREW_RACES, type CrewCard, type CrewFamily } from "@/lib/crew/catalog";
import type { Book } from "@/lib/crew/draw";
import { gradeName, type CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import { WORLD } from "@/lib/crew/world";

type Filter = "all" | "owned" | CrewFamily | "rare";
const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: "all", label: M.filterAll },
  { key: "owned", label: M.filterOwned },
  ...(Object.keys(WORLD.families) as CrewFamily[]).map((k) => ({ key: k, label: WORLD.families[k].name })),
  { key: "rare", label: M.filterRare },
];
const ALL_RACES = "all";

type Owned = ReadonlyMap<string, CrewGrade>;

export function DexBoard({
  book,
  profile,
  onOpen,
}: {
  book: Book;
  profile: { code: string | null; shiny: boolean };
  onOpen: (card: CrewCard, shiny: boolean) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [race, setRace] = useState<string>(ALL_RACES);
  const [tab, setTab] = useState<"orig" | "shiny">("orig");
  const hasShiny = book.shiny.size > 0;
  const shiny = hasShiny && tab === "shiny";
  const owned: Owned = shiny ? book.shiny : book.orig;
  const profileCode = profile.shiny === shiny ? profile.code : null;

  // 메모를 손으로 두지 않는다 — React 컴파일러가 owned, filter, race 로 묶어 준다
  const groups = (() => {
    const show = (c: CrewCard) =>
      (race === ALL_RACES || c.race === race) &&
      (filter === "all" ||
        (filter === "owned" ? owned.has(c.code) : filter === "rare" ? (owned.get(c.code) ?? 0) >= 1 : c.family === filter));
    return CREW_RACES.map((r) => {
      const cards = CREW_CARDS.filter((c) => c.race === r.key && show(c));
      const have = CREW_CARDS.filter((c) => c.race === r.key && owned.has(c.code)).length;
      return { race: r, cards, have };
    }).filter((g) => g.cards.length > 0);
  })();
  // 가진 카드만 보는 거르기는 종족 머리를 빼고 한 판에 모은다 — 종족마다 한두 장씩 흩어지면 줄마다 빈자리만 길었다
  const flat = filter === "owned" || filter === "rare";
  const shown = groups.reduce((n, g) => n + g.cards.length, 0);
  const shownOwned = groups.reduce((n, g) => n + g.cards.filter((c) => owned.has(c.code)).length, 0);

  return (
    <section aria-label={M.boardLabel} className="flex flex-col gap-4">
      {hasShiny && (
        // 색 탭: 한 줄을 반씩 나눈 분할 단추(fitin 도감 색 탭, 2026-12-15 사용자 "한 행에 탭처럼"). 회색 판 위에 고른 칸만 흰 면이 선다
        <div role="tablist" aria-label={M.tabLabel} className="flex gap-0.5 rounded-[var(--radius-sm)] bg-surface-2 p-1">
          {(["orig", "shiny"] as const).map((k) => {
            const on = (k === "shiny") === shiny;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(k)}
                className={cn(
                  "press tap flex-1 rounded-[var(--radius-xs)] py-2 text-[14px] transition-colors duration-fast",
                  on ? "bg-surface font-bold text-ink shadow-hair" : "font-semibold text-dim hover:text-ink",
                )}
              >
                {k === "orig" ? M.tabOrig : M.tabShiny}
                {k === "shiny" && <ShinyMark className="ml-1" />}
              </button>
            );
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        <div role="group" aria-label={M.filterLabel} className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <ChipButton key={f.key} outline active={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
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
        <span className="ml-auto text-[13px] tabular-nums text-dim">{flat ? fill(M.cardsUnit, { 개수: shown }) : fill(M.shownCount, { 개수: shown, 모은: shownOwned })}</span>
      </div>
      {groups.length === 0 && <p className="py-10 text-center text-[14px] text-dim">{filter === "rare" ? M.noRare : shiny ? M.noShiny : M.noOwned}</p>}
      {flat ? (
        groups.length > 0 && <TileGrid cards={groups.flatMap((g) => g.cards)} owned={owned} shiny={shiny} profileCode={profileCode} onOpen={onOpen} />
      ) : (
        groups.map((g) => (
          <div key={g.race.key} className="flex flex-col gap-2">
            <h2 className="flex items-baseline gap-2 text-[15px] font-bold text-ink">
              {g.race.name}
              <span className="text-[12.5px] font-medium tabular-nums text-dim">
                {g.have} / {CREW_CARDS.length / CREW_RACES.length}
              </span>
            </h2>
            <TileGrid cards={g.cards} owned={owned} shiny={shiny} profileCode={profileCode} onOpen={onOpen} />
          </div>
        ))
      )}
    </section>
  );
}

function TileGrid({
  cards,
  owned,
  shiny,
  profileCode,
  onOpen,
}: {
  cards: readonly CrewCard[];
  owned: Owned;
  shiny: boolean;
  profileCode: string | null;
  onOpen: (card: CrewCard, shiny: boolean) => void;
}) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] sm:gap-2.5">
      {cards.map((c) => {
        const mine = owned.get(c.code);
        return (
          <li key={c.code}>
            {mine !== undefined ? (
              <button
                type="button"
                onClick={() => onOpen(c, shiny)}
                aria-label={fill(M.viewCard, { 이름: [c.name, mine > 0 ? gradeName(mine) : null, shiny ? M.shinyName : null].filter(Boolean).join(", ") })}
                className="press lift block h-full w-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
              >
                <CrewTileFace card={c} grade={mine} shiny={shiny} isProfile={profileCode === c.code} />
              </button>
            ) : (
              <CrewTileUnknown card={c} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
