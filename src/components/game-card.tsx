// 게임 카드(홈/목록) + 커버 이미지 공용 컴포넌트
//
// 리디자인(2026-09-21): 카드에서 테두리와 흰 판을 걷어냈다(판은 2026-09-22 에 카드에만 되돌렸다).
// 커버가 카드의 주역이고, 글자는 그 아래 앉는다. 강조는 카드당 하나뿐이다 —
// 값 앞에 서는 할인율 배지. 나머지는 전부 회색 글자다. 커버 위에는 아무것도 얹지 않는다(찜 하트도 제목 줄 끝에 선다).
import { Fragment } from "react";
import { formatPrice } from "@/lib/currency";
import Link from "next/link";
import { formatDate, kstDateKey, PLATFORM_LABEL } from "@/lib/format";
import { GAME_MESSAGES, PREORDER_LABEL, SAVING_MESSAGES } from "@/lib/games/messages";
import { isPreorder } from "@/lib/games/preorder";
import { PreorderMark } from "@/components/ui/preorder-mark";
import { ReleaseTodayMark } from "@/components/ui/release-today-mark";
import { ReleaseLeft } from "@/components/ui/release-left";
import { CARD_TEXT_MARK } from "@/components/ui/text-mark";
import type { StoreSaving } from "@/lib/games/saving";
import { parseGenreValues, parsePlatformValues } from "@/lib/games-query";
import { DEVICE_LABEL, devicesOf, expandPlatformValues } from "@/lib/platform";
import { DiscountText } from "@/components/ui/discount";
import { Tag } from "@/components/ui/tag";
import type { Platform } from "@/server/db/schema";
import type { GameSummary } from "@/server/services/games";
import { SaleBadge } from "@/components/sale-badge";
import { FadeImage } from "@/components/ui/fade-image";
import { ImageFallback } from "@/components/ui/image-fallback";
import { Clamp } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { isOptimizableImage } from "@/lib/image-hosts";
import { isSteamImage, steamCover2x } from "@/lib/cover-src";
import { SteamCoverImage } from "@/components/ui/steam-cover-image";
import { EARLY_ACCESS_TAG, genreTagLabel } from "@/lib/genres";
import { WishHeart } from "@/components/wish-heart";
import { GameCardTip, type GameCardTipRow } from "@/components/game-card-tip";

/**
 * 커버 이미지. 부모가 relative + 크기를 정한다.
 * 주소가 없을 때와 불러오다 실패했을 때 같은 자리를 쓴다 — 스토어가 이미지를 내리는 일이 잦은데
 * 그때 엑박이 뜨면 우리가 고장 난 것처럼 보인다(ImageFallback 주석).
 */
export function CoverImage({
  src,
  alt,
  sizes = "(max-width: 640px) 50vw, 25vw",
  priority = false,
}: {
  src: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
}) {
  const fallback = <ImageFallback label={`${alt} (이미지 없음)`} />;
  if (!src) return fallback;
  // alt 을 spread 에 섞지 않는다 — jsx-a11y 가 정적으로 못 읽어 경고를 낸다
  // 스팀 그림은 변환을 거치지 않고 스팀 서버에서 바로 받는다(lib/cover-src 머리 주석). 나머지 스토어는 전과 같다
  const steam = isSteamImage(src);
  const props = { src, fill: true as const, sizes, unoptimized: !isOptimizableImage(src), className: "object-cover" };
  // 그림이 오는 동안에도 빈 회색 면 대신 로고가 밑에 깔린다 — 그림은 그 위로 페이드인한다(2026-11-11 사용자, 출시 예정 목록의 회색 상자).
  // 밑판은 장식이라 낭독기에서 숨긴다(이름은 그림의 alt 가 말한다)
  return (
    <>
      <span aria-hidden className="absolute inset-0">
        <ImageFallback label="" />
      </span>
      {steam ? (
        <SteamCoverImage src={src} src2x={steamCover2x(src)} alt={alt} sizes={sizes} priority={priority} fallback={fallback} />
      ) : (
        <FadeImage {...props} alt={alt} priority={priority} fallback={fallback} />
      )}
    </>
  );
}

