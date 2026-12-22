// 줄임말 검색의 규칙(2026-12-22). 검색어 글자가 제목 **낱말의 첫머리**에서 차례로 이어지면 같은 게임으로 본다.
// "프풋2" 는 "프리스타일 풋볼 2", "디아4" 는 "디아블로 IV", "gta5" 는 "Grand Theft Auto V" 다.
//
// 약어를 저장하지 않고 검색할 때 제목에서 바로 따지는 이유: 게임은 매일 새로 등록된다. 저장하는 방식이면
// 새 게임마다 누가 약어를 넣어야 하지만, 이 규칙은 제목만 있으면 등록된 순간부터 통한다.
//
// 정규식으로 푸는 이유: 순위를 매기고 자르는 일을 DB 가 한다(services/games/title-search). 낱말 경계가
// 필요해서 정규화 컬럼(title_ko_norm, 띄어쓰기를 지운 값)이 아니라 원래 제목에 건다.
// 같은 뼈대를 JS 문법으로도 뽑을 수 있게 둔 것은 테스트 때문이다 — 테스트는 DB 를 건드리지 않는다.
import { ROMAN_NUMERALS } from "@/lib/slug";

/** 한 글자는 낱말 첫 글자 하나라 카탈로그 대부분에 걸린다. 자동완성의 SUGGEST_MIN_CHARS 와 같은 까닭이다 */
export const ACRONYM_MIN_CHARS = 2;
/**
 * 이보다 긴 말은 줄임말이 아니라 제목을 그대로 친 것이다 — 부분 일치와 유사도가 맡는다.
 * 실측(2026-12-22)한 줄임말은 2~5자였고("프풋2", "레데리2", "몬헌와일즈"), 12 는 "디아블로4" 처럼 제목에 숫자만 바꿔 친 말까지 받는 여유다.
 */
export const ACRONYM_MAX_CHARS = 12;

/** 정규식 방언. 뼈대는 같고 글자 묶음 표기만 다르다 */
export type RegexFlavor = { alnum: string; notAlnum: string; alpha: string };
/** Postgres(ARE). 정규화 컬럼의 생성식이 쓰는 [:alnum:] 과 같은 묶음이라 한글도 글자로 친다 */
export const PG_FLAVOR: RegexFlavor = { alnum: "[[:alnum:]]", notAlnum: "[^[:alnum:]]", alpha: "[[:alpha:]]" };
/** JS(u 플래그). lib/slug 의 normalizeForSearch 가 쓰는 묶음과 같다 */
export const JS_FLAVOR: RegexFlavor = { alnum: "[\\p{L}\\p{N}]", notAlnum: "[^\\p{L}\\p{N}]", alpha: "\\p{L}" };

/** 아라비아 숫자 → 로마 숫자 표기. 스토어는 "디아블로 IV" 라 적고 사람은 "디아4" 라 친다 */
const ROMAN_BY_NUMBER = new Map(Object.entries(ROMAN_NUMERALS).map(([roman, n]) => [String(n), roman]));

/** 검색어를 글자 하나씩, 숫자는 덩어리째로 가른다. "프풋12" 는 프, 풋, 12 다 */
function units(norm: string): string[] {
  return norm.match(/\p{N}+|\p{L}/gu) ?? [];
}

const isNumber = (unit: string) => /^\p{N}/u.test(unit);

/**
 * 줄임말 정규식을 만든다. 받는 값은 **정규화한 검색어**(글자와 숫자뿐)다 — 그래서 이스케이프할 것이 없다.
 * 대소문자를 가리지 않고 걸어야 한다(Postgres `~*`, JS `i`).
 *
 * 뼈대: 첫 글자는 낱말 첫머리에서 시작하고, 다음 글자는 바로 붙어 오거나(같은 낱말을 이어 읽음)
 * 그 낱말의 나머지와 구분자를 건너 **다음 낱말의 첫머리**에 온다. 낱말을 통째로 건너뛰지는 않는다 —
 * 실측에서 건너뛰기를 허용하면 "몬헌" 이 "몬스터 서바이버즈: 헌팅 와일즈" 에 걸렸다.
 *
 * 숫자는 낱말 전체가 같아야 한다("2" 가 "2024" 에 걸리면 안 된다). 대신 글자에 붙어 있어도 된다("용과 같이8").
 * 로마 숫자 표기는 따로 떨어진 낱말일 때만 받는다 — "div" 의 iv 는 4 가 아니다.
 */
