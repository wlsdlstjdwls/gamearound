// Game Pass 에디션 짝: 목록의 제품 ID 를 우리 Xbox 행이 가진 "같은 게임의 다른 판" ID 로 잇는다. 이 파일은 DB 를 모른다(테스트가 픽스처로 돈다).
//
// 왜 필요한가: Game Pass 목록은 게임을 에디션 하나의 ID 로 싣는다. 우리 행이 같은 게임의 다른 에디션 ID 를 갖고 있으면
// ID 를 글자 그대로 맞추는 반영(run-subscriptions)에서 포함 표시가 빠진다. 프리스타일 풋볼 2 는 목록에 스탠다드 에디션이,
// 우리 행에는 디럭스 에디션이 있어 표시가 없었다(2026-12-15 사용자 제보).
//
// 왜 기계가 바로 잇지 않고 사람에게 묻나(2026-12-15 실측, 운영 DB 에 한 번 반영했다 되돌렸다):
//  - 본편의 Bundle 목록으로 넓히면 우리 행 494개가 붙었다. 여러 게임 묶음(배틀필드 1 + 타이탄폴 2), 재화 묶음(War Thunder)까지 실린다.
//  - 본편을 Extends 로 가리키는 것만 남겨도 191개였다. 어쌔신 크리드 신화 팩, War Thunder 재화 묶음도 본편을 Extends 로 가리킨다.
//  틀린 포함 표시는 빠진 표시보다 해롭다(구독으로 할 수 있다고 믿고 산 사람을 속인다).
//  그래서 관계로는 후보만 고르고, 관리자가 데이터오류관리에서 적용한 짝만 잇는다.
//  후보를 줄이는 조건: 목록 제품이 우리 행과 글자 그대로 안 맞을 때만, 우리 게임 갈래가 본편이나 에디션일 때만,
//  그 행이 이미 같은 구독에 들어 있지 않을 때만. 같은 날 KR 목록에서 33개였다.
import type { XboxRelations } from "@/server/adapters/xbox-relations";
import type { GamepassAliasFix, QualityFinding } from "@/server/sync/quality/rules";

/** data_issues.rule. 데이터 점검 규칙과 같은 줄에 서지만 점검기(sync/quality)가 아니라 Game Pass 수집이 쌓는다 */
export const GAMEPASS_EDITION_RULE = "gamepass_edition";
/** 본편 판정에 쓰는 제품 종류. 패스(PASS), 추가 콘텐츠(Durable, Consumable)는 본편으로 보지 않는다 */
export const XBOX_GAME_KIND = "Game";
/** 후보로 올릴 우리 게임 갈래. 묶음, DLC 는 같은 게임의 다른 판이 아니다 */
export const EDITION_CANDIDATE_TYPES: ReadonlySet<string> = new Set(["game", "edition"]);

/**
 * 사람이 확인한 짝(데이터오류관리가 생기기 전, 2026-12-15 KR 목록 대조로 찾은 것). 적용한 후보와 합쳐 쓴다.
 * 넣지 않은 것과 이유: 디아블로 IV 증오의 시대 컬렉션(확장팩까지 담은 상품, 목록은 일반판), 알케론 서포터 에디션(꾸미기 팩 상품),
 * 알케론 친구 패스(무료 패스), Battlefield: Bad Company(Mirror's Edge 와 EA Play 패스로만 엮였다)
 */
export const GAMEPASS_EDITION_ALIASES: ReadonlyArray<readonly [catalogId: string, storeExternalId: string]> = [
  ["9N40V65R2R3R", "9N1JBH05J0VM"], // 프리스타일 풋볼 2: 목록 스탠다드 에디션, 우리 행 디럭스 에디션
  ["9N8117TM8JL3", "9NQRCD3W41L3"], // 디아블로 IV: 목록 일반판, 우리 행 본편
  ["9PHKWCSZ0SQJ", "9PBB49G96Q4J"], // 아노 1800: 목록 아노 1800, 우리 행 콘솔 에디션 디럭스
  ["9N2HB4MWG7HM", "BP4S3XLJG78M"], // Killer Instinct: 목록 Anniversary Edition, 우리 행 본편
  ["9NFZHXPSB473", "9PF4B4MD1QZC"], // 알케론: 목록 게임 미리 보기, 우리 행 본편
];

