import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseHistory, parseLookup } from "@/server/adapters/itad";

const fixture = (name: string) => JSON.parse(readFileSync(path.join(__dirname, "__fixtures__", name), "utf8"));

describe("itad parseHistory", () => {
  it("한국 스팀 기록을 원화 정수로 읽고, 원화가 아닌 점은 버린다", () => {
    const points = parseHistory(fixture("itad-history.json"));
    expect(points).toHaveLength(4);
    expect(points[0]).toEqual({ at: "2026-12-03T17:16:17.000Z", price: 22_400, listPrice: 32_000, cut: 30 });
    expect(points.every((p) => p.price >= 22_400)).toBe(true);
  });

  it("형식이 바뀌면 던진다", () => {
    expect(() => parseHistory({ job: "collect" })).toThrow("형식 변경");
  });
});

describe("itad parseLookup", () => {
  it("app/ 접두를 떼고 없는 게임은 null 로 둔다", () => {
    const m = parseLookup({ "app/1623730": "018d937f-50c1-7086-807c-e020c98c72b2", "app/1": null });
    expect(m.get("1623730")).toBe("018d937f-50c1-7086-807c-e020c98c72b2");
    expect(m.get("1")).toBeNull();
  });
});