export function buildAcronymPattern(norm: string, f: RegexFlavor): string | null {
  const us = units(norm);
  if (us.length === 0 || us.join("") !== norm) return null;
  return `(?:^|${f.notAlnum})${us.map((unit, i) => unitPart(unit, i === 0, f)).join("")}`;
}

/** 글자 하나(또는 숫자 덩어리)가 앞 글자 뒤에 어떻게 이어질 수 있는지. first 면 앞 글자가 없다 */
function unitPart(unit: string, first: boolean, f: RegexFlavor): string {
  const nextWord = `${f.alnum}*${f.notAlnum}+`;
  if (!isNumber(unit)) return first ? unit : `(?:${nextWord})?${unit}`;
  if (first) return `${unit}(?![0-9])`;
  const roman = ROMAN_BY_NUMBER.get(unit);
  const arabic = `${f.alpha}*${f.notAlnum}*${unit}(?![0-9])`;
  return roman ? `(?:${arabic}|${nextWord}${roman}(?!${f.alnum}))` : `(?:${arabic})`;
}

/**
 * 통칭을 푼 말(lib/search/nicknames)에 거는 정규식. 풀이(phrase)는 **글자를 건너뛰지 않고** 그대로 있어야 하고,
 * 뒤에 붙은 말(rest, "바하4" 의 4)만 줄임말 규칙으로 잇는다.
 *
 * 풀이까지 줄임말 규칙에 태우면 안 되는 이유(2026-12-22 실측): "피파" 를 푼 "fifa" 가 낱말 첫머리 규칙으로
 * "FInal FAntasy" 에 걸려 피파 검색에 파이널 판타지가 줄줄이 나왔다. 풀이는 사람이 적은 온전한 말이라 줄여 읽을 까닭이 없다.
 * 띄어쓰기와 기호만 사이에 둘 수 있다("residentevil" 이 "Resident Evil" 에).
 */
export function buildPhrasePattern(phrase: string, rest: string, f: RegexFlavor): string | null {
  const chars = units(phrase);
  const tail = units(rest);
  if (chars.length === 0 || chars.join("") !== phrase || tail.join("") !== rest) return null;
  return `(?:^|${f.notAlnum})${chars.join(`${f.notAlnum}*`)}${tail.map((unit) => unitPart(unit, false, f)).join("")}`;
}

/**
 * 줄임말 정규식보다 먼저 거는 값싼 거름(LIKE, 정규화 컬럼용). 검색어의 **글자가 순서대로 들어 있지 않으면** 줄임말일 수 없다.
 * 정규식은 행마다 돌리기에 비싸다 — 본편 4만여 행에 정규식만 걸면 검색이 0.2초 늘었다(2026-12-22 실측).
 * 숫자는 뺀다: 제목이 로마 숫자로 적혀 있으면("IV") 정규화 컬럼에 그 숫자가 없다.
 */
export function subsequenceLike(norm: string): string {
  return `%${units(norm).filter((u) => !isNumber(u)).join("%")}%`;
}

/** 검색에 거는 줄임말 정규식(Postgres). 길이가 규칙 밖이면 null — 호출부가 이 조건을 통째로 뺀다 */
export function acronymPattern(norm: string): string | null {
  if (norm.length < ACRONYM_MIN_CHARS || norm.length > ACRONYM_MAX_CHARS) return null;
  return buildAcronymPattern(norm, PG_FLAVOR);
}

/** 같은 규칙의 JS 판. 테스트와 화면 쪽 판정이 DB 없이 같은 답을 낸다 */
export function matchesAcronym(norm: string, title: string): boolean {
  if (norm.length < ACRONYM_MIN_CHARS || norm.length > ACRONYM_MAX_CHARS) return false;
  const pattern = buildAcronymPattern(norm, JS_FLAVOR);
  return pattern !== null && new RegExp(pattern, "iu").test(title);
}
