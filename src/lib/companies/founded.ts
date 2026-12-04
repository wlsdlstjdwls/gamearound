// 회사 설립일이 쓸 만한 날짜인지 가린다. IGDB, 위키데이터 두 어댑터가 같이 쓴다.
//
// 왜 필요한가(2026-12-04 실측): IGDB 가 Northend Games 의 start_date 로 "모름" 자리 값을 줬고,
// 그게 0000-12-31 로 바뀌어 UPDATE 가 통째로 실패했다. Postgres date 에는 0년이 없다.
// 한 칸이 깨지면 그 회사의 나머지 칸(소개, 로고, 확인 시각)도 못 써서 회차마다 같은 회사를 다시 묻고 다시 실패했다.
// 위키데이터도 기원전 값(-0500 등)을 줄 수 있어 같은 자리에서 막는다.

/**
 * 이보다 이른 설립 연도는 버린다. 게임, 장난감 회사 가운데 오래된 축(닌텐도 1889년)보다 넉넉히 앞이다.
 * 이보다 이른 값은 실제 설립일이 아니라 자리 채움 값으로 본다.
 */
export const MIN_FOUNDED_YEAR = 1800;

/** YYYY-MM-DD 가 쓸 만하면 그대로, 연도가 너무 이르거나 미래면 null */
export function plausibleFoundedDate(iso: string | null, now: Date = new Date()): string | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-\d{2}-\d{2}$/);
  if (!m) return null;
  const year = Number(m[1]);
  return year >= MIN_FOUNDED_YEAR && year <= now.getUTCFullYear() ? iso : null;
}
