// 검색 조건이 실제로 어떤 SQL 과 바인딩을 만드는지 고정한다.
// DB 없이 검증하려고 드리즐 방언으로 렌더만 한다 — 이 파일은 네트워크, DB 를 건드리지 않는다.
import { describe, expect, it } from "vitest";
import { and, type SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { MATCH_RANK, SHORT_QUERY_TRGM_THRESHOLD, titleMatch, titleMatches, titleOrder, TRGM_THRESHOLD } from "./title-search";
import { mainGamesOnly } from "./filters";

const dialect = new PgDialect();
const render = (q: SQL<unknown>) => dialect.sqlToQuery(q);

describe("titleMatch", () => {
  it("제목 두 컬럼과 별칭을 함께 본다", () => {
    const { sql: text } = render(titleMatch("해리포터").hit);
    expect(text).toContain('"games"."title_en_norm"');
    expect(text).toContain('"games"."title_ko_norm"');
    expect(text).toContain('"game_aliases"');
    expect(text).toContain("exists");
  });

  it("별칭 조건은 그 게임의 별칭만 본다 (상관 조건)", () => {
    const { sql: text } = render(titleMatch("해리포터").hit);
    expect(text).toContain('"game_aliases"."game_id" = "games"."id"');
  });

  it("유사도는 제목 둘과 별칭 최고값 중 가장 큰 값이다", () => {
    const { sql: text, params } = render(titleMatch("해리포터").score);
    expect(text).toContain("greatest");
    expect(text).toContain("max(similarity");
    // 별칭이 없는 게임은 subquery 가 null 이고 greatest 가 null 을 무시한다 — 기존 점수가 그대로 남는다
    expect(params).toContain("해리포터");
  });

  it("질의는 정규화된 뒤 패턴이 된다", () => {
    const { params } = render(titleMatch("해리 포터!").hit);
    expect(params).toContain("%해리포터%");
    expect(titleMatch("해리 포터!").norm).toBe("해리포터");
  });

  it("LIKE 메타문자는 이스케이프한다 — 100% 가 모든 게임을 긁으면 안 된다", () => {
    // normalizeForSearch 가 %, _ 를 지우므로 실제로는 도달하지 않지만,
    // 정규화 규칙이 느슨해지는 날 이 조건이 먼저 깨지라고 남겨 둔다
    const { params } = render(titleMatch("a_b").hit);
    expect(params).toContain("%ab%");
  });

  it("빈 질의는 빈 norm 을 돌려준다 — 호출부가 이 값으로 검색을 건너뛴다", () => {
    expect(titleMatch("   ").norm).toBe("");
    expect(titleMatch("!!!").norm).toBe("");
  });
});

describe("titleMatch 줄임말, 통칭", () => {
  it("줄임말은 원래 제목과 별칭 원문에 정규식을 건다 — 정규화 컬럼에는 낱말 경계가 없다", () => {
    const { sql: text, params } = render(titleMatch("프풋2").hit);
    expect(text).toContain('"games"."title_ko" ~*');
    expect(text).toContain('"games"."title_en" ~*');
    expect(text).toContain('"game_aliases"."alias" ~*');
    // 정규식 앞에 값싼 LIKE 거름이 선다
    expect(params).toContain("%프%풋%");
  });

  it("줄임말 길이를 넘는 검색어에는 정규식을 걸지 않는다", () => {
    const { sql: text } = render(titleMatch("젤다의 전설 브레스 오브 더 와일드").hit);
    expect(text).not.toContain("~*");
  });

  it("통칭은 풀이가 들어 있는 행에만 정규식을 건다", () => {
    const { params } = render(titleMatch("바하4").hit);
    expect(params).toContain("%residentevil%");
    expect(params).toContain("%바이오하자드%");
  });

  it("급은 통째 일치, 통칭, 앞머리, 줄임말, 부분, 유사도 순이다", () => {
    const { params } = render(titleMatch("바하4").rank);
    const order = [MATCH_RANK.exact, MATCH_RANK.nickname, MATCH_RANK.prefix, MATCH_RANK.acronym, MATCH_RANK.partial, MATCH_RANK.fuzzy];
    expect(params.filter((p) => typeof p === "number")).toEqual(order);
  });

  it("세 글자 이하는 유사도 문턱이 높다", () => {
    expect(titleMatch("스파6").threshold).toBe(SHORT_QUERY_TRGM_THRESHOLD);
    expect(titleMatch("해리포토").threshold).toBe(TRGM_THRESHOLD);
  });
});

describe("titleOrder", () => {
  it("급이 먼저고 그다음이 인기 자리다", () => {
    const m = titleMatch("몬헌");
    const [first, , popularity] = titleOrder(m).map((o) => render(o).sql);
    expect(first).toContain("case");
    expect(first.trim().endsWith("asc")).toBe(true);
    expect(popularity).toContain('"game_list_stats"."min_rank"');
    expect(popularity).toContain("nulls last");
  });
});

describe("titleMatches", () => {
  it("or 를 괄호로 감싼다 — 다른 조건과 and 로 묶였을 때 우선순위가 뒤집히면 안 된다", () => {
    const { sql: text } = render(titleMatches(titleMatch("호그와트 레거시")));
    // 2026-09-16 회귀: 괄호가 없으면 `(본편 and 부분일치) or 유사도` 가 되어
    // 유사도만 넘긴 DLC, 에디션이 본편 조건을 건너뛰고 검색 결과에 섞였다.
    expect(text.trim().startsWith("(")).toBe(true);
    expect(text.trim().endsWith(")")).toBe(true);
    expect(text).toContain(" or ");
  });

  it("본편 조건과 and 로 묶어도 or 가 밖으로 새지 않는다", () => {
    const cond = and(mainGamesOnly(), titleMatches(titleMatch("호그와트")))!;
    const { sql: text } = render(cond);
    const orAt = text.indexOf(" or ");
    const openAt = text.indexOf("(", text.indexOf("content_type"));
    // or 는 반드시 content_type 조건 뒤에 열린 괄호 **안쪽**에 있다
    expect(orAt).toBeGreaterThan(openAt);
    expect(text).toContain('"games"."content_type"');
  });
});
