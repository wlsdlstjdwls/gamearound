/* eslint-disable @next/next/no-img-element -- ImageResponse(satori)는 next/image 를 쓰지 못한다. 여기 <img> 는 PNG 안으로 들어간다 */
// 단계별 배지 그림(2026-11-30 라운지 고도화 기획안 v0.3 8쪽) — /api/indie/badge/<slug>?kind=indie|rookie|fame 이 PNG 한 장을 돌려준다.
// 스토어 소개글, SNS 에 이 그림을 붙이고 손전등 게임 페이지(?from=badge)로 잇는다. 그림 자체는 링크가 아니다(소개글용 코드가 링크로 감싼다).
// 모양: 둥근 메달(가운데 손전등 마크, 둘레에 잎 열둘을 둘러 월계관 결) + 아래 띠(단계 이름) + 작은 줄(달과 순위).
// 색은 단계마다 하나: 인디 회청, 슈퍼루키 파랑, 명예의 전당 먹색. 누런 금색은 쓰지 않는다(사용자 "누런색 금지").
// 얻지 못한 배지는 404 다 — 남의 게임 배지를 주소만 바꿔 만들어 붙이지 못하게.
// 캐시: 순위가 움직이는 배지라 한 시간. 스토어 페이지가 매번 우리를 부르지 않게 하되 순위가 바뀌면 하루 안에 따라간다.
import { ImageResponse } from "next/og";
import { BRAND_COLOR, brandSymbolDataUri } from "@/lib/brand";
import { BADGE_MESSAGES as B, isBadgeKind, type BadgeKind } from "@/lib/indie/badge";
import { loadOgFonts } from "@/lib/og/font";
import { OG_FONT_FAMILY } from "@/lib/og/constants";
import { SITE } from "@/lib/site";
import { decodeSlugParam } from "@/lib/slug";
import { getBadgeArt } from "@/server/services/indie";

/** 배지 한 장의 크기(px). 스토어 소개글 폭(스팀 616px)에 두세 장 나란히 들어간다 */
const SIZE = { width: 360, height: 400 } as const;
const MEDAL = 220;
const SYMBOL = 92;
/** 월계관 한쪽 가지의 잎 수와 크기, 가지가 걸치는 각(위에서부터 시계 방향, 도). 위아래는 비워 두 가지로 읽히게 한다 */
const LEAVES_PER_SIDE = 7;
const LEAF = { w: 13, h: 30 } as const;
const BRANCH = { from: 205, to: 335 } as const;
/** 잎이 가지에서 바깥으로 기우는 각(도) */
const LEAF_TILT = 28;
/** 한 시간(초) — 머리 주석 */
const CACHE_SEC = 3600;

/** 메달 면, 둘레 잎. 손전등 마크는 흰 판(tile) 위에 그대로 그린다 — 마크 색을 바꾸면 대표 마크가 아니게 된다 */
const TONE: Record<BadgeKind, { face: string; ring: string }> = {
  indie: { face: "#5b6b86", ring: "#c7d0de" },
  rookie: { face: SITE.accentColor, ring: "#bcd0ff" },
  fame: { face: BRAND_COLOR.ink, ring: "#9aa3b2" },
};

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlugParam((await params).slug);
  const kind = new URL(req.url).searchParams.get("kind");
  if (!isBadgeKind(kind)) return new Response(null, { status: 400 });
  const art = await getBadgeArt(slug, kind).catch(() => null);
  if (!art) return new Response(null, { status: 404 });

  const tone = TONE[kind];
  const ribbon = B.ribbon[kind];
  const fonts = await loadOgFonts(ribbon, art.caption, art.title, SITE.name);
  const r = MEDAL / 2 + 14;
  // 왼쪽 가지(205~335도)와 그 거울(오른쪽 가지). 잎은 가지를 따라 눕고(접선) 바깥으로 조금 기운다
  const leaves = Array.from({ length: LEAVES_PER_SIDE }, (_, i) => BRANCH.from + (i * (BRANCH.to - BRANCH.from)) / (LEAVES_PER_SIDE - 1)).flatMap((deg) =>
    [deg, 360 - deg].map((d) => {
      const rad = ((d - 90) * Math.PI) / 180;
      const left = d > 180;
      return { x: Math.cos(rad) * r, y: Math.sin(rad) * r, deg: d + (left ? LEAF_TILT : -LEAF_TILT), key: `${d}` };
    }),
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: OG_FONT_FAMILY }}>
        <div style={{ position: "relative", width: MEDAL + 70, height: MEDAL + 70, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {leaves.map((l) => (
            <div
              key={l.key}
              style={{
                position: "absolute",
                left: (MEDAL + 70) / 2 + l.x - LEAF.w / 2,
                top: (MEDAL + 70) / 2 + l.y - LEAF.h / 2,
                width: LEAF.w,
                height: LEAF.h,
                borderRadius: "50%",
                background: tone.ring,
                transform: `rotate(${l.deg}deg)`,
              }}
            />
          ))}
          <div
            style={{
              width: MEDAL,
              height: MEDAL,
              borderRadius: "50%",
              background: tone.face,
              border: `8px solid ${tone.ring}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img width={SYMBOL} height={SYMBOL} src={brandSymbolDataUri({ size: SYMBOL, variant: kind === "rookie" ? "plain" : "tile" })} alt="" />
          </div>
        </div>
        <div style={{ display: "flex", marginTop: -34, padding: "8px 26px", borderRadius: 8, background: tone.face, color: "#ffffff", fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em" }}>
          {ribbon}
        </div>
        <div style={{ display: "flex", marginTop: 12, fontSize: 17, fontWeight: 500, color: BRAND_COLOR.muted }}>{art.caption}</div>
      </div>
    ),
    { ...SIZE, fonts, headers: { "Cache-Control": `public, max-age=${CACHE_SEC}, s-maxage=${CACHE_SEC}` } },
  );
}
