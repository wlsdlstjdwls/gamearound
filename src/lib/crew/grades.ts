// 카드 등급 사다리(2026-12-14, fitin-app 의 등급 개편 d54a7ee2 를 옮겼다 — 사용자 "최신 fitin 기능 가져와").
// 일반 → 레어 → 에픽. 한 칸씩만 오르고 내려가지 않는다. 카드는 가장 높은 등급 하나만 적고, 아래 등급 모습은 가진 것으로 본다.
// 사용자 결정(같은 날 "일반 카드가 먼저 나와야지"): 없는 카드는 늘 일반으로 온다. fitin 은 없는 카드가 바로 레어로 나오기도 하지만 여기서는 막는다.
// 확률, 비용은 fitin 서버 정책 CHARACTER_GRADES 의 값이다(레어 승급 5%, 별 5개 | 에픽 승급 3%, 별 10개 — 비용은 단계 × 5).

export type CrewGrade = 0 | 1 | 2;

export const CREW_GRADES = [
  { level: 0, key: "normal", name: "일반", promoteRate: 0, cost: 0 },
  { level: 1, key: "rare", name: "레어", promoteRate: 0.05, cost: 5 },
  { level: 2, key: "epic", name: "에픽", promoteRate: 0.03, cost: 10 },
] as const satisfies readonly { level: CrewGrade; key: string; name: string; promoteRate: number; cost: number }[];

export const CREW_MAX_GRADE: CrewGrade = 2;

export const isCrewGrade = (n: unknown): n is CrewGrade => n === 0 || n === 1 || n === 2;

/** DB 의 작은 정수를 등급으로. 모르는 값은 아는 가장 높은 등급으로 본다(fitin 과 같은 규칙 — 등급이 늘어도 옛 화면이 깨지지 않게) */
export const toGrade = (n: number | null | undefined): CrewGrade => (n == null || n <= 0 ? 0 : n >= CREW_MAX_GRADE ? CREW_MAX_GRADE : (n as CrewGrade));

export const gradeName = (g: CrewGrade) => CREW_GRADES[g].name;

/** 한 칸 위 등급과 그 비용. 이미 꼭대기면 null */
export function nextGrade(g: CrewGrade): { to: CrewGrade; cost: number } | null {
  if (g >= CREW_MAX_GRADE) return null;
  const to = (g + 1) as CrewGrade;
  return { to, cost: CREW_GRADES[to].cost };
}
