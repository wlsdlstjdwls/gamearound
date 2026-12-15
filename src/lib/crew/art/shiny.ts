// 시크릿 색(2026-12-14, fitin 의 시크릿 컬러를 옮겼다). 같은 카드의 다른 색 — 종족마다 파스텔 하나를 정해 몸(또는 머리카락) 재료만 바꿔 칠한다.
// fitin 처럼 CSS 필터가 아니라 재료 바꿔 끼우기다: 필터는 윤곽선, 눈, 소품까지 물들여 다른 캐릭터처럼 보였다.
// 사람 살빛(skin, elf)은 두고 머리카락만 바꾼다(fitin 도 사람은 머리, 검은 옷만 바꾸고 피부는 둔다).
// 파스텔 값은 fitin common_character.scss 의 팔레트(p, k1, k2)를 [바탕 k1, 그늘 k2, 밝은 칸 p] 로 옮겼다.
import type { CrewRaceKey } from "@/lib/crew/catalog";
import type { Mat } from "@/lib/crew/art/materials";
import { RACE_ART } from "@/lib/crew/art/races";

type Triple = readonly [string, string, string];

const PASTEL = {
  lav: ["#d5c6fb", "#b4a0ee", "#efe8ff"],
  mint: ["#bfead8", "#8fd4ba", "#e3f7ee"],
  peach: ["#ffd4c2", "#f2ae96", "#fff0e8"],
  sky: ["#c6defc", "#94bdf0", "#e8f2ff"],
  lemon: ["#fbeeaa", "#ecd46e", "#fffbe3"],
  rose: ["#ffcadb", "#f196b4", "#ffeef4"],
} as const satisfies Record<string, Triple>;
export type PastelKey = keyof typeof PASTEL;

/** 종족마다 파스텔(원래 색과 겹치지 않게 골랐다 — 슬라임은 원래 하늘색이라 장밋빛) */
export const SHINY_PALETTE: Record<CrewRaceKey, PastelKey> = {
  human: "sky", elf: "mint", dwarf: "peach", orc: "lav", goblin: "rose", slime: "rose",
  skeleton: "lav", ghost: "lemon", robot: "peach", cat: "sky", dragon: "mint", mushroom: "lav",
};

/** 사람 살빛 재료 — 바꾸지 않는다 */
const KEEP: ReadonlySet<Mat> = new Set<Mat>(["skin", "elf"]);

/** 시크릿 색으로 칠할 때 재료 바꿔 끼우기 표 */
export function shinySwap(race: CrewRaceKey): Partial<Record<Mat, Triple>> {
  const r = RACE_ART[race];
  const pal = PASTEL[SHINY_PALETTE[race]];
  const mats = new Set<Mat>([...r.headMats, r.skin].filter((m) => !KEEP.has(m)));
  return Object.fromEntries([...mats].map((m) => [m, pal]));
}
