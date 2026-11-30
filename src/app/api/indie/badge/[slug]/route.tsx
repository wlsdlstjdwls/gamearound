/* eslint-disable @next/next/no-img-element -- ImageResponse(satori)는 next/image 를 쓰지 못한다. 여기 <img> 는 PNG 안으로 들어간다 */
// 단계별 배지 그림(2026-11-30 라운지 고도화 기획안 v0.3 8쪽) — /api/indie/badge/<slug>?kind=indie|rookie|fame 이 PNG 한 장을 돌려준다.
// 그림은 기획안 예시 그대로(lib/indie/badge-art): 촘촘한 월계관, 둥근 판, 세로 손전등과 빛, 접힌 꼬리 띠. 띠 글자와 아래 줄(달과 순위)만 여기서 한글 글꼴로 얹는다.
// 스토어 소개글, SNS 에 이 그림을 붙이고 손전등 게임 페이지(?from=badge)로 잇는다. 그림 자체는 링크가 아니다(소개글용 코드가 링크로 감싼다).
// 얻지 못한 배지는 404 다 — 남의 게임 배지를 주소만 바꿔 만들어 붙이지 못하게.
// &locked=1 은 내 배지 판의 "잠김" 칸 그림이다: 회색 배지에 띠 이름만 — 순위나 달을 말하지 않으니 아무에게나 줘도 된다.
// 캐시: 순위가 움직이는 배지라 한 시간. 스토어 페이지가 매번 우리를 부르지 않게 하되 순위가 바뀌면 하루 안에 따라간다.
import { ImageResponse } from "next/og";
import { BRAND_COLOR } from "@/lib/brand";
import { BADGE_MESSAGES as B, isBadgeKind } from "@/lib/indie/badge";
import { BADGE_VIEW, badgeRibbonInk, badgeSvg } from "@/lib/indie/badge-art";
import { loadOgFonts } from "@/lib/og/font";
import { OG_FONT_FAMILY } from "@/lib/og/constants";
import { decodeSlugParam } from "@/lib/slug";
import { getBadgeArt } from "@/server/services/indie";

/** 배지 한 장의 크기(px). 스토어 소개글 폭(스팀 616px)에 두세 장 나란히 들어간다 */
const SIZE = { width: 360, height: 400 } as const;
/** 그림을 얹는 크기 — SVG 좌표계(240)를 이 폭으로 키운다 */
const ART = 330;
const SCALE = ART / BADGE_VIEW;
/** 띠 글자 자리(SVG 좌표의 띠 위 y 와 높이를 배율로 옮긴 값) */
const RIBBON_TOP = Math.round(170 * SCALE);
const RIBBON_H = Math.round(34 * SCALE);
/** 한 시간(초) — 머리 주석 */
const CACHE_SEC = 3600;

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlugParam((await params).slug);
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const locked = url.searchParams.get("locked") === "1";
  if (!isBadgeKind(kind)) return new Response(null, { status: 400 });
  const art = locked ? null : await getBadgeArt(slug, kind).catch(() => null);
  if (!locked && !art) return new Response(null, { status: 404 });

  const ribbon = B.ribbon[kind];
  const caption = art?.caption ?? "";
  const fonts = await loadOgFonts(ribbon, caption);
  const svg = `data:image/svg+xml;utf8,${encodeURIComponent(badgeSvg(kind, locked))}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", fontFamily: OG_FONT_FAMILY }}>
        <div style={{ position: "relative", width: ART, height: ART, display: "flex", marginTop: 4 }}>
          <img width={ART} height={ART} src={svg} alt="" />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: RIBBON_TOP,
              height: RIBBON_H,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: badgeRibbonInk(kind, locked),
              fontSize: 25,
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            {ribbon}
          </div>
        </div>
        {caption && <div style={{ display: "flex", marginTop: 6, fontSize: 18, fontWeight: 500, color: BRAND_COLOR.muted }}>{caption}</div>}
      </div>
    ),
    { ...SIZE, fonts, headers: { "Cache-Control": `public, max-age=${CACHE_SEC}, s-maxage=${CACHE_SEC}` } },
  );
}
