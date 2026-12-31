import { describe, expect, it } from "vitest";
import { hasIndieListFilter, indieDetailHref, indieListHref, parseIndieFrom, parseIndieSearchScope, readIndieListFilter } from "@/lib/indie/query";

describe("parseIndieFrom", () => {
  it("아는 값만 받는다", () => {
    expect(parseIndieFrom("hof")).toBe("hof");
    expect(parseIndieFrom("rookies")).toBe("rookies");
    expect(parseIndieFrom("mine")).toBe("mine");
  });
  it("없거나 모르는 값은 기본(null)", () => {
    expect(parseIndieFrom(undefined)).toBeNull();
    expect(parseIndieFrom("")).toBeNull();
    expect(parseIndieFrom("HOF")).toBeNull();
  });
});

describe("indieDetailHref", () => {
  it("출처가 없으면 맨 상세 주소", () => expect(indieDetailHref("my-game")).toBe("/indie/my-game"));
  it("출처를 from 으로 싣는다", () => expect(indieDetailHref("my-game", "hof")).toBe("/indie/my-game?from=hof"));
  it("슬러그는 주소에 맞게 감싼다", () => expect(indieDetailHref("한글 게임", "mine")).toBe(`/indie/${encodeURIComponent("한글 게임")}?from=mine`));
});

describe("parseIndieSearchScope", () => {
  it("아는 범위는 그대로, 나머지는 전체", () => {
    expect(parseIndieSearchScope("developer")).toBe("developer");
    expect(parseIndieSearchScope("author")).toBe("all");
    expect(parseIndieSearchScope(undefined)).toBe("all");
  });
});

describe("목록 조건(readIndieListFilter, indieListHref)", () => {
  it("빈 주소는 기본 조건이고 주소에 아무것도 싣지 않는다", () => {
    const f = readIndieListFilter({});
    expect(f).toEqual({ q: "", genres: [], platforms: [], sort: "new" });
    expect(hasIndieListFilter(f)).toBe(false);
    expect(indieListHref(f)).toBe("/indie");
  });
  it("모르는 장르, 플랫폼, 정렬은 버린다", () => {
    expect(readIndieListFilter({ genre: "puzzle,zzz", platform: "pc,ps9", sort: "price" })).toEqual({ q: "", genres: ["puzzle"], platforms: ["pc"], sort: "new" });
  });
  it("고른 순서가 달라도 같은 주소가 된다", () => {
    const a = indieListHref(readIndieListFilter({ genre: "rpg,action", platform: "switch,pc" }));
    const b = indieListHref(readIndieListFilter({ genre: "action,rpg", platform: "pc,switch" }));
    expect(a).toBe(b);
    expect(a).toBe("/indie?genre=action%2Crpg&platform=pc%2Cswitch");
  });
  it("검색어, 정렬, 쪽 번호를 함께 싣고 다시 읽으면 같다", () => {
    const f = readIndieListFilter({ q: "  숲 ", sort: "likes", genre: "puzzle" });
    expect(f.q).toBe("숲");
    expect(hasIndieListFilter(f)).toBe(true);
    const href = indieListHref(f, 2);
    const sp = new URL(href, "http://x").searchParams;
    expect(sp.get("page")).toBe("2");
    expect(readIndieListFilter({ q: sp.get("q"), genre: sp.get("genre"), platform: sp.get("platform"), sort: sp.get("sort") })).toEqual(f);
  });
  it("정렬만 바꾼 것은 거른 것이 아니다", () => expect(hasIndieListFilter(readIndieListFilter({ sort: "views" }))).toBe(false));
});
