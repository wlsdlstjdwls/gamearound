// 결과마다 카드 아래 문구와 카드 위 도장. fitin 카드팩 무대의 문구 흐름(새 카드, 가진 카드, 그런데 잠깐만요, 업그레이드)을 우리 결과 종류에 맞췄다.
// 2026-12-14 등급 사다리, 시크릿 색: 결과는 새 카드(늘 일반), 한 칸 오름, 별 셋이고, 시크릿 색이 그 위에 얹힌다.
import type { CardStamp } from "@/components/crew/stage/spin-card";
import { gradeName, type CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import type { OpenedCardDto } from "@/server/services/crew/dto";

const S = M.stage;

/** rainbow: 제목 첫머리에서 무지개 글자로 칠할 낱말 */
export type Caption = { title: string; sub: string; rainbow?: string };

/** 새로 생긴 것(새 카드, 한 칸 오름) */
export const isGain = (c: OpenedCardDto) => c.outcome !== "star";

/** 큰 등장(어두워졌다가 무지개 고리, 도장)을 바로 하는 카드: 처음 얻은 시크릿 색(fitin 규칙 — 에픽은 늘 업그레이드 끝에 이어 붙는다) */
export const isBigReveal = (c: OpenedCardDto) => c.outcome === "new" && c.shiny;

/** 공개 순간 카드에 보일 등급: 오름은 오르기 전 등급으로 뒤집혔다가 두구두구 뒤 바뀐다 */
export const gradeBefore = (c: OpenedCardDto): CrewGrade => (c.outcome === "upgrade" && c.from !== null ? c.from : c.grade);

/** 앞면이 보이는 순간의 문구. sub 는 결과에 따로 할 말이 없을 때 쓰는 안내(한 장: 돌려 보세요, 묶음: 다음 카드) */
export function revealCaption(c: OpenedCardDto, sub: string): Caption {
  if (c.outcome === "new") return c.shiny ? { title: S.capNewShiny, sub: S.capNewShinySub, rainbow: S.shinyWord } : { title: S.capNew, sub };
  if (c.outcome === "upgrade") return { title: S.capOwned, sub: S.capWait };
  return { title: S.capOwned, sub: fill(S.capStars, { 별: c.stars }) };
}

/** 두구두구 끝 문구: "레어로 올랐어요" */
export function upgradedCaption(c: OpenedCardDto, sub: string): Caption {
  const word = gradeName(c.grade);
  return { title: fill(S.capUpgraded, { 등급: S.gradeTo[c.grade] }), sub: fill(sub, { 등급: word }), rainbow: word };
}

/** 큰 등장 도장: 시크릿 색이면 SECRET, 에픽이면 EPIC */
export const bigStamp = (c: OpenedCardDto) => (c.shiny && c.outcome === "new" ? S.stampSecret : S.stampEpic);

export function stampFor(c: OpenedCardDto): CardStamp {
  return c.outcome === "new" ? { text: S.stampNew, owned: false } : { text: S.stampOwned, owned: true };
}

/** 여러 장 열기 끝 문구: "팩 9개를 열었어요" / "새 카드 3장, 업그레이드 1장, 새 시크릿 컬러 1장, 별 4개. 카드를 누르면 크게 볼 수 있어요" */
export function bulkCaption(list: readonly OpenedCardDto[]): Caption {
  const fresh = list.filter((c) => c.outcome === "new" && !c.shiny).length;
  const shiny = list.filter((c) => c.outcome === "new" && c.shiny).length;
  const ups = list.filter((c) => c.outcome === "upgrade").length;
  const stars = list.reduce((a, c) => a + c.stars, 0);
  const parts = [
    fresh && fill(S.partNew, { 개수: fresh }),
    ups && fill(S.partUpgrade, { 개수: ups }),
    shiny && fill(S.partShiny, { 개수: shiny }),
    stars && fill(S.partStars, { 개수: stars }),
  ].filter(Boolean);
  return { title: fill(S.capBulk, { 개수: list.length }), sub: `${parts.length ? `${parts.join(", ")}. ` : ""}${S.capBulkTap}` };
}
