import { describe, expect, it } from "vitest";
import { cleanStoreTitle, firstMailto, jsonLdAuthor, maskEmail, steamAppId, storeKindOf, taglineFrom } from "@/lib/indie/store-import";

describe("스토어 주소 판정", () => {
  it("네 스토어만 받는다", () => {
    expect(storeKindOf("https://store.steampowered.com/app/1234/Some_Game/")).toBe("steam");
    expect(storeKindOf("https://play.google.com/store/apps/details?id=com.studio.game")).toBe("googleplay");
    expect(storeKindOf("https://apps.apple.com/kr/app/game/id123456789")).toBe("appstore");
    expect(storeKindOf("https://studio.itch.io/game")).toBe("itch");
  });
  it("http, 다른 주소, 스토어 첫 화면은 거른다", () => {
    expect(storeKindOf("http://store.steampowered.com/app/1")).toBeNull();
    expect(storeKindOf("https://example.com/app/1")).toBeNull();
    expect(storeKindOf("https://store.steampowered.com/")).toBeNull();
    expect(storeKindOf("https://itch.io/games")).toBeNull();
    expect(storeKindOf("아무 글")).toBeNull();
  });
  it("스팀 앱 번호를 뽑는다", () => {
    expect(steamAppId("https://store.steampowered.com/app/1234/x")).toBe("1234");
    expect(steamAppId("https://studio.itch.io/game")).toBeNull();
  });
});

describe("불러오기 도우미", () => {
  it("첫 메일 주소", () => expect(firstMailto('<a href="mailto:dev@studio.com">메일</a>')).toBe("dev@studio.com"));
  it("한 줄 소개는 상한 안에서 문장 끝으로 자른다", () => {
    expect(taglineFrom("짧은 소개", 80)).toBe("짧은 소개");
    const long = "첫 문장이에요. " + "가".repeat(100);
    expect(taglineFrom(long, 40)).toBe("첫 문장이에요.");
  });
  it("메일 가운데를 가린다", () => expect(maskEmail("dev@studio.com")).toBe("d***@studio.com"));
});

describe("스토어 제목 꼬리 떼기", () => {
  it("스토어마다 붙는 꼬리", () => {
    expect(cleanStoreTitle("클래시 오브 클랜 - Google Play 앱", "googleplay").title).toBe("클래시 오브 클랜");
    expect(cleanStoreTitle("Monument Valley on the App Store", "appstore").title).toBe("Monument Valley");
    expect(cleanStoreTitle("Celeste Classic by Maddy Thorson", "itch")).toEqual({ title: "Celeste Classic", developer: "Maddy Thorson" });
  });
  it("JSON-LD 의 만든 사람", () => expect(jsonLdAuthor('{"author":{"@type":"Person","name":"Supercell","url":"x"}}')).toBe("Supercell"));
});
