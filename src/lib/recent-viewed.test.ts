import { describe, expect, it } from "vitest";
import { addViewed, parseViewed, removeViewed, type RecentViewed } from "./recent-viewed";

const g = (slug: string, at = 1, kind: RecentViewed["kind"] = "game"): RecentViewed => ({ kind, slug, title: slug, coverUrl: null, at });

describe("addViewed", () => {
  it("맨 앞에 넣는다", () => {
    expect(addViewed([g("a")], g("b")).map((x) => x.slug)).toEqual(["b", "a"]);
  });
  it("이미 본 게임은 앞으로 옮기고 새 값으로 바꾼다", () => {
    const out = addViewed([g("a"), g("b")], { ...g("b", 9), title: "새 제목" });
    expect(out.map((x) => x.slug)).toEqual(["b", "a"]);
    expect(out[0]).toMatchObject({ title: "새 제목", at: 9 });
  });
  it("게임과 인디는 slug 가 같아도 다른 항목이다", () => {
    expect(addViewed([g("a")], g("a", 2, "indie"))).toHaveLength(2);
  });
  it("넘치면 오래된 것부터 버린다", () => {
    expect(addViewed([g("a"), g("b")], g("c"), 2).map((x) => x.slug)).toEqual(["c", "a"]);
  });
});

describe("removeViewed", () => {
  it("같은 종류, 같은 slug 만 지운다", () => {
    expect(removeViewed([g("a"), g("a", 1, "indie")], { kind: "game", slug: "a" })).toEqual([g("a", 1, "indie")]);
  });
});

describe("parseViewed", () => {
  it("빈 값, 깨진 값은 빈 목록", () => {
    expect(parseViewed(null)).toEqual([]);
    expect(parseViewed("{")).toEqual([]);
    expect(parseViewed('{"a":1}')).toEqual([]);
  });
  it("모양이 틀린 항목은 거르고 겹치면 앞 것만 둔다", () => {
    const raw = JSON.stringify([g("a", 5), { kind: "game", slug: "" }, { kind: "x", slug: "b", title: "b", coverUrl: null, at: 1 }, g("a", 1), g("c")]);
    expect(parseViewed(raw).map((x) => [x.slug, x.at])).toEqual([["a", 5], ["c", 1]]);
  });
});