/**
 * 할인율 배지 — **커버 밖, 값 바로 앞**(2026-09-22, 사용자 지정: "할인율을 이미지에 두지 말고 아래로 내려줘").
 *
 * 자리가 세 번 바뀐 값이다. 처음에는 커버 왼쪽 아래를 뚫고 나온 기울어진 도장이었고(눈이 가는
 * 자리가 아니었다), 그 다음은 커버 안쪽 오른쪽 위였다(2026-09-22 오전). 커버 안에 두면 어느
 * 모서리에 두든 아트 위에 얹히는 사실은 그대로다 — 밝은 커버에서는 배지가, 어두운 커버에서는
 * 그림이 진다.
 *
 * 값과 같은 줄에 세우면 그 다툼이 사라지고, 읽는 순서도 맞는다: "얼마나 싸졌나 - 얼마인가" 가
 * 왼쪽에서 오른쪽으로 이어진다. 커버는 다시 그림만 갖는다.
 *
 * 글자색은 반드시 text-on-ink 다. 흰색으로 못 박으면 다크에서 밝은 보라 위 흰 글자가 되고
 * 대비가 2점대로 떨어진다(--acc 는 테마마다 반대쪽으로 뒤집힌다).
 */
/**
 * 판정 한 줄 — "Epic Games에서 51,000원 더 싸요"(2026-10-02, lib/games/saving 의 근거).
 * 색은 --ok 다. 이 화면에서 초록은 "싸다, 충족" 한 가지만 말한다(globals.css 의 --acc 주석).
 * 잘리지 않게 줄을 바꾼다 — 이 줄에서 잘려 나가는 건 금액이다.
 */
export function SavingLine({ saving, className }: { saving: StoreSaving | null | undefined; className?: string }) {
  if (!saving) return null;
  return (
    <p className={cn("text-[13px] font-semibold leading-[1.35] text-ok", className)}>
      {SAVING_MESSAGES.line(PLATFORM_LABEL[saving.cheaper] ?? saving.cheaper, formatPrice(saving.amount, saving.currency))}
    </p>
  );
}

// 면을 걷고 글자만 남겼다(2026-09-29, 커머스 정보형) — 판이 없는 카드에서 꽉 찬 보라 면은 커버 다음으로
// 센 덩어리라 값보다 먼저 읽혔다.
// 2026-10-07(사용자 선택) 채운 면으로 되돌렸다. 카드가 이제 흰 판 위라 덩어리가 판 안에 갇히고, 연보라 바탕으로
// 옮긴 뒤 보라 글자만으로는 숫자 둘(할인율, 값)이 같은 무게로 붙어 읽혔다. 값보다 작게 두어 "값이 주인" 은 지킨다.
// 상세, 머리바, 찜 카드의 할인율 딱지는 ui/discount 의 DiscountBadge 다 — 목록 카드만 아래처럼 글자다
// 2026-11-23 사용자 "게임 목록에서 카드들의 할인율도 빨간색으로 표기하자니까" — 상세 가격 카드의 할인율(값 앞 빨강 글자)과 같은 꼴로 맞췄다.
// 빨간 면 딱지는 카드마다 덩어리가 하나 더 서서 값보다 먼저 눈에 걸렸다. 글자 크기는 값(20~22px)보다 작게 두어 "값이 주인" 은 지킨다
/** size: md 는 카드 값 줄(값 20~22px 옆), sm 은 작은 줄 안(찜 카드 기기별 값, 알림 목록) */
export function DiscountStamp({ pct, size = "md" }: { pct: number | null; size?: "md" | "sm" }) {
  if (!pct || pct <= 0) return null;
  return (
    <b className={cn("shrink-0 font-extrabold tracking-[-0.02em] text-danger tabular-nums", size === "sm" ? "text-[12px]" : "text-[17px] sm:text-[16px]")}>
      <DiscountText pct={pct} />
    </b>
  );
}

