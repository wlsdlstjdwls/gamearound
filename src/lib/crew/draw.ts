// 뽑기 판정(기획서 5장, 5.1). 난수를 받아서 쓰는 순수 함수라 서버 액션도 테스트도 같은 규칙을 탄다.
// 판정은 서버만 한다 — 클라이언트는 결과를 받아 연출만 한다(기획서 8장).

import { CREW_CARDS, type CrewCard, type CrewCode, type CrewFamily, type CrewRaceKey } from "@/lib/crew/catalog";
import { CREW_DUPE_STARS, CREW_FAVORED_RATE, CREW_RARE_DUPE_STARS, CREW_RARE_RATE } from "@/lib/crew/constants";

export type Rng = () => number;

/** 회원이 가진 카드: 코드마다 레어판을 가졌는지 */
export type Owned = ReadonlyMap<string, { rare: boolean }>;

/**
 * new: 처음 얻음, newRare: 처음인데 레어(일반과 레어를 함께 얻는다), upgrade: 가진 일반이 레어로,
 * dupe: 가진 일반이 또(별 1), rareDupe: 가진 레어가 또(별 3)
 */
export type DrawOutcome = "new" | "newRare" | "upgrade" | "dupe" | "rareDupe";
export type DrawResult = { code: CrewCode; rare: boolean; outcome: DrawOutcome; stars: number };

const pickOne = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

/** 결과 카드가 회원에게 무엇이 되는지 정한다. 가진 카드 상태는 바꾸지 않는다 — 여러 장을 열 때는 부르는 쪽이 이어 반영한다. */
export function settle(owned: Owned, code: CrewCode, rare: boolean): DrawResult {
  const have = owned.get(code);
  if (rare) {
    if (!have) return { code, rare, outcome: "newRare", stars: 0 };
    return have.rare ? { code, rare, outcome: "rareDupe", stars: CREW_RARE_DUPE_STARS } : { code, rare, outcome: "upgrade", stars: 0 };
  }
  if (!have) return { code, rare, outcome: "new", stars: 0 };
  return { code, rare, outcome: "dupe", stars: CREW_DUPE_STARS };
}

/** 팩 하나를 연다. favored 가 있으면 절반은 그 계열 안에서, 나머지는 192장 전체에서 고르게 뽑는다. */
export function drawPack(owned: Owned, favored: CrewFamily | null, rng: Rng): DrawResult {
  const pool: readonly CrewCard[] = favored && rng() < CREW_FAVORED_RATE ? CREW_CARDS.filter((c) => c.family === favored) : CREW_CARDS;
  const card = pickOne(pool, rng);
  return settle(owned, card.code, rng() < CREW_RARE_RATE);
}

/** 고르는 팩의 후보: 고른 종족과 계열 안에서 아직 없는 카드(5장). 비면 이미 다 모은 것이다. */
export function pickCandidates(owned: Owned, race: CrewRaceKey, family: CrewFamily): CrewCard[] {
  return CREW_CARDS.filter((c) => c.race === race && c.family === family && !owned.has(c.code));
}

/** 고르는 팩을 연다. 아직 없는 카드만 나오고, 레어 확률은 다른 팩과 같다. */
export function drawPick(owned: Owned, race: CrewRaceKey, family: CrewFamily, rng: Rng): DrawResult | null {
  const pool = pickCandidates(owned, race, family);
  if (pool.length === 0) return null;
  return settle(owned, pickOne(pool, rng).code, rng() < CREW_RARE_RATE);
}

/** 결과를 가진 카드에 반영한 새 지도. 여러 장을 한 번에 열 때 앞 장의 결과가 뒷 장의 중복 판정에 들어간다. */
export function applyResult(owned: Owned, r: DrawResult): Map<string, { rare: boolean }> {
  const next = new Map(owned);
  const prev = next.get(r.code);
  next.set(r.code, { rare: Boolean(prev?.rare) || r.rare });
  return next;
}