/** 목록 ID 에 짝을 더한다. 목록 ID 자체는 늘 남는다. 목록에 없는 ID 의 짝은 붙지 않는다 — 목록에서 빠지면 짝 행도 같이 빠진다 */
export function withEditionAliases(catalogIds: readonly string[], aliases: ReadonlyArray<readonly [string, string]>): string[] {
  const byCatalog = new Map<string, string[]>();
  for (const [from, to] of aliases) byCatalog.set(from, [...(byCatalog.get(from) ?? []), to]);
  const out = new Set(catalogIds);
  for (const id of catalogIds) for (const alias of byCatalog.get(id) ?? []) out.add(alias);
  return [...out];
}

/** 후보 판정에 필요한 우리 Xbox 행 */
export interface EditionRow {
  platformRowId: string;
  gameId: string;
  contentType: string;
  storeExternalId: string;
  /** 이 행이 지금 들어 있는 구독 키 */
  activeKeys: ReadonlySet<string>;
}

export interface CatalogList {
  /** subscriptions.key */
  key: string;
  ids: readonly string[];
}

/** 목록 제품의 본편. 본편이 게임이 아니거나 관계를 모르면 null */
export function baseOf(id: string, relations: ReadonlyMap<string, XboxRelations>): string | null {
  const own = relations.get(id);
  if (!own) return null;
  const base = own.extendsId ?? id;
  return relations.get(base)?.kind === XBOX_GAME_KIND ? base : null;
}

/** 본편과 그 본편을 담은 상품들. 후보가 될 수 있는 우리 행 ID 의 범위다 */
export function familyOf(base: string, relations: ReadonlyMap<string, XboxRelations>): string[] {
  return [base, ...(relations.get(base)?.bundleIds ?? [])];
}

const titleOf = (id: string, relations: ReadonlyMap<string, XboxRelations>) => relations.get(id)?.title ?? id;

/**
 * 목록과 우리 행에서 짝 후보를 낸다.
 * rowsById 에는 목록 ID 와 family 범위의 우리 행이 모두 들어 있어야 한다(목록 ID 가 글자 그대로 맞는지도 여기서 본다).
 * 이미 짝으로 적힌 것(코드, 적용한 후보)은 내지 않는다.
 */
export function findEditionCandidates(
  catalogs: readonly CatalogList[],
  rowsById: ReadonlyMap<string, EditionRow>,
  relations: ReadonlyMap<string, XboxRelations>,
  knownPairs: ReadonlySet<string>,
): QualityFinding[] {
  const byPair = new Map<string, { catalogId: string; row: EditionRow; base: string; keys: Set<string> }>();
  for (const { key, ids } of catalogs) {
    for (const catalogId of ids) {
      if (rowsById.has(catalogId)) continue;
      const base = baseOf(catalogId, relations);
      if (!base) continue;
      for (const member of familyOf(base, relations)) {
        if (member === catalogId) continue;
        const row = rowsById.get(member);
        if (!row || !EDITION_CANDIDATE_TYPES.has(row.contentType) || row.activeKeys.has(key)) continue;
        // 본편 자신이거나 본편을 Extends 로 가리키는 판만. Bundle 에만 실린 상품은 여러 게임 묶음일 때가 많다
        if (member !== base && relations.get(member)?.extendsId !== base) continue;
        const pair = editionPairKey(catalogId, member);
        if (knownPairs.has(pair)) continue;
        const hit = byPair.get(pair) ?? { catalogId, row, base, keys: new Set<string>() };
        hit.keys.add(key);
        byPair.set(pair, hit);
      }
    }
  }
  return [...byPair.entries()].map(([pair, { catalogId, row, base, keys }]) => {
    const fix: GamepassAliasFix = {
      kind: "gamepass_alias",
      catalogId,
      storeExternalId: row.storeExternalId,
      gamePlatformId: row.platformRowId,
      gameId: row.gameId,
      subscriptionKeys: [...keys].sort(),
    };
    return {
      rule: GAMEPASS_EDITION_RULE,
      verdict: "candidate",
      subjectKey: pair,
      gameId: row.gameId,
      reason:
        `Game Pass 목록의 "${titleOf(catalogId, relations)}"(${catalogId})와 이 게임의 Xbox 상품 "${titleOf(row.storeExternalId, relations)}"(${row.storeExternalId})가 ` +
        `같은 본편 "${titleOf(base, relations)}"을 가리켜요. 같은 게임을 하는 다른 판이면 적용해 주세요. 묶음 상품, 무료 패스라면 반려해 주세요.`,
      fix,
    } satisfies QualityFinding;
  });
}

/** 짝 하나의 열쇠(data_issues.subject_key). 목록 ID 와 우리 ID 순서다 */
export function editionPairKey(catalogId: string, storeExternalId: string): string {
  return `${catalogId}>${storeExternalId}`;
}