/**
 * 지금 걸어 둔 조건. 카드 안에서 그 값만 브랜드 색으로 올라온다(2026-09-21).
 * 홈처럼 거르지 않는 화면은 넘기지 않는다 — 아무것도 강조되지 않는다.
 */
export type CardHighlight = { platforms?: Platform[]; genres?: string[] };

/**
 * 목록 조건 → 카드 강조값. 첫 장(games/page)과 스크롤로 이어 붙이는 장(games/actions)이
 * 같은 값을 써야 경계에서 색이 갈리지 않아 여기 한 곳에서 만든다.
 * 갈래("PC")를 고르면 그 안의 스토어 배지가 전부 선다 — 조회가 거르는 범위와 같은 범위다.
 */
export function highlightFromFilter(filter: { platform?: string; genre?: string }): CardHighlight {
  return { platforms: expandPlatformValues(parsePlatformValues(filter.platform)), genres: parseGenreValues(filter.genre) };
}

/**
 * 카드 껍데기 — 판, 여백, 세로 흐름.
 * 상수로 뽑은 이유: 뼈대 둘(games/skeletons, app/loading)이 같은 모양을 그려야 본문이 올 때
 * 격자가 밀리지 않는다. 판을 되돌린 2026-09-22 에 그 셋이 실제로 어긋났다.
 */
/*
 * 커버와 글자 사이 간격을 12 에서 6 으로 줄였다(2026-09-22, 사용자 지적: "이미지랑 제목이랑
 * 공백이 많아"). 여기 gap 과 아래 글자 묶음의 pt 가 더해지던 값이라 실제로는 24px 이 비어 있었고,
 * 커버가 460:215 라 가로로 길어서 그 빈 띠가 카드 하나에서 유난히 넓게 읽혔다.
 */
/*
 * 좁은 화면에서 카드를 가로로 눕혀 봤다가 같은 날 되돌렸다(2026-09-29, 사용자: "모바일의 경우도 그냥
 * 동일하게 카드 형태로"). 한 화면에 보이는 장 수보다 커버 그림이 카드의 얼굴인 쪽을 골랐다.
 *
 * 같은 날 판(.card-panel)을 걷었다가 곧바로 되돌렸다(사용자: "카드 구분이 안되네") — 흰 바탕에
 * 판 없는 카드는 이웃 카드의 글자와 섞였다. 판은 회색 바탕 위 흰 면 한 겹이다.
 * 좁은 화면은 한 줄에 한 장이다(lib/games/grid).
 */
/*
 * 플랫폼 배지는 다 편다(2026-10-26 사용자 지정: "목업처럼 다 보이게"). 09-30 에 둘로 접었던 이유는
 * 스토어 이름(Epic Games)이 길어 270px 칸에서 두 줄로 접혀서였는데, 배지가 기기 갈래(PC, PlayStation, Xbox, Switch)
 * 넷뿐이 되면서 그 사정이 줄었다. 넘치면 배지 줄이 접히고 남은 기간은 그 옆에 남는다.
 */

export const CARD_SHELL = "card-panel flex h-full flex-col gap-2 p-2 pb-3 sm:p-2.5 sm:pb-3.5";

/** 커버 상자. 뼈대도 같은 값을 써야 본문이 올 때 격자가 밀리지 않는다 */
export const COVER_CLASS =
  "relative block aspect-[460/215] w-full overflow-hidden rounded-[var(--radius-cover)] bg-surface-3 shadow-hair";

