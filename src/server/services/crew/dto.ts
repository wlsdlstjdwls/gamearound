// 도감 화면 계약. Drizzle 행 타입을 화면까지 흘리지 않는다(규약 1장).

import type { CrewCode } from "@/lib/crew/catalog";
import type { CrewPackKind } from "@/lib/crew/constants";
import type { DrawOutcome } from "@/lib/crew/draw";

export type OwnedCardDto = { code: CrewCode; rare: boolean };

export type DexDto = {
  cards: OwnedCardDto[];
  stars: number;
  profileCode: CrewCode | null;
  preferCrew: boolean;
  /** 지금 열 수 있는 팩 수(오늘의 팩 남은 것 + 받아 둔 팩) */
  packs: number;
  dailyLeft: number;
  /** 받아 둔 팩 중 기한이 가장 빠른 날(한국 날짜)과 그날까지인 개수. 오늘의 팩은 세지 않는다 */
  soonest: { day: string; count: number } | null;
  /** 이번 요청에서 처음 도감을 열어 첫 카드와 첫 방문 팩을 받았는가 */
  justJoined: boolean;
  /** 오늘 한국 날짜. 기한에 연도를 붙일지 화면이 정한다 */
  today: string;
};

export type OpenedCardDto = { code: CrewCode; rare: boolean; outcome: DrawOutcome; stars: number; pack: CrewPackKind };

export type CrewActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
