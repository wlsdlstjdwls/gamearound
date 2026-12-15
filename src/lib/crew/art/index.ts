// 카드 한 장의 그림을 만든다. 종족, 클래스 부품을 정해진 순서로 겹치고 명암, 얼굴을 넣는다.
// 순서: 날개, 꼬리 > 몸 > 옷(몸 있는 종족만) > 머리 > 모자 > 귀, 뿔 > 소품 > 명암 > 얼굴, 무늬.
// 결과는 가로 줄 묶음(Run)이라 서버 컴포넌트가 그대로 <rect> 로 그린다. 같은 그림은 다시 계산하지 않는다.

import type { CrewClassKey, CrewRaceKey } from "@/lib/crew/catalog";
import * as A from "@/lib/crew/art/classes-adventure-sale";
import * as B from "@/lib/crew/art/classes-lounge-indie";
import type { Mood } from "@/lib/crew/art/face";
import { grid, shade, toRuns, type Run } from "@/lib/crew/art/pixel";
import { RACE_ART } from "@/lib/crew/art/races";
import { shinySwap } from "@/lib/crew/art/shiny";
import type { ClassArt } from "@/lib/crew/art/types";

export const CLASS_ART: Record<CrewClassKey, ClassArt> = { ...A, ...B };

const cache = new Map<string, Run[]>();

/** shiny: 시크릿 색으로 칠한다(art/shiny) */
export function crewSprite(race: CrewRaceKey, cls: CrewClassKey, mood: Mood, shiny = false): Run[] {
  const key = `${race}.${cls}.${mood}${shiny ? ".s" : ""}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const r = { ...RACE_ART[race], key: race }, c = CLASS_ART[cls], g = grid();
  r.back?.(g);
  r.body(g);
  if (r.clothed) c.cloth(g, r);
  r.head(g);
  c.hat(g, r);
  r.top?.(g);
  c.prop(g, r);
  const o = shade(g, shiny ? shinySwap(race) : {});
  r.face(o, mood);
  c.detail(o, r);
  const runs = toRuns(o);
  cache.set(key, runs);
  return runs;
}

/** 작은 원(프로필, 작성자)에서 쓸 범위. 몸이 짧은 종족은 위아래가 다르다. */
export const crewCrop = (race: CrewRaceKey) => RACE_ART[race].crop;

export type { Run };
