// 같은 게임의 판매 단위(SKU) 가운데 어느 것이 "그 게임" 인지 제목으로 가른다.
//
// 왜 필요한가(2026-12-16 실측): 스토어 발견은 같은 게임의 에디션을 여러 벌 내보내는데, 먼저 본 SKU 가 ref 를 차지하고
// 나중에 본 SKU 는 "다른 SKU" 로 버려졌다(sync/store-targets). 디럭스가 먼저 오면 그 게임의 Xbox 가격이 디럭스 값이 된다.
// 프리스타일 풋볼 2 는 스팀, PS5 가 39,000원인데 Xbox 만 디럭스 49,000원이 붙었고, 같은 꼴이 Xbox 에서 65건 나왔다.
//
// 세 단계로만 나눈다. 무엇이 더 비싼지 가리려는 게 아니라 "기본판인가, 웃돈 판인가" 만 본다:
//   0 기본판 — 에디션 낱말이 없거나 스탠다드라고 밝힌 것
//   1 그 밖의 이름 붙은 판(서포터, 스페셜, 파이널 컷 등) — 기본판인지 웃돈 판인지 제목만으로는 모른다
//   2 웃돈 판 — 디럭스, 얼티밋, 골드, 컴플리트처럼 본편에 무언가를 얹은 판
// 1 을 따로 두는 이유: "Taxi Life - Supporter Edition", "더 크루 2 Special Edition" 은 기본판보다 싼 경우도 비싼 경우도 있었다.
// 모르는 것을 기본판으로 치면 엉뚱한 SKU 로 갈아 끼운다 — 갈아 끼우기는 0 과 2 사이에서만 한다.

/** 웃돈 판 낱말. 영문은 낱말 경계로, 한글은 부분 문자열로 본다(한글 제목은 "디럭스에디션" 처럼 붙기도 한다) */
const PREMIUM_LATIN = /\b(?:deluxe|ultimate|gold|premium|complete|collector'?s?|definitive|super\s+deluxe)\b/i;
const PREMIUM_HANGUL = /(?:디럭스|얼티밋|얼티메이트|골드|프리미엄|컴플리트|완전판|궁극판|소장판|결정판)/;

/** 기본판이라고 밝힌 표시 */
const STANDARD = /\bstandard\b|스탠다드|일반판|통상판|기본판/i;

/** 이름 붙은 판 표시. 이게 있는데 웃돈 낱말도 스탠다드도 아니면 1 이다 */
const NAMED_EDITION = /\b(?:edition|bundle|final\s+cut)\b|에디션|번들|특별판|한정판|디럭스판/i;

/** PC 전용 SKU 표시. Xbox 는 같은 게임의 PC 판을 따로 판다 — 콘솔 행에 붙일 기본판이 아니다 */
const PC_ONLY = /\((?:pc|windows)\)/i;

export type EditionRank = 0 | 1 | 2;

export function editionRank(title: string): EditionRank {
  const t = title.normalize("NFKC");
  if (STANDARD.test(t)) return 0;
  if (PREMIUM_LATIN.test(t) || PREMIUM_HANGUL.test(t)) return 2;
  if (NAMED_EDITION.test(t) || PC_ONLY.test(t)) return 1;
  return 0;
}

/**
 * 지금 붙은 SKU(current)를 후보(candidate)로 갈아 끼워야 하는가.
 *
 * 게임 제목이 기본판일 때만 본다 — 우리 행 자체가 "Code Vein Deluxe Edition" 이면 디럭스가 맞는 짝이다.
 * 게임 제목에 웃돈 낱말이 있어도 "Ultimate Sheep Raccoon" 처럼 이름의 일부일 수 있는데, 그때는 붙은 SKU 와
 * 후보 모두 같은 낱말을 달고 와서 등급 차이가 나지 않는다 — 갈아 끼우지 않는 쪽으로 떨어진다.
 */
export function prefersStandardSku(input: { gameTitle: string; current: string; candidate: string }): boolean {
  if (editionRank(input.gameTitle) !== 0) return false;
  return editionRank(input.current) === 2 && editionRank(input.candidate) === 0;
}
