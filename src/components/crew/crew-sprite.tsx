// 카드 그림 한 장(32 × 32 픽셀). 서버, 클라이언트 어디서든 그린다 — 상태가 없는 순수 컴포넌트다.
// 그림은 lib/crew/art 가 가로 줄 묶음으로 계산해 두고, 그것을 SVG 이미지 한 장으로 싼다(art/uri). crop 을 주면 그 범위만 보인다(작은 원용).
import "@/components/crew/crew.css";
import { crewCrop, crewSprite } from "@/lib/crew/art";
import { BD_H, BD_W, crewBackdrop } from "@/lib/crew/art/backdrop";
import { runsUri } from "@/lib/crew/art/uri";
import type { CrewCard } from "@/lib/crew/catalog";
import { cn } from "@/lib/cn";

export function CrewSprite({
  card, crop = false, shiny = false, label, className,
}: { card: CrewCard; crop?: boolean; shiny?: boolean; label?: string; className?: string }) {
  const box = crop ? crewCrop(card.race) : "0 0 32 32";
  const src = runsUri(`${card.code}.${shiny ? "s" : "o"}.${box}`, crewSprite(card.race, card.cls, card.mood, shiny), box);
  // 그림 한 장(<img>)으로 그린다 — lib/crew/art/uri 주석. next/image 는 data URI 를 다시 줄이지 않아 얻는 게 없다
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={label ?? ""} aria-hidden={label ? undefined : true} draggable={false} className={cn("crew-px", className)} />;
}

/**
 * 그림 창의 도트 배경(lib/crew/art/backdrop). 창을 꽉 채우고 아래(땅)를 기준으로 맞춘다 — 창 비율이 달라도 발밑이 받침에 선다.
 * 그림 창이 이 위에 캐릭터를 올린다.
 */
export function CrewBackdrop({ card }: { card: CrewCard }) {
  const src = runsUri(`bd.${card.race}`, crewBackdrop(card.race), `0 0 ${BD_W} ${BD_H}`, "xMidYMax slice");
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" aria-hidden draggable={false} className="crew-px crew-backdrop" />;
}

/** 계열 표시용 5 × 5 픽셀 아이콘(시안 app.js ICONS) */
const ICONS = {
  sword: ["....#", "...#.", "#.#..", ".#...", "#.#.."],
  tag: ["###..", "#.##.", "####.", ".####", "..##."],
  bubble: ["#####", "#...#", "#####", ".#...", "#...."],
  spark: ["..#..", ".###.", "#####", ".###.", "..#.."],
} as const;
export type CrewIconName = keyof typeof ICONS;

export function CrewIcon({ name, className }: { name: CrewIconName; className?: string }) {
  return (
    <svg viewBox="0 0 5 5" fill="currentColor" aria-hidden className={cn("crew-px size-3 flex-none", className)}>
      {ICONS[name].flatMap((row, y) => [...row].map((ch, x) => (ch === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)))}
    </svg>
  );
}
