// 도감 칸(작은 카드). 가진 칸은 그림, 못 만난 칸은 점선 윤곽과 물음표(기획서 7.1).
import { CrewSparks } from "@/components/crew/crew-card";
import { CrewSprite } from "@/components/crew/crew-sprite";
import { sceneStyle } from "@/components/crew/crew-scene";
import { CREW_MESSAGES as M } from "@/lib/crew/messages";
import { padNo, type CrewCard } from "@/lib/crew/catalog";
import { cn } from "@/lib/cn";

export function CrewTileFace({ card, rare, isProfile }: { card: CrewCard; rare: boolean; isProfile?: boolean }) {
  return (
    <span className={cn("crew-tile h-full", rare && "crew-rare")}>
      <span className="crew-mono crew-dim text-left text-[10px]">No.{padNo(card.no)}</span>
      {rare && <span className="crew-tag absolute right-1.5 top-1.5 px-1 text-[9px] font-bold">레어</span>}
      <span className="crew-scene crew-tile-art block" style={sceneStyle(card)}>
        {rare && <CrewSparks />}
        <CrewSprite card={card} />
      </span>
      <span className="truncate text-xs font-bold">{card.name}</span>
      {isProfile && <span className="crew-dim -mt-1 text-[10px]">{M.isProfile}</span>}
    </span>
  );
}

export function CrewTileUnknown({ card }: { card: CrewCard }) {
  return (
    <span className="crew-tile crew-tile-unknown h-full" aria-label={`${padNo(card.no)}번, ${M.unknown}`}>
      <span className="crew-mono text-left text-[10px]">No.{padNo(card.no)}</span>
      <span aria-hidden className="grid aspect-square place-items-center text-2xl font-extrabold">?</span>
      <span aria-hidden className="truncate text-xs">???</span>
    </span>
  );
}
