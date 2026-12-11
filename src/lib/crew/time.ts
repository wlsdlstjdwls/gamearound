// 도감의 하루 경계. 오늘의 팩은 한국 자정에 바뀐다(기획서 4장). 한국은 서머타임이 없어 +9시간 고정이다(lib/calendar 와 같은 사정).

import { todayIsoKst } from "@/lib/calendar";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘 한국 날짜 "2026-12-11" */
export const crewDay = (now: number) => todayIsoKst(now);

/** 다음 한국 자정(오늘의 팩이 사라지는 시각) */
export function nextKstMidnight(now: number): Date {
  const kstMs = now + KST_OFFSET_MS;
  const startOfKstDay = kstMs - (((kstMs % DAY_MS) + DAY_MS) % DAY_MS);
  return new Date(startOfKstDay + DAY_MS - KST_OFFSET_MS);
}

/** 오늘의 팩 근거 키. 하루 n 번째 팩마다 하나 — 유일 제약이 하루 개수를 막는다 */
export const dailyKeyPrefix = (day: string) => `daily:${day}#`;
export const dailyGrantKey = (day: string, n: number) => `${dailyKeyPrefix(day)}${n}`;
/** 세일 팩 근거 키. 같은 게임은 하루 한 번(가격 알림이 하루에 여러 번 와도) */
export const saleGrantKey = (gameId: string, day: string) => `sale:${gameId}:${day}`;
export const welcomeGrantKey = (n: number) => `welcome#${n}`;
