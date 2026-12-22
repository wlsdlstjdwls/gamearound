import { describe, expect, it } from "vitest";
import { normalizeForSearch } from "@/lib/slug";
import { expandNickname, SEARCH_NICKNAMES } from "./nicknames";

describe("expandNickname", () => {
  it("통칭을 제목에 있는 말로 푼다", () => {
    expect(expandNickname("옵치")).toEqual([
      { phrase: "오버워치", rest: "" },
      { phrase: "overwatch", rest: "" },
    ]);
  });

  it("뒤에 붙은 말은 따로 돌려준다", () => {
    expect(expandNickname("바하4")).toContainEqual({ phrase: "residentevil", rest: "4" });
    expect(expandNickname("몬헌와일즈")).toContainEqual({ phrase: "몬스터헌터", rest: "와일즈" });
  });

  it("긴 열쇠가 먼저다 — 모동숲이 동숲으로 풀리지 않는다", () => {
    expect(expandNickname("모동숲").map((v) => v.phrase)).toContain("모여봐요동물의숲");
  });

  it("통칭이 아니면 빈 배열", () => {
    expect(expandNickname("엘든링")).toEqual([]);
    expect(expandNickname("")).toEqual([]);
  });

  it("풀이가 열쇠와 같으면 뺀다 — 원래 검색어가 이미 본다", () => {
    expect(expandNickname("위쳐").map((v) => v.phrase)).toEqual(["위처", "witcher"]);
  });
});

describe("SEARCH_NICKNAMES", () => {
  it("열쇠는 정규화한 꼴이다 — 아니면 어떤 검색어와도 맞지 않는다", () => {
    for (const key of Object.keys(SEARCH_NICKNAMES)) expect(normalizeForSearch(key)).toBe(key);
  });

  it("풀이는 비어 있지 않다", () => {
    for (const fulls of Object.values(SEARCH_NICKNAMES)) {
      expect(fulls.length).toBeGreaterThan(0);
      for (const full of fulls) expect(normalizeForSearch(full)).not.toBe("");
    }
  });
});
