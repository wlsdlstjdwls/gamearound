// 비슷한 게임의 첫 할인(2026-12-16 사용자 "할인한 적 없어도 예측은 할 수 있잖아, 게임이 보통 첫 할인에 몇 % 하는지 통계적으로").
//
// "비슷한" 은 같은 스토어(스팀), 비슷한 정가대다. 장르나 퍼블리셔로 더 좁히면 칸마다 표본이 몇 개 안 남는다 —
// 첫 할인을 처음부터 본 게임은 기록이 시작된 2024-12 뒤에 나온 게임뿐이라 모수가 크지 않다.
// 셈(중앙값, 표본 수)은 sync/first-discount-peers 가 하루 한 번 DB 에서 하고, 여기는 칸을 나누고 고르는 규칙만 둔다.

import { z } from "zod";

/**
 * 정가대의 위 경계(원). 스팀 한국 정가가 몰리는 자리로 잘랐다 — 1만 원 아래(소품), 2만 원 아래(인디 주력),
 * 4만 원 아래(중형), 그 위(대형). 칸 번호는 이 배열의 위치이고 마지막 칸은 경계가 없다
 */
export const PEER_PRICE_BANDS = [10_000, 20_000, 40_000] as const;
/** site_settings 키. 하루 크론(sync/first-discount-peers)이 쓰고 services/settings 가 읽는다 — 둘이 같은 이름을 보게 여기 둔다 */
export const PEER_SETTING_KEY = "first_discount_peers";
/** 표본이 이보다 적은 칸은 말하지 않는다 — 몇 개로 낸 중앙값은 한 게임의 할인율과 다를 게 없다 */
export const PEER_MIN_COUNT = 20;

/** 한 정가대의 첫 할인 통계. days 는 출시에서 첫 할인까지 걸린 날(중앙값) */
export type PeerStats = { band: number; pct: number; days: number | null; count: number };

export function bandOf(listPrice: number): number {
  const i = PEER_PRICE_BANDS.findIndex((upper) => listPrice < upper);
  return i === -1 ? PEER_PRICE_BANDS.length : i;
}

/** 그 정가의 칸 통계. 표본이 모자라면 null */
export function peerFor(stats: PeerStats[], listPrice: number): PeerStats | null {
  const s = stats.find((x) => x.band === bandOf(listPrice));
  return s && s.count >= PEER_MIN_COUNT && s.pct > 0 ? s : null;
}

const storedSchema = z.object({
  stats: z.array(z.object({ band: z.number().int(), pct: z.number(), days: z.number().nullable(), count: z.number().int() })),
});

/** site_settings 에 담긴 값을 읽는다. 모양이 틀리면 빈 목록 */
export function parsePeerStats(value: unknown): PeerStats[] {
  const parsed = storedSchema.safeParse(value);
  return parsed.success ? parsed.data.stats : [];
}
