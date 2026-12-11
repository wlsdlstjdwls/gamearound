// 그림 창의 하늘, 땅 색(종족 고향, lib/crew/world). 큰 카드, 칸, 작은 원이 같은 값을 쓴다.
import type { CSSProperties } from "react";
import type { CrewCard } from "@/lib/crew/catalog";
import { WORLD } from "@/lib/crew/world";

export function sceneStyle(card: CrewCard): CSSProperties {
  const w = WORLD.races[card.race];
  return { "--sky1": w.sky[0], "--sky2": w.sky[1], "--ground": w.ground } as CSSProperties;
}

/** 레어 그림 창에 반짝이는 픽셀 자리(퍼센트). 시안 값 */
export const SPARKS: readonly (readonly [number, number])[] = [[14, 18], [78, 12], [84, 46], [10, 52], [66, 64]];
/** 반짝임 사이 간격(초). 다섯 개가 한꺼번에 깜빡이지 않게 엇갈린다 */
export const SPARK_STAGGER_S = 0.35;
