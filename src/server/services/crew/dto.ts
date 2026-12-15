// 도감 화면 계약. Drizzle 행 타입을 화면까지 흘리지 않는다(규약 1장).

import type { CrewCode } from "@/lib/crew/catalog";
import type { CrewPackKind } from "@/lib/crew/constants";
import type { DrawResult } from "@/lib/crew/draw";
import type { CrewGrade } from "@/lib/crew/grades";

/** 가진 카드 한 장. 시크릿 색은 같은 코드라도 따로 한 장이다 */
export type OwnedCardDto = { code: CrewCode; grade: CrewGrade; shiny: boolean };

export type DexDto = {
  cards: OwnedCardDto[];
  stars: number;
  profileCode: CrewCode | null;
  /** 프로필 카드를 시크릿 색으로 보이나 */
  profileShiny: boolean;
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
  /** 관리자: 팩이 떨어져도 계속 열 수 있다(openPacks 의 unlimited) */
  unlimited: boolean;
};

/** 연 결과 한 장(lib/crew/draw 의 DrawResult + 팩 종류) */
export type OpenedCardDto = DrawResult & { pack: CrewPackKind };

export type CrewActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
