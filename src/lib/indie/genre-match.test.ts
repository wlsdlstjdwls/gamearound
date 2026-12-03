import { describe, expect, it } from "vitest";
import { indieGenresOf } from "@/lib/indie/genre-match";

describe("카탈로그, 스토어 장르를 인디 장르로", () => {
  it("스팀 한국어 장르 중 인디 장르와 같은 이름만 고른다", () => {
    // Hades 의 스팀 장르(l=koreana). 인디, 앞서 해보기는 인디 장르가 아니다
    expect(indieGenresOf(["액션", "인디", "RPG", "앞서 해보기"])).toEqual(["action", "rpg"]);
  });

  it("넓힌 장르(전략, 캐주얼, 슈팅 등)도 카탈로그 이름으로 맞는다", () => {
    expect(indieGenresOf(["전략", "캐주얼", "슈팅", "스포츠", "격투"])).toEqual(["strategy", "casual", "shooting", "sports", "fighting"]);
  });

  it("기타끼리는 같은 장르로 보지 않는다", () => {
    expect(indieGenresOf(["기타"])).toEqual([]);
  });

  it("인디 장르 순서로 돌려주고 겹친 이름은 한 번만", () => {
    expect(indieGenresOf(["RPG", "액션", "RPG"])).toEqual(["action", "rpg"]);
  });
});
