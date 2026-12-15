// Game Pass 에디션 짝 판정 테스트 — displaycatalog 실응답(2026-12-15, market=KR)을 관계만 남겨 줄인 fixture, 네트워크와 DB 없음
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseXboxRelations } from "@/server/adapters/xbox-relations";
import { editionPairKey, findEditionCandidates, withEditionAliases, type EditionRow } from "./match";

const relations = parseXboxRelations(
  JSON.parse(readFileSync(fileURLToPath(new URL("../../adapters/__fixtures__/xbox-relations.json", import.meta.url)), "utf8")),
);

const row = (storeExternalId: string, contentType = "game", activeKeys: string[] = []): [string, EditionRow] => [
  storeExternalId,
  { platformRowId: `row-${storeExternalId}`, gameId: `game-${storeExternalId}`, contentType, storeExternalId, activeKeys: new Set(activeKeys) },
];

describe("parseXboxRelations", () => {
  it("에디션은 Extends 로 본편을, 본편은 Bundle 로 담은 상품을 가리킨다", () => {
    expect(relations.get("9N40V65R2R3R")?.extendsId).toBe("9NL8MF491NRZ");
    expect(relations.get("9NL8MF491NRZ")?.bundleIds).toContain("9N1JBH05J0VM");
    expect(relations.get("9NL8MF491NRZ")?.kind).toBe("Game");
    expect(relations.get("9N40V65R2R3R")?.title).toBe("프리스타일 풋볼 2 스탠다드 에디션");
  });

  it("형식이 다른 응답은 빈 결과다", () => {
    expect(parseXboxRelations({ nope: 1 }).size).toBe(0);
    expect(parseXboxRelations(null).size).toBe(0);
  });
});

describe("findEditionCandidates", () => {
  it("목록의 스탠다드 에디션과 우리의 디럭스 에디션을 후보로 낸다(프리스타일 풋볼 2)", () => {
    const out = findEditionCandidates([{ key: "gamepass_console", ids: ["9N40V65R2R3R"] }], new Map([row("9N1JBH05J0VM")]), relations, new Set());
    expect(out).toHaveLength(1);
    expect(out[0].verdict).toBe("candidate");
    expect(out[0].fix).toMatchObject({ kind: "gamepass_alias", catalogId: "9N40V65R2R3R", storeExternalId: "9N1JBH05J0VM", subscriptionKeys: ["gamepass_console"] });
    expect(out[0].reason).toContain("프리스타일 풋볼 2 스탠다드 에디션");
  });

  it("같은 짝이 여러 구독에 실리면 한 줄로 모으고 구독 키를 모두 남긴다", () => {
    const out = findEditionCandidates(
      [
        { key: "gamepass_pc", ids: ["9N40V65R2R3R"] },
        { key: "gamepass_console", ids: ["9N40V65R2R3R"] },
      ],
      new Map([row("9N1JBH05J0VM")]),
      relations,
      new Set(),
    );
    expect(out).toHaveLength(1);
    expect(out[0].fix).toMatchObject({ subscriptionKeys: ["gamepass_console", "gamepass_pc"] });
  });

  it("우리가 본편 자체를 가지면 그 본편을 후보로 낸다(디아블로 IV)", () => {
    const out = findEditionCandidates([{ key: "gamepass_console", ids: ["9N8117TM8JL3"] }], new Map([row("9NQRCD3W41L3")]), relations, new Set());
    expect(out.map((f) => f.subjectKey)).toEqual([editionPairKey("9N8117TM8JL3", "9NQRCD3W41L3")]);
  });

  it("목록 ID 가 우리 행과 글자 그대로 맞으면 후보를 내지 않는다", () => {
    const out = findEditionCandidates([{ key: "gamepass_console", ids: ["9N40V65R2R3R"] }], new Map([row("9N40V65R2R3R"), row("9N1JBH05J0VM")]), relations, new Set());
    expect(out).toEqual([]);
  });

  it("이미 그 구독에 든 행, 묶음이나 DLC 갈래, 이미 적은 짝은 내지 않는다", () => {
    const catalogs = [{ key: "gamepass_console", ids: ["9N40V65R2R3R"] }];
    expect(findEditionCandidates(catalogs, new Map([row("9N1JBH05J0VM", "game", ["gamepass_console"])]), relations, new Set())).toEqual([]);
    expect(findEditionCandidates(catalogs, new Map([row("9N1JBH05J0VM", "bundle")]), relations, new Set())).toEqual([]);
    expect(findEditionCandidates(catalogs, new Map([row("9N1JBH05J0VM")]), relations, new Set([editionPairKey("9N40V65R2R3R", "9N1JBH05J0VM")]))).toEqual([]);
  });

  it("EA Play 패스로만 엮인 게임은 후보가 아니다(Mirror's Edge)", () => {
    expect(findEditionCandidates([{ key: "gamepass_console", ids: ["BP96WRTVD7C1"] }], new Map([row("BQ81KKJMM7ZD")]), relations, new Set())).toEqual([]);
  });

  it("관계를 모르는 목록 ID 는 후보를 내지 않는다", () => {
    expect(findEditionCandidates([{ key: "gamepass_console", ids: ["ZZZZZZZZZZZZ"] }], new Map([row("9N1JBH05J0VM")]), relations, new Set())).toEqual([]);
  });
});

describe("withEditionAliases", () => {
  const aliases = [["9N40V65R2R3R", "9N1JBH05J0VM"]] as const;

  it("목록에 실린 ID 의 짝을 더한다", () => {
    expect(withEditionAliases(["9N40V65R2R3R"], aliases)).toEqual(["9N40V65R2R3R", "9N1JBH05J0VM"]);
  });

  it("목록에 없는 ID 의 짝은 붙이지 않는다 — 목록에서 빠지면 짝 행도 같이 빠진다", () => {
    expect(withEditionAliases(["AAAAAAAAAAAA"], aliases)).toEqual(["AAAAAAAAAAAA"]);
  });
});
