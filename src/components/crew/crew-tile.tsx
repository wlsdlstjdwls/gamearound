// 도감 칸(작은 카드). 가진 칸은 그림, 못 만난 칸은 옅은 면과 물음표(기획서 7.1).
// 등급은 틀(레어 은빛, 에픽 진주빛)과 꼬리표, 시크릿 색은 번호 옆 무지개 별로 갈린다(2026-12-14 fitin).
import { CrewSparks, ShinyMark, cardLabel, gradeClass } from "@/components/crew/crew-card";
import { crewPixelFont } from "@/components/crew/pixel-font";
import { CrewBackdrop, CrewSprite } from "@/components/crew/crew-sprite";
import { sceneStyle } from "@/components/crew/crew-scene";
import { gradeName, type CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M } from "@/lib/crew/messages";
import { padNo, type CrewCard } from "@/lib/crew/catalog";
import { cn } from "@/lib/cn";

export function CrewTileFace({ card, grade, shiny = false, isProfile }: { card: CrewCard; grade: CrewGrade; shiny?: boolean; isProfile?: boolean }) {
  return (
    <span className={cn("crew-tile crew-notch h-full", crewPixelFont.variable, gradeClass(grade))} aria-label={cardLabel(card.name, grade, shiny)}>
      <span className="crew-mono crew-dim text-left text-[10px]">
        No.{padNo(card.no)}
        {shiny && <ShinyMark className="ml-0.5" />}
      </span>
      {grade > 0 && (
        <span className={cn("crew-tag absolute right-1.5 top-1.5 px-1 text-[9px] font-bold", grade === 2 && "crew-tag-epic")}>{gradeName(grade)}</span>
      )}
      <span className="crew-scene crew-tile-art crew-notch block" style={sceneStyle(card)}>
        <CrewBackdrop card={card} />
        {grade > 0 && <CrewSparks />}
        <CrewSprite card={card} shiny={shiny} />
      </span>
      <span className="truncate text-xs font-bold">{card.name}</span>
      {isProfile && <span className="crew-dim -mt-1 text-[10px]">{M.isProfile}</span>}
    </span>
  );
}

export function CrewTileUnknown({ card }: { card: CrewCard }) {
  return (
    <span className={cn("crew-tile crew-tile-unknown crew-notch h-full", crewPixelFont.variable)} aria-label={`${padNo(card.no)}번, ${M.unknown}`}>
      <span className="crew-mono text-left text-[10px]">No.{padNo(card.no)}</span>
      <span aria-hidden className="crew-tile-q grid aspect-square place-items-center text-3xl font-extrabold">?</span>
      {/* 이름 자리를 비워 두어 가진 칸과 높이가 맞는다 — "???" 를 192번 적으면 읽을 글자만 늘었다 */}
      <span aria-hidden className="text-xs">&nbsp;</span>
    </span>
  );
}
