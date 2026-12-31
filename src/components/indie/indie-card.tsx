// 인디 게임 카드 — 목록, 홈 줄, 찜 목록, 플레이테스트가 같이 쓴다.
//
// 게임 카드(components/game-card)와 껍데기, 커버 비율, 글 줄의 순서와 크기를 같게 둔다(2026-12-31 사용자 "전체 게임 화면 참고해서 수정").
// 홈에서 게임 줄 사이에 서는데 카드 모양이 다르면 "광고 칸" 으로 읽혀 눈이 건너뛴다. 줄 순서:
//   제목 + 찜 하트 | 만든 사람, 등록일(게임 카드의 부제 줄) | 장르(글자 한 줄) | 한 줄 소개(인디 글에만 있다) | 값 줄(왼쪽 값, 오른쪽 찜 수)
// 값 줄은 등록 때 적은 가격 방식과 금액이다(lib/indie/messages 의 indiePriceLine). 적지 않은 글은 값 없이 찜 수만 선다 — 게임 카드처럼 모르는 값을 세우지 않는다.
// 전에는 장르가 회색 알약이었고 값이 없었으며 찜 하트가 커버 위 흰 동그라미 판이었다.
import { MakerBadge } from "@/components/membership/maker-badge";
import Link from "next/link";
import { CoverImage, GAME_CARD_BODY_X, GAME_CARD_SHELL, GAME_COVER_CLASS } from "@/components/game-card";
import { Clamp } from "@/components/ui/tooltip";
import { WishHeart } from "@/components/wish-heart";
import { Bone } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatDotDate } from "@/lib/format";
import { indieDetailHref, type IndieFrom } from "@/lib/indie/query";
import { genreLabels, indiePriceLine, INDIE_MESSAGES as M, INDIE_PLATFORM_LABEL } from "@/lib/indie/messages";
import type { IndieCardDto } from "@/lib/indie/dto";

/**
 * 좁은 화면 가로 줄 카드(IndieCard 의 phoneRow) — 껍데기, 그림 칸, 글 칸. 뼈대도 같은 값을 쓴다.
 * 그림은 카드 높이를 꽉 채운다(2026-11-20 사용자 "카드 높이랑 이미지 크기랑 좀 안 맞는 듯"). 처음엔 128px 폭에 원래 비율(460:215)이라
 * 그림 높이 60px 이 글 칸(약 96px) 위에만 붙어 아래가 비었다. 비율을 풀고 줄 높이에 맞춰 늘린다 — 넘치는 양옆은 object-cover 가 자른다.
 * 폭을 136px 로 조금 넓혀 잘리는 양을 줄인다
 */
export const INDIE_ROW_SHELL = "max-sm:flex-row max-sm:gap-3 max-sm:pb-0";
export const INDIE_ROW_COVER = "max-sm:w-[136px] max-sm:shrink-0 max-sm:self-stretch max-sm:aspect-auto";
export const INDIE_ROW_BODY = "max-sm:gap-1 max-sm:py-2.5 max-sm:pl-0 max-sm:pr-2.5";

/** 플랫폼, 장르 알약 — 목업 .pl. 카드와 등록현황 줄이 같은 모양을 쓴다 */
export function IndieTagPills({ platforms, genres }: { platforms: readonly IndieCardDto["platforms"][number][]; genres: readonly string[] }) {
  const items = [...platforms.map((p) => INDIE_PLATFORM_LABEL[p]), ...genreLabels(genres)];
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1">
      {items.map((t, i) => (
        <li key={`${t}-${i}`} className={cn("rounded-[var(--radius-xs)] bg-surface-2 px-1.5 py-0.5 text-[11.5px] font-semibold", i < platforms.length ? "text-ink-2" : "text-mut")}>
          {t}
        </li>
      ))}
    </ul>
  );
}

/**
 * from: 상세의 경로 줄, 메뉴 강조를 정하는 출처(lib/indie/query). 슈퍼루키가 싣는다 — 목록, 홈 줄은 기본이다.
 * wide: 가로 카드(sm 이상에서 그림 왼쪽, 글 오른쪽). 인디 목록 "주목할 게임" 이 한두 장뿐일 때 쓴다(2026-10-29) — 세로 카드 한 장이
 *   넓은 유료 판의 4분의 1만 채워 판이 비어 보였다. 좁은 화면에서는 세로 카드 그대로다.
 * phoneRow: 좁은 화면(640 미만)에서 그림 왼쪽 128px, 글 오른쪽인 가로 줄 카드(2026-11-20 모바일 점검, 모든 인디 게임).
 *   세로 카드는 390px 에서 한 장이 286px 이라 첫 화면에 둘뿐이었다. 두 칸 격자는 칸이 170px 이라 제목, 소개가 눌려 가로 줄을 골랐다.
 *   목록 화면만 켠다 — 홈 줄(넘기는 줄), 슈퍼루키, 찜 목록은 그림이 주인인 자리라 세로 그대로다.
 * footer: 카드 바닥 칸막이 아래 한 묶음(플레이테스트의 모집 이름, 마감, 신청 수). 카드 **안**에 둔다(2026-11-02 모바일 점검) —
 *   카드 밖 아래에 두면 한 열로 쌓이는 좁은 화면에서 다음 카드의 머리말처럼 읽혔다.
 */