/**
 * 게임 카드 껍데기와 커버(2026-11-16 사용자 "이미지는 위 영역 꽉 차게", "모서리 덜 둥글게").
 * 그림이 판 안쪽 여백 없이 위와 양옆에 붙고, 모서리는 판(18px) 대신 카드 반경(12px)이다. 판이 overflow-hidden 이라 그림 위 모서리도 같이 깎인다.
 * 인디 카드도 이 값들을 쓴다(2026-12-31 사용자 "전체 게임 화면 참고해서 수정"). 위 CARD_SHELL, COVER_CLASS 는 쓰는 곳이 없어졌다
 */
export const GAME_CARD_SHELL = "card-panel flex h-full flex-col gap-2.5 overflow-hidden !rounded-[var(--radius-card)] pb-3";

export const GAME_COVER_CLASS ="relative block aspect-[460/215] w-full overflow-hidden bg-surface-3";
/** 그림 아래 글자 묶음의 좌우 여백 */
export const GAME_CARD_BODY_X = "px-3";

export function GameCard({
  game,
  variant = "discount",
  highlight,
  releaseText,
  releaseDay,
  subtitle,
}: {
  game: GameSummary;
  variant?: "discount" | "release";
  highlight?: CardHighlight;
  /**
   * 날짜 칸을 부르는 쪽이 정한 문구로 갈아 끼운다.
   * 출시예정 화면이 쓴다 — 그 화면의 날짜는 대표 가격 행이 아니라 **게임이 아는 가장 이른 날짜**라
   * (PlayStation 이 출시일을 주지 않아 게임 단위로 묶는다) best.releaseDate 와 다른 값이다.
   */
  releaseText?: string;
  /**
   * 출시일 열쇠("YYYY-MM-DD"). 넘기면 출시 갈래 카드가 남은 날을 큰 글자로 세운다("5일 뒤", 2026-12-30 사용자가 고른 시안 C5 + Q6 + F1).
   * releaseText 와 같은 날을 가리킨다 — 글자는 옆의 작은 날짜, 이 값은 남은 날 셈에 쓴다
   */
  releaseDay?: string;
  /** 제목 아래 회색 한 줄. 출시예정의 추가 콘텐츠 카드가 본편 이름을 적는다 — DLC 제목만으로는 무엇에 붙는지 모를 때가 많다 */
  subtitle?: string;
}) {
  const title = game.titleKo ?? game.titleEn;
  const best = game.best;
  const hasDiscount = Boolean(best?.discountPct && best.discountPct > 0);
  // 캐시에 담긴 옛 모양 DTO 에는 이 배열이 없을 수 있다 — 카드 한 장이 화면 전체를 죽이지 않게 받아 준다
  // (판 올리는 자리는 lib/cache 의 DTO_CACHE_VERSION. 여기 기본값은 그 사이를 버티는 몫이다)
  const genres = game.genres ?? [];
  const tags = game.tags ?? [];
  const releaseLabel = releaseText ?? (best?.releaseDate ? `${formatDate(best.releaseDate)} 출시` : "");
  // 대표 가격 행 하나만 본다 — 배지는 옆에 선 **그 값**이 예약 값이라는 말이다(다른 스토어는 이미 팔 수도 있다)
  const preorder = best ? isPreorder(best) : false;
  // 값 줄 위 배지 한 줄에 무엇이 서나(줄 자리는 늘 잡는다)
  const priced = Boolean(best && best.currentPrice !== null);
  const showPreorder = priced && preorder;
  const showLow = priced && hasDiscount && Boolean(best?.historicLow);
  const showSaleEnd = variant !== "release" && hasDiscount && Boolean(best?.discountEndsAt);

  // 올렸을 때 말풍선(components/game-card-tip): 전체 제목 아래 기기, 출시일. 줄이 하나도 없으면 말풍선을 세우지 않고
  // 제목의 잘림 말풍선(Clamp)이 전처럼 혼자 일한다 — 제목만 든 말풍선을 안 잘린 카드에까지 띄울 이유가 없다
  const devices = devicesOf(game.platforms ?? []).map((d) => DEVICE_LABEL[d]);
  const tipRows: GameCardTipRow[] = [];
  if (devices.length > 0) tipRows.push([GAME_MESSAGES.tipDevices, devices.join(", ")]);
  if (best?.releaseDate) tipRows.push([GAME_MESSAGES.tipRelease, formatDate(best.releaseDate)]);
  const hasTip = tipRows.length > 0;
  // 출시 갈래 + 날짜 열쇠: 아래 두 줄을 "남은 날과 값 / 기기" 로 바꿔 세운다(아래 ReleaseRows)
  const releaseRows = variant === "release" && Boolean(releaseDay);

  return (
    // 손을 올려도 커버가 움직이지 않는다. 커서를 따라 밀리던 것(2026-09-22)과 살짝 자라던 것을 걷었다
    // (2026-12-29 사용자 "게임 카드들 마우스 가져다 대면 이미지 움직이던 것도 없애자"). ui/pointer-parallax 와 CSS(.parallax, .cover-zoom)는 남아 있다
    <GameCardTip title={title} rows={tipRows} className="block h-full">
      {/* 카드 전체를 덮는 것은 **제목 링크의 ::after** 다(2026-09-30). 전에는 카드 통째가 <a> 였는데,
          배지 "+N" 더보기 버튼을 넣으면 링크 안의 버튼이 되어(누르면 상세로 넘어간다, 중첩 대화형 요소)
          카드는 div 로, 누를 면은 제목 링크가 늘어나 덮는 방식으로 바꿨다. 버튼만 z-10 으로 그 위에 뜬다.
          포커스 링도 ::after 에 그려 카드 모양 그대로 선다 */}
      <div className={cn(GAME_CARD_SHELL, "group relative")}>
        {/* 판 안이라 그림자를 겹치지 않는다 — 가장자리를 긋는 링 한 줄이면 밝은 커버가 흰 판에 번지지 않는다 */}
        <span className={GAME_COVER_CLASS}>
          <span className="absolute inset-0 block">
            <CoverImage src={game.coverUrl} alt={`${title} 커버`} sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 25vw" />
          </span>
        </span>

        <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", GAME_CARD_BODY_X)}>
          {/* 카드는 화면 어디서나 **같은 크기**다(2026-11-16 사용자 "카드 크기가 다른 게 보기 싫다").
              그래서 줄마다 자리를 미리 잡는다 — 제목 한 줄, 장르 한 줄, 배지 한 줄, 값 한 줄. 값이 없어도 자리는 남는다.
              전에는 제목 한 줄/두 줄, 장르 유무, 배지 유무에 따라 카드 키가 달라 줄마다 격자 높이가 갈렸다.

              제목은 한 줄이고 넘치면 말줄임, 올리면 전체 제목을 말풍선으로 띄운다(2026-11-16 사용자 "제목은 1줄, 길면 생략, 툴팁으로", ui/tooltip 의 Clamp) */}
          {/* 찜 하트는 제목 줄 오른쪽 끝이다(2026-12-29 사용자, 시안 D). 그림 위 흰 동그라미 판이 커버마다 흰 점으로 떠 있었다 —
              그림 밖으로 내려 판을 걷었다. 줄을 따로 차지하지 않아 11-16 의 "공간 차지하네" 는 되풀이되지 않고, 제목이 하트 앞에서 말줄임 된다.
              제목 링크의 ::after 가 카드를 덮으므로 하트는 z-10 으로 그 위에 뜬다. 하트 상자(28px)가 제목 줄보다 커서 -my-1 로 줄 높이를 지킨다 */}
          <div className="flex min-w-0 items-center gap-1">
            <Link
              href={`/games/${game.slug}`}
              className="min-w-0 flex-1 outline-none after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:after:ring-2 focus-visible:after:ring-ink focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-bg"
            >
              {/* 카드 말풍선이 전체 제목을 담을 때는 제목의 말풍선을 끈다 — 둘이 겹쳐 뜬다 */}
              <Clamp quiet={hasTip} className="text-[16px] font-semibold leading-[1.35] tracking-[-0.015em] text-ink transition-colors duration-fast group-hover:text-acc sm:text-[15px]">
                {title}
              </Clamp>
            </Link>
            <WishHeart slug={game.slug} title={title} size="bare" className="relative z-10 -my-1 -mr-1 shrink-0" />
          </div>

          {subtitle && (
            <span className="text-[12.5px] text-dim">
              <Clamp>{subtitle}</Clamp>
            </span>
          )}

          {/* 장르 줄은 늘 자리를 잡는다(비어도). 장르로 거를 때는 고른 장르만 브랜드색.
              판매 형태(무료 플레이, 앞서 해보기)는 장르 글자 앞 작은 꼬리표다(2026-10-27, lib/genres) */}
          <span className="flex h-5 min-w-0 items-center gap-1.5 text-[12.5px] text-dim">
            {/* 얼리 액세스는 꼬리표 면 없이 글자로만 선다(2026-11-16 사용자 "앞서 해보기 뱃지는 모든 카드에서 지우고 얼리 액세스 표기") */}
            {tags.map((t) =>
              t === EARLY_ACCESS_TAG ? (
                <span key={t} className="shrink-0 font-semibold text-mut">
                  {genreTagLabel(t)}
                </span>
              ) : (
                <Tag key={t} small tone="info">
                  {genreTagLabel(t)}
                </Tag>
              ),
            )}
            {genres.length > 0 && (
              <span className="min-w-0 flex-1">
                <Clamp text={genres.join(", ")}>
                  {genres.map((g, i) => (
                    // 쉼표는 색을 입힌 조각 **밖에** 둔다 — 안에 넣으면 고른 장르 앞의 구분자까지 보라가 된다
                    <Fragment key={g}>
                      {i > 0 ? ", " : null}
                      <span className={highlight?.genres?.includes(g) ? "font-semibold text-acc" : undefined}>{g}</span>
                    </Fragment>
                  ))}
                </Clamp>
              </span>
            )}
          </span>

          {/* 기기 배지 줄과 "~에서 더 싸요" 판정 줄은 걷었다(2026-11-16 사용자 "목록 카드 플랫폼 뱃지 제거, ~가 더 싸요 문구 제거").
              배지 줄: 왼쪽 사전 예약, 역대 최저가 / 오른쪽 남은 할인 기간(출시 갈래는 출시일). 늘 자리를 잡는다 —
              배지가 값 줄에 섞여 값 줄이 두 줄로 접히던 것을 이 줄이 막는다(2026-11-16 사용자 "오와 열이 안 맞는다") */}
          {releaseRows && releaseDay && (
            <>
              {/* 출시 예정 카드의 아래 두 줄(2026-12-30). 전에는 값이 없으면(출시 예정의 넷 중 셋) 배지 줄과 값 줄이 통째로 비었고,
                  이 화면의 답인 날짜가 가장 작은 회색 글자였다(사용자 "너무 심심해 보임, 가격도 없는 것도 많고").
                  첫 줄: 남은 날을 큰 글자로, 날짜는 옆에 작게. 값은 그 줄 오른쪽에 작게 선다 — 판매 화면이 아니라 값이 주인공이 아니다.
                  사전예약은 값 위의 청록 윗말이다 — 먹색 면 딱지와 테두리, 면, 글자 딱지 일곱 가지를 모두 거절한 뒤 고른 모양("색상을 다르게 줘야 되나").
                  값 묶음이 줄어들 몫을 진다: 할인 값이 길면 줄 그은 정가가 잘리고 날짜는 온전히 남는다.
                  둘째 줄: 기기. 값과 한 줄에 두면 "PC, PlayStation, Nintendo Switch" 가 잘려서 한 줄을 통째로 준다(사용자 "기종이 잘리는 건 문제") */}
              <div className="mt-auto flex h-9 min-w-0 items-end gap-2">
                <span className="flex shrink-0 items-baseline gap-2">
                  <ReleaseLeft day={releaseDay} serverToday={kstDateKey(new Date())} className="text-[20px] font-extrabold tracking-[-0.03em] text-ink tabular-nums" />
                  {releaseLabel && <span className="text-[12.5px] text-dim">{releaseLabel}</span>}
                </span>
                {best && best.currentPrice !== null && (
                  <span className="ml-auto flex min-w-0 flex-col items-end leading-none">
                    {showPreorder && <span className="mb-1 text-[11px] font-bold text-ok">{PREORDER_LABEL}</span>}
                    <span className="flex max-w-full min-w-0 items-center gap-x-1.5">
                      {hasDiscount && <DiscountStamp pct={best.discountPct} size="sm" />}
                      <span className="shrink-0 text-[14px] font-bold tracking-[-0.02em] text-ink">{formatPrice(best.currentPrice, best.currency)}</span>
                      {hasDiscount && best.listPrice !== null && <span className="min-w-0 truncate text-[12.5px] text-dim-2 line-through">{formatPrice(best.listPrice, best.currency)}</span>}
                    </span>
                  </span>
                )}
              </div>
              <span className="flex h-5 min-w-0 items-center text-[12.5px] text-mut">
                <Clamp text={devices.join(", ")}>{devices.join(", ")}</Clamp>
              </span>
            </>
          )}
          {!releaseRows && (
          <>
          <div className="mt-auto flex h-5 min-w-0 items-center gap-1.5 pt-1">
            {/* 값 앞에 선다 — 값을 읽기 전에 "지금 사면 출시 날 받는 값" 이라는 걸 먼저 알아야 한다 */}
            {/* 출시 당일이면 맨 앞(2026-11-19 사용자). 오늘인지는 브라우저가 정한다 — 캐시된 카드라 서버 판정은 자정을 넘겨 남는다(ui/release-today-mark) */}
            <ReleaseTodayMark releaseDate={best?.releaseDate} />
            {/* 사전예약은 먹색 알약(ui/preorder-mark 주석: 글자만으로는 안 띄었다) */}
            {showPreorder && <PreorderMark />}
            {/* 역대 최저가는 면 없는 작은 파란 글자로 값 바로 위에 선다(2026-11-16 사용자). 값 줄에 두면 넷 칸 폭에서 정가가 잘렸다 */}
            {showLow && <span className={CARD_TEXT_MARK}>{GAME_MESSAGES.historicLowLabel}</span>}
            {showSaleEnd && (
              <span className="ml-auto min-w-0">
                <SaleBadge variant="inline" discountName={null} discountEndsAt={best?.discountEndsAt} />
              </span>
            )}
            {variant === "release" && releaseLabel && <span className="ml-auto min-w-0 truncate text-[12.5px] text-dim">{releaseLabel}</span>}
          </div>

          {/* 값 줄 — 할인율, 값, 정가 한 줄(접지 않는다, 넘치면 정가만 줄어든다).
              **값을 모르면 값을 세우지 않는다**(2026-09-22 사용자 "금액이 없으면 '-' 이것도 보여주지마") — 줄 자리는 남는다 */}
          <div className="flex h-8 min-w-0 items-center gap-x-1.5">
            {best && best.currentPrice !== null && (
              <>
                {hasDiscount && <DiscountStamp pct={best.discountPct} />}
                <span className="shrink-0 text-[22px] font-extrabold tracking-[-0.03em] text-ink sm:text-[20px]">
                  {formatPrice(best.currentPrice, best.currency)}
                </span>
                {hasDiscount && best.listPrice !== null && (
                  <span className="min-w-0 truncate text-[13px] text-dim-2 line-through sm:text-[12.5px]">{formatPrice(best.listPrice, best.currency)}</span>
                )}
              </>
            )}
          </div>
          </>
          )}
        </div>
      </div>
    </GameCardTip>
  );
}
