import { describe, expect, it } from "vitest";
import { addRecent, parseRecent, removeRecent } from "./recent";

describe("addRecent", () => {
  it("새 말을 맨 앞에 넣는다", () => {
    expect(addRecent(["젤다"], "엘든 링")).toEqual(["엘든 링", "젤다"]);
  });
  it("같은 말은 앞으로 옮긴다(대소문자, 앞뒤 공백 무시)", () => {
    expect(addRecent(["Hades", "젤다"], " hades ")).toEqual(["hades", "젤다"]);
  });
  it("넘치면 오래된 것부터 버린다", () => {
    expect(addRecent(["a", "b", "c"], "d", 3)).toEqual(["d", "a", "b"]);
  });
  it("빈 말은 넣지 않는다", () => {
    expect(addRecent(["a"], "  ")).toEqual(["a"]);
  });
});

describe("removeRecent", () => {
  it("같은 말만 뺀다", () => {
    expect(removeRecent(["엘든 링", "젤다"], "엘든 링")).toEqual(["젤다"]);
  });
});

describe("parseRecent", () => {
  it("문자열 배열만 남긴다", () => {
    expect(parseRecent(JSON.stringify(["a", 1, "", "b"]))).toEqual(["a", "b"]);
  });
  it("깨진 값, 배열이 아닌 값은 빈 목록", () => {
    expect(parseRecent("{")).toEqual([]);
    expect(parseRecent(JSON.stringify({ a: 1 }))).toEqual([]);
    expect(parseRecent(null)).toEqual([]);
  });
});