export function IndieCard({
  post,
  badge,
  from,
  wide = false,
  phoneRow = false,
  footer,
}: {
  post: IndieCardDto;
  badge?: React.ReactNode;
  from?: IndieFrom;
  wide?: boolean;
  phoneRow?: boolean;
  footer?: React.ReactNode;
}) {
  const genres = genreLabels(post.genres);
  const price = indiePriceLine(post.priceModel, post.priceAmount);
  return (
    <div className={cn(GAME_CARD_SHELL, "group relative", wide && "sm:flex-row sm:gap-4 sm:pb-0", phoneRow && INDIE_ROW_SHELL)}>
      {/* 그림은 게임 카드처럼 판 위와 양옆에 붙고 손을 올려도 움직이지 않는다(game-card 의 GAME_CARD_SHELL 주석, 2026-12-29 "이미지 움직이던 것도 없애자") */}
      <span className={cn(GAME_COVER_CLASS, wide && "sm:aspect-auto sm:w-[46%] sm:max-w-[360px] sm:shrink-0 sm:self-stretch", phoneRow && INDIE_ROW_COVER)}>
        <span className="absolute inset-0 block">
          <CoverImage
            src={post.cover.url}
            alt={M.coverAlt(post.title)}
            sizes={phoneRow ? "(max-width: 640px) 136px, (max-width: 768px) 50vw, 25vw" : "(max-width: 640px) 100vw, (max-width: 768px) 50vw, 25vw"}
          />
        </span>
      </span>
      <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", GAME_CARD_BODY_X, wide && "sm:py-3 sm:pl-0", phoneRow && INDIE_ROW_BODY)}>
        <div className="flex min-w-0 items-center gap-1">
          {badge}
          {/* 누를 면은 제목 링크의 ::after 다 — 게임 카드와 같은 구조(game-card 주석) */}
          <Link
            href={indieDetailHref(post.slug, from)}
            className="min-w-0 flex-1 outline-none after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:after:ring-2 focus-visible:after:ring-ink focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-bg"
          >
            <Clamp lines={1} className="text-[16px] font-semibold leading-[1.35] tracking-[-0.015em] text-ink transition-colors duration-fast group-hover:text-acc sm:text-[15px]">
              {post.title}
            </Clamp>
          </Link>
          {/* 찜 하트는 제목 줄 오른쪽 끝이다 — 게임 카드와 같은 자리, 같은 부품(size="bare", game-card 의 2026-12-29 주석).
              전에는 커버 오른쪽 위 흰 동그라미 판 위에 떠 있었다(2026-12-31 사용자 "인디 카드는 찜 단추 위치나 디자인이 개선이 안 되어 있네").
              제목 링크의 ::after 가 카드를 덮어 z-10 으로 그 위에 뜬다. 하트 상자(28px)가 제목 줄보다 커서 -my-1 로 줄 높이를 지킨다 */}
          <WishHeart kind="indie" slug={post.slug} title={post.title} size="bare" className="relative z-10 -my-1 -mr-1 shrink-0" />
        </div>
        {/* 부제 줄: 만든 사람, 등록일(게임 카드의 개발사 줄과 같은 크기). 넘치면 이름이 잘린다 */}
        <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-dim">
          {post.authorIsMaker && <MakerBadge />}
          <Clamp lines={1} className="min-w-0 flex-1">
            {[post.developerName, formatDotDate(post.registeredAt)].join(" | ")}
          </Clamp>
        </span>
        {/* 장르는 글자 한 줄이다(게임 카드와 같다) — 회색 알약은 걷었다. 플랫폼, 개발 단계는 2026-11-16 에 걷은 그대로다. 비어도 자리를 잡아 카드 높이가 갈리지 않는다 */}
        <span className="flex h-5 min-w-0 items-center text-[12.5px] text-dim">
          {genres.length > 0 && <Clamp text={genres.join(", ")}>{genres.join(", ")}</Clamp>}
        </span>
        {/* 가로 줄 카드에서는 소개를 한 줄로 — 두 줄을 허락하면 소개 길이에 따라 줄 높이가 갈려 목록이 들쭉날쭉했다 */}
        <Clamp lines={2} className={cn("text-[13px] leading-[1.5] text-mut", phoneRow && "max-sm:line-clamp-1")}>
          {post.tagline}
        </Clamp>
        {/* 값 줄 — 게임 카드의 값 줄과 같은 높이, 같은 글자다. 왼쪽 값(금액 또는 "무료", "유료"), 옆에 작은 덧말, 오른쪽 끝 찜 수.
            가격을 적지 않은 글은 값 없이 찜 수만 선다. 찜 수는 글자다("찜 12") — 제목 줄에 하트 단추가 있어 작은 하트를 또 그리면 한 장에 하트가 둘이다.
            가로 줄 카드(좁은 화면)는 값을 16px 로 줄인다 — 136px 그림 옆 줄에서 20px 값이 제목보다 커 보인다 */}
        <div className={cn("mt-auto flex h-8 min-w-0 items-center gap-x-1.5 pt-1", phoneRow && "max-sm:h-6")}>
          {price && (
            <>
              <span className={cn("shrink-0 text-[22px] font-extrabold tracking-[-0.03em] text-ink sm:text-[20px]", phoneRow && "max-sm:text-[16px]")}>{price.main}</span>
              {price.note && <span className="min-w-0 truncate text-[13px] text-dim sm:text-[12.5px]">{price.note}</span>}
            </>
          )}
          <span className="ml-auto shrink-0 text-[12.5px] tabular-nums text-dim">
            {M.likesLabel} {post.likeCount.toLocaleString("ko-KR")}
          </span>
        </div>
        {footer && <div className="mt-1 border-t border-line pt-2">{footer}</div>}
      </div>
    </div>
  );
}

