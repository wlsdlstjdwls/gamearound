// 출시까지 남은 날을 말로 적는다 — 출시 예정 카드의 큰 글자(2026-12-30 사용자가 고른 시안 C5).
//
// 멀수록 뭉뚱그리는 이유: "334일 뒤" 는 감이 안 오는 수다. 2주까지는 날, 8주까지는 주, 그 뒤는 달로 말하고
// 정확한 날짜는 옆의 작은 글자가 맡는다. 디데이 표기("D-5")는 같이 그려 본 뒤 고르지 않았다.
// 날짜 열쇠("YYYY-MM-DD")끼리 견준다 — 시각을 섞으면 KST 자정 앞뒤로 하루가 어긋난다.
import { UPCOMING_LEFT_MESSAGES as M } from "@/lib/games/messages";

/** 이 날 수까지는 "N일 뒤" 로 적는다(2주) */
export const LEFT_DAYS_MAX = 14;
/** 이 날 수까지는 "N주 뒤" 로 적는다(8주). 넘으면 달로 적는다 */
export const LEFT_WEEKS_MAX = 56;
const DAY_MS = 86_400_000;
/** 달 어림에 쓰는 한 달의 날 수. 어림이라 "약" 을 붙인다 */
const MONTH_DAYS = 30;

const utc = (key: string) => Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10)));

/** 오늘(today)에서 출시일(day)까지의 날 수. 지난 날은 음수 */
export function daysUntil(day: string, today: string): number {
  return Math.round((utc(day) - utc(today)) / DAY_MS);
}

/** 남은 날을 적은 말. 오늘이거나 이미 지났으면(캐시된 카드가 자정을 넘겨 남은 경우) "오늘 출시" */
export function releaseLeftText(day: string, today: string): string {
  const n = daysUntil(day, today);
  if (n <= 0) return M.today;
  if (n === 1) return M.tomorrow;
  if (n <= LEFT_DAYS_MAX) return M.days(n);
  if (n <= LEFT_WEEKS_MAX) return M.weeks(Math.round(n / 7));
  return M.months(Math.max(2, Math.round(n / MONTH_DAYS)));
}
