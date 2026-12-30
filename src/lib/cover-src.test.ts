import { describe, expect, it } from "vitest";
import { isSteamImage, largeCoverSrc, steamCover2x, steamCoverSrcSet } from "@/lib/cover-src";

const HASHED = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2155070/be0b6645d5593ad4b38feaa57ebb6a324c7d04cf/header.jpg?t=1796803525";

describe("steamCover2x", () => {
  it("해시 폴더와 질의를 그대로 두고 파일 이름만 두 배 판으로 바꾼다", () => {
    expect(steamCover2x(HASHED)).toBe("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2155070/be0b6645d5593ad4b38feaa57ebb6a324c7d04cf/header_2x.jpg?t=1796803525");
  });
  it("해시 폴더가 없는 옛 주소, 가로 배너가 아닌 그림, 다른 스토어, 망가진 주소는 null 이다", () => {
    expect(steamCover2x("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/header.jpg?t=1")).toBeNull();
    expect(steamCover2x("https://shared.akamai.steamstatic.com/steam/apps/10/header_koreana.jpg")).toBeNull();
    expect(steamCover2x("https://shared.akamai.steamstatic.com/steam/apps/10/library_capsule.jpg")).toBeNull();
    expect(steamCover2x("https://image.api.playstation.com/a/header.jpg")).toBeNull();
    expect(steamCover2x("http://shared.akamai.steamstatic.com/steam/apps/10/header.jpg")).toBeNull();
    expect(steamCover2x("")).toBeNull();
  });
});

describe("steamCoverSrcSet", () => {
  it("두 판을 실제 가로 픽셀로 적는다", () => {
    expect(steamCoverSrcSet("a.jpg", "b.jpg")).toBe("a.jpg 460w, b.jpg 920w");
  });
});

describe("isSteamImage", () => {
  it("스팀 그림 서버만 참이다", () => {
    expect(isSteamImage(HASHED)).toBe(true);
    expect(isSteamImage("https://store.nintendo.co.kr/a.jpg")).toBe(false);
    expect(isSteamImage("not a url")).toBe(false);
  });
});

describe("largeCoverSrc", () => {
  it("PlayStation 그림의 폭만 키운다", () => {
    expect(largeCoverSrc("https://image.api.playstation.com/vulcan/a.jpg?w=640")).toBe("https://image.api.playstation.com/vulcan/a.jpg?w=1280");
  });
  it("폭 질의가 없는 PlayStation 그림, 다른 스토어, 빈 값은 그대로 돌려준다", () => {
    expect(largeCoverSrc("https://image.api.playstation.com/vulcan/a.jpg")).toBe("https://image.api.playstation.com/vulcan/a.jpg");
    expect(largeCoverSrc(HASHED)).toBe(HASHED);
    expect(largeCoverSrc(null)).toBeNull();
    expect(largeCoverSrc("not a url")).toBe("not a url");
  });
});
