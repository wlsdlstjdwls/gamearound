// 도감 수치. 근거는 기획서(docs/기획_캐릭터카드_뽑기_도감_2026-12-11.md)의 장 번호다.
// 지급량은 "팍팍 준다"(2026-12-11 사용자 결정)를 기준으로 잡은 제안값이고, 돌려 보며 이 파일만 바꾼다.

import type { CrewFamily } from "@/lib/crew/catalog";

/**
 * 팩 종류. DB 열거형(server/db/schema-crew 의 crew_pack_kind)과 같은 값이다 — 스키마가 @/lib 를 끌어오지 않는 규칙이라
 * 여기 따로 두고, services/crew 가 두 쪽이 같은지 타입으로 확인한다.
 */
export type CrewPackKind = "welcome" | "daily" | "sale" | "pick";

const DAY_MS = 24 * 60 * 60 * 1000;

/** 레어가 나올 확률(5.1, 2026-12-11 사용자 확정 10%) */
export const CREW_RARE_RATE = 0.1;

/** 중복 일반 카드는 별 1개, 이미 가진 레어가 또 나오면 별 3개(5장, 5.1) */
export const CREW_DUPE_STARS = 1;
export const CREW_RARE_DUPE_STARS = 3;

/** 고르는 팩 별 5개, 레어 올리기 별 10개(2026-12-11 사용자 확정) */
export const CREW_PICK_COST = 5;
export const CREW_UPGRADE_COST = 10;

/** 한 번에 여는 팩 수의 상한. fitin 의 덱 넘기기 연출이 9장까지 보기 좋았다(5장) */
export const CREW_OPEN_MAX = 9;

/** 첫 방문 팩 5개, 1년(4장) */
export const CREW_WELCOME_PACKS = 5;
/** 오늘의 팩 하루 2개, 그날 자정(한국 시간)에 사라진다(4장) */
export const CREW_DAILY_PACKS = 2;
/** 세일 팩: 찜한 게임 가격 알림마다 1개, 하루 3개까지(4장, 9장) */
export const CREW_SALE_DAILY_CAP = 3;
/** 받은 팩이 열 수 있는 기간(4장 표 "1년") */
export const CREW_PACK_TTL_MS = 365 * DAY_MS;

/**
 * 팩마다 잘 나오는 계열(4장). 그 계열이 나올 확률을 절반으로 올리고 나머지는 고르게(제안값).
 * 첫 방문, 오늘의 팩은 기울이지 않는다 — 처음엔 여러 계열을 고루 만나야 도감이 재밌다.
 */
export const CREW_FAVORED_RATE = 0.5;
export const CREW_FAVORED_FAMILY: Partial<Record<CrewPackKind, CrewFamily>> = { sale: "sale" };

/** 여는 순서: 오늘의 팩이 먼저(그날 지나면 사라진다), 그다음 기한이 빠른 팩부터(4장) */
export const CREW_OPEN_ORDER: readonly CrewPackKind[] = ["daily", "sale", "welcome", "pick"];
