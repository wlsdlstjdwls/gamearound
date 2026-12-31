// 인디 홍보 글 검증 테스트 — 순수 함수만(AGENTS §8).
import { describe, expect, it } from "vitest";
import { storeLinkKind, storeLinkPlatform } from "./constants";
import { indieImagePrefix, indiePostSchema, isHttpsUrl, isOwnIndieImagePath, parseYoutubeId } from "./schemas";
import { indiePriceAmountFor } from "@/lib/indie/constants";

const POST = "0f8fad5b-d9cb-469f-a165-70867728950e";
const OTHER = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const VID = "dQw4w9WgXcQ";

describe("parseYoutubeId", () => {
  it("흔한 주소 꼴에서 영상 ID 를 꺼낸다", () => {
    expect(parseYoutubeId(`https://www.youtube.com/watch?v=${VID}&t=10s`)).toBe(VID);
    expect(parseYoutubeId(`https://youtu.be/${VID}?si=abc`)).toBe(VID);
    expect(parseYoutubeId(`https://youtube.com/shorts/${VID}`)).toBe(VID);
    expect(parseYoutubeId(`https://m.youtube.com/embed/${VID}`)).toBe(VID);
    expect(parseYoutubeId(`  https://www.youtube.com/watch?v=${VID}  `)).toBe(VID);
  });

  it("유튜브가 아니거나 ID 꼴이 아니면 null", () => {
    expect(parseYoutubeId(`https://evil.com/watch?v=${VID}`)).toBeNull();
    expect(parseYoutubeId("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(parseYoutubeId(`javascript:alert(1)//youtu.be/${VID}`)).toBeNull();
    expect(parseYoutubeId("그냥 글")).toBeNull();
  });
});

describe("isHttpsUrl", () => {
  it("https 만 받는다", () => {
    expect(isHttpsUrl("https://store.steampowered.com/app/1")).toBe(true);
    expect(isHttpsUrl("http://example.com")).toBe(false);
    expect(isHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsUrl("data:text/html,x")).toBe(false);
  });
});

describe("isOwnIndieImagePath", () => {
  it("이 글 아래 파일 하나만 통과한다", () => {
    expect(isOwnIndieImagePath(`${indieImagePrefix(POST)}a.webp`, POST)).toBe(true);
    expect(isOwnIndieImagePath(`${indieImagePrefix(OTHER)}a.webp`, POST)).toBe(false);
    expect(isOwnIndieImagePath(`${indieImagePrefix(POST)}x/a.webp`, POST)).toBe(false);
    expect(isOwnIndieImagePath(indieImagePrefix(POST), POST)).toBe(false);
  });
});

describe("indiePostSchema", () => {
  const base = {
    title: "  작은 숲  ",
    tagline: "숲을 가꾸는 게임",
    developerName: "한 사람 스튜디오",
    body: "숲을 가꾸고 동물을 맞이하는 느긋한 게임이에요. 지금은 데모를 만들고 있어요.",
    stage: "demo",
    platforms: ["pc", "pc", "switch"],
    releaseNote: "",
    youtube: "",
    genres: ["simulation", "simulation"],
    storeLinks: [{ platform: "pc", url: "https://store.steampowered.com/app/1" }],
    links: [{ kind: "site", url: "https://example.com" }],
    gameId: null,
  };

  it("앞뒤 공백을 다듬고 빈 선택값을 null 로, 플랫폼 중복을 접는다", () => {
    const r = indiePostSchema.parse(base);
    expect(r.title).toBe("작은 숲");
    expect(r.releaseNote).toBeNull();
    expect(r.youtube).toBeNull();
    expect(r.platforms).toEqual(["pc", "switch"]);
  });

  it("가격 방식은 선택 칸이다 — 비우거나 빼면 null, 아는 값만 받는다", () => {
    expect(indiePostSchema.parse(base).priceModel).toBeNull();
    expect(indiePostSchema.parse({ ...base, priceModel: "" }).priceModel).toBeNull();
    expect(indiePostSchema.parse({ ...base, priceModel: "paid_demo" }).priceModel).toBe("paid_demo");
    expect(indiePostSchema.safeParse({ ...base, priceModel: "subscription" }).success).toBe(false);
  });
  it("금액은 쉼표 찍힌 글자에서 숫자만 읽고, 빈칸은 null, 상한을 넘으면 막는다", () => {
    expect(indiePostSchema.parse(base).priceAmount).toBeNull();
    expect(indiePostSchema.parse({ ...base, priceAmount: "" }).priceAmount).toBeNull();
    expect(indiePostSchema.parse({ ...base, priceAmount: "12,000" }).priceAmount).toBe(12000);
    expect(indiePostSchema.safeParse({ ...base, priceAmount: "10,000,000" }).success).toBe(false);
  });
  it("저장할 금액은 유료 계열에서만 남는다", () => {
    expect(indiePriceAmountFor("paid", 12000)).toBe(12000);
    expect(indiePriceAmountFor("paid_demo", 12000)).toBe(12000);
    expect(indiePriceAmountFor("free", 12000)).toBeNull();
    expect(indiePriceAmountFor(null, 12000)).toBeNull();
    expect(indiePriceAmountFor("paid", 0)).toBeNull();
    expect(indiePriceAmountFor("paid", null)).toBeNull();
  });

  it("유튜브 주소는 ID 로 바꾸고, 못 읽으면 막는다", () => {
    expect(indiePostSchema.parse({ ...base, youtube: `https://youtu.be/${VID}` }).youtube).toBe(VID);
    expect(indiePostSchema.safeParse({ ...base, youtube: "https://vimeo.com/1" }).success).toBe(false);
  });

  it("https 가 아닌 링크와 플랫폼 없음은 막는다", () => {
    expect(indiePostSchema.safeParse({ ...base, links: [{ kind: "site", url: "javascript:alert(1)" }] }).success).toBe(false);
    expect(indiePostSchema.safeParse({ ...base, platforms: [] }).success).toBe(false);
    expect(indiePostSchema.safeParse({ ...base, storeLinks: [{ platform: "pc", url: "http://store.example.com" }] }).success).toBe(false);
  });

  it("장르는 하나 이상 받고(상한 없음, 기획서 S-23 복수 선택) 중복을 접는다", () => {
    expect(indiePostSchema.parse(base).genres).toEqual(["simulation"]);
    expect(indiePostSchema.safeParse({ ...base, genres: [] }).success).toBe(false);
    expect(indiePostSchema.parse({ ...base, genres: ["action", "rpg", "puzzle", "card"] }).genres).toHaveLength(4);
    expect(indiePostSchema.safeParse({ ...base, genres: ["shooter"] }).success).toBe(false);
  });
});

describe("플랫폼별 스토어 링크 종류", () => {
  it("store:<플랫폼> 을 오가고, 모르는 플랫폼과 다른 종류는 null", () => {
    expect(storeLinkPlatform(storeLinkKind("switch"))).toBe("switch");
    expect(storeLinkPlatform("store:dreamcast")).toBeNull();
    expect(storeLinkPlatform("store")).toBeNull();
    expect(storeLinkPlatform("site")).toBeNull();
  });
});
