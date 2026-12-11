// 카드 그림 한 장(32 × 32 픽셀). 서버, 클라이언트 어디서든 그린다 — 상태가 없는 순수 컴포넌트다.
// 그림은 lib/crew/art 가 가로 줄 묶음으로 계산해 둔다. crop 을 주면 그 범위만 보인다(작은 원용).
import "@/components/crew/crew.css";
import { crewCrop, crewSprite } from "@/lib/crew/art";
import type { CrewCard } from "@/lib/crew/catalog";
import { cn } from "@/lib/cn";

export function CrewSprite({ card, crop = false, label, className }: { card: CrewCard; crop?: boolean; label?: string; className?: string }) {
  const runs = crewSprite(card.race, card.cls, card.mood);
  return (
    <svg
      viewBox={crop ? crewCrop(card.race) : "0 0 32 32"}
      className={cn("crew-px", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {runs.map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </svg>
  );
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
