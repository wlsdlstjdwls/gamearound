/* eslint-disable @next/next/no-img-element -- ImageResponse(satori)는 next/image 를 쓰지 못한다. 여기 <img> 는 PNG 안으로 들어간다 */
// 인디 게임 공유 카드(2026-11-30 라운지 고도화 기획안 v0.3 8쪽 "공유 카드: 링크를 올리면 순위, 점수가 적힌 카드가 미리보기로").
// 목업 4번 모양: 어두운 판, 위 "손전등 | 2026년 11월", 게임 이름, "명예의 전당 1위 | 점수 64", 오른쪽에 대표 그림.
// 이번 달 명예의 전당 밖이면 순위 줄 대신 한 줄 소개를 적는다 — 카드는 모든 인디 게임에 서고, 순위는 있는 게임만 자랑한다.
// 공유 링크는 내 배지 판이 ?from=share 를 붙여 준다(유입 갈래 share).
import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { BRAND_COLOR, brandSymbolDataUri } from "@/lib/brand";
import { ymLabel } from "@/lib/indie/fame";
import { loadOgFonts } from "@/lib/og/font";
import { loadOgImage } from "@/lib/og/image";
import { OG_CONTENT_TYPE, OG_FONT_FAMILY, OG_PADDING, OG_SIZE } from "@/lib/og/constants";
import { SITE } from "@/lib/site";
import { decodeSlugParam } from "@/lib/slug";
import { getIndieBadges, getIndiePostBySlug } from "@/server/services/indie";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = `${SITE.name} 인디 게임`;

/** 오른쪽 대표 그림(가로 커버 비율 460:215) */
const COVER = { width: 440, height: 206 } as const;
const SYMBOL_SIZE = 34;
/** 카드 판 색 — 목업의 짙은 남색 판. 브랜드 먹색을 쓴다 */
const CARD_BG = BRAND_COLOR.ink;

const T = {
  head: (month: string) => `${SITE.name} | ${month}`,
  fame: (rank: number, score: number) => `명예의 전당 ${rank}위 | 점수 ${score.toLocaleString("ko-KR")}`,
  more: (title: string) => `손전등 | ${title} 게임 페이지 보기`,
} as const;

type Props = { params: Promise<{ slug: string }> };

export default async function IndieOpengraphImage({ params }: Props) {
  const slug = decodeSlugParam((await params).slug);
  const [post, badges] = await Promise.all([getIndiePostBySlug(slug), getIndieBadges(slug).catch(() => null)]);
  if (!post) notFound();
  const fame = badges?.fame ?? null;
  const month = ymLabel(fame?.ym ?? new Date().toISOString().slice(0, 7));
  const line = fame ? T.fame(fame.rank, fame.score) : post.tagline;
  const cover = await loadOgImage(post.images[0]?.url);
  const fonts = await loadOgFonts(SITE.name, month, post.title, line, T.more(post.title));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BRAND_COLOR.bg, padding: 40, fontFamily: OG_FONT_FAMILY }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", borderRadius: 28, background: CARD_BG, color: "#ffffff", padding: `${OG_PADDING.y - 12}px ${OG_PADDING.x - 14}px` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 26, fontWeight: 700, color: "#c9d3e6" }}>
            <img width={SYMBOL_SIZE} height={SYMBOL_SIZE} src={brandSymbolDataUri({ size: SYMBOL_SIZE, variant: "tile" })} alt="" />
            {T.head(month)}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "flex", fontSize: 60, fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.04em" }}>{post.title}</div>
              <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: fame ? "#9fbcff" : "#c9d3e6", lineHeight: 1.35 }}>{line}</div>
            </div>
            {cover && <img width={COVER.width} height={COVER.height} src={cover} alt="" style={{ borderRadius: 16, objectFit: "cover" }} />}
          </div>
          <div style={{ display: "flex", fontSize: 22, fontWeight: 500, color: "#8d99b0" }}>{T.more(post.title)}</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
