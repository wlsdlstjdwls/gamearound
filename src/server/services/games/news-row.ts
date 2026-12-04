// 뉴스 행 + 연결 게임 칸 → NewsDto. 홈 최신 뉴스(home.ts)와 뉴스 전체 목록(news.ts)이 같은 꼴로 묻고 같은 꼴로 내보낸다.
// 게임 칸은 left join 이라 비어 올 수 있다 — 게임 하나를 집지 않는 업계 기사도 목록에 선다.
import type { news } from "@/server/db/schema";
import { cardCover } from "./mappers";
import type { NewsDto } from "./dto";

export interface NewsGameCols {
  slug: string | null;
  titleKo: string | null;
  titleEn: string | null;
  coverUrl: string | null;
  portraitUrl: string | null;
}

export function newsRowToDto(n: typeof news.$inferSelect, g: NewsGameCols): NewsDto {
  return {
    id: n.id,
    title: n.title,
    url: n.url,
    sourceName: n.sourceName,
    thumbnailUrl: n.thumbnailUrl,
    summary: n.summary,
    publishedAt: n.publishedAt.toISOString(),
    game: g.slug && g.titleEn ? { slug: g.slug, title: g.titleKo ?? g.titleEn, coverUrl: cardCover(g) } : null,
  };
}
