// Game Pass 에디션 별칭 테스트 — 순수 함수, 네트워크 없음
import { describe, expect, it } from "vitest";
import { GAMEPASS_EDITION_ALIASES, withEditionAliases } from "./gamepass-aliases";

describe("withEditionAliases", () => {
  it("목록의 스탠다드 에디션에 우리 행의 디럭스 에디션을 더한다(프리스타일 풋볼 2)", () => {
    expect(withEditionAliases(["9N40V65R2R3R"])).toEqual(["9N40V65R2R3R", "9N1JBH05J0VM"]);
  });

  it("목록에 없는 에디션의 별칭은 붙이지 않는다 — 목록에서 빠지면 별칭 행도 같이 빠진다", () => {
    expect(withEditionAliases(["AAAAAAAAAAAA"])).toEqual(["AAAAAAAAAAAA"]);
  });

  it("목록 ID 는 그대로 두고 겹치는 별칭은 한 번만 넣는다", () => {
    const aliases = new Map([["AAAAAAAAAAAA", ["BBBBBBBBBBBB"]]]);
    expect(withEditionAliases(["AAAAAAAAAAAA", "BBBBBBBBBBBB"], aliases)).toEqual(["AAAAAAAAAAAA", "BBBBBBBBBBBB"]);
  });

  it("별칭표의 ID 는 모두 Xbox 제품 ID 꼴이다", () => {
    for (const [from, to] of GAMEPASS_EDITION_ALIASES) {
      for (const id of [from, ...to]) expect(id).toMatch(/^[A-Z0-9]{12}$/);
    }
  });
});
