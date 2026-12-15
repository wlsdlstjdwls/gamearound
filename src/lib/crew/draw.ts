// 뽑기 판정(기획서 5장, 2026-12-14 fitin 등급 사다리, 시크릿 색으로 갈아 끼움). 난수를 받는 순수 함수라 서버 액션도 테스트도 같은 규칙을 탄다.
// 판정은 서버만 한다 — 클라이언트는 결과를 받아 연출만 한다(기획서 8장).
//
// 팩 하나(fitin draw 와 같은 순서, 위 등급부터 굴려 처음 맞은 데서 멈춘다):
//   1. 에픽 굴림: 레어로 가진 카드 중 하나가 에픽으로(후보가 없으면 굴리지 않는다)
//   2. 레어 굴림: 일반으로 가진 카드 중 하나가 레어로. 없는 카드는 후보가 아니다(사용자 "일반 카드가 먼저 나와야지")
//   3. 못 맞으면: 아직 없는 카드 하나를 일반으로. 다 가졌으면 별 1개(그 카드를 보여 주며 "가진 카드라 별로 바뀌었어요")
//   카드가 나왔으면 시크릿 색을 한 번 더 굴린다. 맞으면 그 카드의 시크릿 색 쪽 상태만 보고 다시 정한다.
import { CREW_CARDS, type CrewCard, type CrewCode, type CrewFamily, type CrewRaceKey } from "@/lib/crew/catalog";
import { CREW_FAVORED_RATE, CREW_SHINY_RATE, CREW_STAR_PER_DRAW } from "@/lib/crew/constants";
import { CREW_GRADES, CREW_MAX_GRADE, nextGrade, type CrewGrade } from "@/lib/crew/grades";

export type Rng = () => number;

/** 회원이 가진 카드: 오리지널과 시크릿 색을 따로, 코드마다 가장 높은 등급 */
export type Book = { orig: ReadonlyMap<string, CrewGrade>; shiny: ReadonlyMap<string, CrewGrade> };
export const emptyBook = (): Book => ({ orig: new Map(), shiny: new Map() });

/** new: 처음 얻음(늘 일반), upgrade: 가진 카드가 한 칸 오름(from → grade), star: 줄 카드가 없어 별로 바뀜 */
export type DrawOutcome = "new" | "upgrade" | "star";
export type DrawResult = { code: CrewCode; grade: CrewGrade; from: CrewGrade | null; shiny: boolean; outcome: DrawOutcome; stars: number };

const pickOne = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

const fresh = (code: CrewCode, shiny: boolean): DrawResult => ({ code, grade: 0, from: null, shiny, outcome: "new", stars: 0 });
const up = (code: CrewCode, from: CrewGrade, shiny: boolean): DrawResult => ({ code, grade: (from + 1) as CrewGrade, from, shiny, outcome: "upgrade", stars: 0 });
const star = (code: CrewCode, grade: CrewGrade, shiny: boolean): DrawResult => ({ code, grade, from: null, shiny, outcome: "star", stars: CREW_STAR_PER_DRAW });

function drawFrom(book: Book, pool: readonly CrewCard[], rng: Rng): DrawResult {
  for (let to = CREW_MAX_GRADE; to >= 1; to -= 1) {
    const from = (to - 1) as CrewGrade;
    // 일반 칸(from 0)도 "가진" 카드만 — 없는 카드는 has 가 거짓이라 빠진다
    const cands = pool.filter((c) => book.orig.has(c.code) && book.orig.get(c.code) === from);
    if (cands.length > 0 && rng() < CREW_GRADES[to].promoteRate) return up(pickOne(cands, rng).code, from, false);
  }
  const unowned = pool.filter((c) => !book.orig.has(c.code));
  if (unowned.length > 0) return fresh(pickOne(unowned, rng).code, false);
  const c = pickOne(pool, rng);
  return star(c.code, book.orig.get(c.code) ?? 0, false);
}

/** 카드가 나왔으면 시크릿 색을 굴린다. 맞으면 오리지널 결과는 버리고 그 카드의 시크릿 색 상태로만 정한다(fitin 표) */
function rollShiny(book: Book, r: DrawResult, rng: Rng): DrawResult {
  if (r.outcome === "star" || rng() >= CREW_SHINY_RATE) return r;
  const have = book.shiny.get(r.code);
  if (have === undefined) return fresh(r.code, true);
  const next = nextGrade(have);
  if (next && rng() < CREW_GRADES[next.to].promoteRate) return up(r.code, have, true);
  return star(r.code, have, true);
}

/** 팩 하나를 연다. favored 가 있으면 절반은 그 계열 안에서, 나머지는 192장 전체에서 고른다 */
export function drawPack(book: Book, favored: CrewFamily | null, rng: Rng): DrawResult {
  const pool: readonly CrewCard[] = favored && rng() < CREW_FAVORED_RATE ? CREW_CARDS.filter((c) => c.family === favored) : CREW_CARDS;
  return rollShiny(book, drawFrom(book, pool, rng), rng);
}

/** 고르는 팩의 후보: 고른 종족과 계열 안에서 아직 없는 카드. 비면 이미 다 모은 것이다 */
export function pickCandidates(book: Book, race: CrewRaceKey, family: CrewFamily): CrewCard[] {
  return CREW_CARDS.filter((c) => c.race === race && c.family === family && !book.orig.has(c.code));
}

/** 고르는 팩을 연다. 아직 없는 카드만 일반으로 나온다(시크릿 색은 다른 팩과 같이 굴린다) */
export function drawPick(book: Book, race: CrewRaceKey, family: CrewFamily, rng: Rng): DrawResult | null {
  const pool = pickCandidates(book, race, family);
  if (pool.length === 0) return null;
  return rollShiny(book, fresh(pickOne(pool, rng).code, false), rng);
}

/** 결과를 가진 카드에 반영한 새 책. 등급은 오르기만 한다 — 여러 장을 한 번에 열 때 앞 장의 결과가 뒷 장 판정에 들어간다 */
export function applyResult(book: Book, r: DrawResult): Book {
  if (r.outcome === "star") return book;
  const side = new Map(r.shiny ? book.shiny : book.orig);
  side.set(r.code, Math.max(side.get(r.code) ?? 0, r.grade) as CrewGrade);
  return r.shiny ? { orig: book.orig, shiny: side } : { orig: side, shiny: book.shiny };
}
