// 뉴스 행 → DTO. 연결 게임이 있으면 그 대표 이미지를 실어 보낸다(썸네일을 못 쓰는 매체의 대신 그림, components/news-list)
import { describe, expect, it } from "vitest";
import { newsRowToDto } from "./news-row";

const row = {
  id: "n1",
  gameId: "g1",
  title: "기사",
  titleKo: null,
  url: "https://bbs.ruliweb.com/news/read/1",
  sourceName: "루리웹 뉴스",
  thumbnailUrl: "//img.ruliweb.com/a.webp",
  summary: null,
  publishedAt: new Date("2026-12-04T00:00:00Z"),
} as unknown as Parameters<typeof newsRowToDto>[0];

const game = { slug: "elden-ring", titleKo: "엘든 링", titleEn: "Elden Ring", coverUrl: "https://cdn.example/cover.jpg", portraitUrl: null };

describe("newsRowToDto", () => {
  it("연결 게임의 대표 이미지를 싣는다", () => {
    expect(newsRowToDto(row, game).game).toEqual({ slug: "elden-ring", title: "엘든 링", coverUrl: "https://cdn.example/cover.jpg" });
  });
  it("가로 이미지가 없으면 세로 이미지로", () => {
    expect(newsRowToDto(row, { ...game, coverUrl: null, portraitUrl: "https://cdn.example/p.jpg" }).game?.coverUrl).toBe("https://cdn.example/p.jpg");
  });
  it("게임이 안 이어진 기사는 game 이 없다", () => {
    expect(newsRowToDto(row, { slug: null, titleKo: null, titleEn: null, coverUrl: null, portraitUrl: null }).game).toBeNull();
  });
});