/**
 * IndieCard 의 스켈레톤 — 다시 조회 중 목록 자리(ui/nav-pending 의 PendingRegion)에 선다.
 * 껍데기, 커버 상자, 가로 줄 값(INDIE_ROW_*)을 실물과 같이 써서 결과가 와도 칸이 밀리지 않는다.
 * 글 칸은 실물 순서(제목, 부제, 장르, 소개, 값 줄)대로 조각을 두되 줄마다 긴 막대를 세우지 않는다 — 로딩바처럼 읽혔다(2026-12-17 사용자)
 */
/** footer: 카드 바닥 칸막이 아래 한 묶음 자리(IndieCard 의 footer) — 부르는 쪽이 그 모양의 뼈대를 넘긴다(플레이테스트의 모집 이름, 막대, 마감 줄) */
export function IndieCardSkeleton({ phoneRow = false, footer }: { phoneRow?: boolean; footer?: React.ReactNode } = {}) {
  return (
    <div className={cn(GAME_CARD_SHELL, phoneRow && INDIE_ROW_SHELL)}>
      <Bone className={cn("aspect-[460/215] w-full !rounded-none", phoneRow && INDIE_ROW_COVER)} />
      <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", GAME_CARD_BODY_X, phoneRow && INDIE_ROW_BODY)}>
        {/* 제목 한 줄(16px, 줄 높이 1.35) */}
        <Bone className="my-[2px] h-[17px] w-[68%]" />
        {/* 부제 줄: 만든 사람, 등록일(12.5px) */}
        <Bone className="my-[3px] h-3 w-[46%]" />
        {/* 장르 글자 한 줄(h-5) */}
        <span className="flex h-5 items-center">
          <Bone className="h-3 w-[34%]" />
        </span>
        {/* 한 줄 소개(13px, 줄 19.5) — 실물은 두 줄까지 펴고 대부분 두 줄이다. 가로 줄 카드(phoneRow)의 좁은 화면만 한 줄 */}
        <span className="flex flex-col">
          <span className="flex h-[19.5px] items-center">
            <Bone className="h-[13px] w-[84%]" />
          </span>
          <span className={cn("flex h-[19.5px] items-center", phoneRow && "max-sm:hidden")}>
            <Bone className="h-[13px] w-1/2" />
          </span>
        </span>
        {/* 값 줄: 왼쪽 값, 오른쪽 찜 수 */}
        <div className={cn("mt-auto flex h-8 items-center pt-1", phoneRow && "max-sm:h-6")}>
          <Bone className="h-[18px] w-14" />
          <Bone className="ml-auto h-3 w-8" />
        </div>
        {footer && <div className="mt-1 border-t border-line pt-2">{footer}</div>}
      </div>
    </div>
  );
}
