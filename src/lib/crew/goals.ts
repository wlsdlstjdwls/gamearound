// 등급별 장 수(도감 요약 숫자). 예전 "다음 목표" 줄도 여기서 만들었지만 2026-12-15 사용자 "없애줘" 로 뺐다.
import type { Book } from "@/lib/crew/draw";
import { CREW_MAX_GRADE } from "@/lib/crew/grades";

const atLeast = (m: ReadonlyMap<string, number>, g: number) => [...m.values()].filter((v) => v >= g).length;

/** 등급별 장 수(레어 이상, 에픽) — 머리 판 숫자 */
export const gradeCounts = (book: Book) => ({ rare: atLeast(book.orig, 1), epic: atLeast(book.orig, CREW_MAX_GRADE) });
