// 뉴스 목록 — 썸네일 + 제목 + 출처, 시각, 외부 링크 새 창. 본문은 저장하지 않으므로 링크만 제공(§10 저작권)
//
// **줄 전체가 누르는 자리다**(2026-09-21). 전에는 제목 글자에만 링크가 걸려 있어서, 줄에 hover 배경이
// 깔리는데(ROW 의 row-hover) 정작 썸네일이나 여백을 누르면 아무 일도 없었다 — 눌리는 것처럼 보이고
// 안 눌리는 자리가 줄마다 대부분이었다.
//
// 줄을 통째로 <a> 로 감싸지 않은 이유: 줄 안에 게임 상세로 가는 링크가 또 있다(showGame).
// 링크 안에 링크를 넣으면 브라우저가 상자를 밖으로 끌어내 서버 HTML 과 어긋나고, 낭독기에서도
// 무엇을 누르는지 말할 수 없게 된다.
//
// 그래서 제목 <a> 의 ::after 를 줄 전체에 덮는다(stretched link). 덮개는 그 <a> 의 일부라
// 어디를 눌러도 같은 링크가 열리고, hover 도 같이 걸려 제목 색이 따라 바뀐다.
// 덮개 위로 다시 올려야 하는 것이 둘 있다.
//   1) 게임 링크 — 덮개 밑에 깔리면 영영 못 누른다.
//   2) 잘린 제목(Clamp) — 덮개가 포인터를 먼저 먹으면 말풍선이 안 뜬다. 제목은 두 줄에서 잘리는
//      일이 잦아 말풍선이 전문을 읽는 유일한 방법이다. 이 span 은 제목 <a> 의 자식이라
//      위로 올려도 누르면 그대로 기사로 간다.
import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import type { NewsDto } from "@/server/services/games";
import { Clamp } from "@/components/ui/tooltip";
import { FadeImage } from "@/components/ui/fade-image";
import { newsThumbnailSrc } from "@/lib/news/thumbnail";
import { ImageFallback } from "@/components/ui/image-fallback";
import { ROW, ROWS } from "@/components/ui/page";
import { cn } from "@/lib/cn";
import { NEWS_MESSAGES } from "@/lib/news/messages";
import { Bone, repeat } from "@/components/ui/skeleton";
import { TextBone } from "@/components/skeleton-parts";

/**
 * @param fallbackImage 기사 썸네일을 못 쓸 때 대신 그릴 이미지. 게임 상세는 그 게임의 대표 이미지를 넘긴다 —
 *   목록 화면은 기사마다 연결 게임(n.game.coverUrl)이 따로라 이 값 없이 기사 쪽 값을 쓴다
 */
export function NewsList({ items, showGame = false, fallbackImage = null }: { items: NewsDto[]; showGame?: boolean; fallbackImage?: string | null }) {
  if (items.length === 0) {
    return <p className="py-3 text-[13px] text-dim">관련 뉴스가 아직 없습니다.</p>;
  }
  return (
    // 판이 없어진 화면에서 목록의 머리를 긋는 건 .rows 첫 줄의 진한 헤어라인이다(ui/page 의 ROWS)
    <ul className={ROWS}>
      {items.map((n) => {
        // 주소는 서명해 우리 출처로 바꾼다 — 핫링크를 막는 매체가 있어 브라우저가 직접 받으면 403 이다.
        // 우리 쪽에서도 안 열리는 호스트면 null 이 와서 아예 요청하지 않는다(lib/news/thumbnail)
        // 썸네일을 쓸 수 없으면(없음, 우리 쪽에서 안 열리는 호스트) 연결된 게임의 대표 이미지를 그린다.
        // 2026-12-04: 루리웹 이미지는 서버도 브라우저도 받을 수 없다(lib/news/thumbnail). 게임 이미지는 우리 카탈로그 것이라 막힐 일이 없다
        const own = n.thumbnailUrl ? newsThumbnailSrc(n.thumbnailUrl) : null;
        const thumbnail = own ?? n.game?.coverUrl ?? fallbackImage;
        return (
          <li key={n.id} className={cn(ROW, "relative flex gap-3 py-[13px]")}>
            <div className="relative h-12 w-[72px] shrink-0 overflow-hidden rounded-[7px] bg-surface-3">
              {/* 뉴스 썸네일은 외부 도메인이 불특정이라 next/image 최적화 대상에서 제외한다(unoptimized).
                  주소가 없을 때와 죽은 주소일 때 둘 다 브랜드 면으로 받는다 — 뉴스는 원문이 사라지면
                  썸네일부터 404 가 되는 자리라 엑박이 제일 잘 난다. */}
              {thumbnail ? (
                <FadeImage
                  src={thumbnail}
                  alt=""
                  fill
                  sizes="72px"
                  unoptimized
                  loading="lazy"
                  className="object-cover"
                  fallback={<ImageFallback label="" />}
                />
              ) : (
                <ImageFallback label="" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <a
                href={n.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-[13px] font-semibold leading-[1.5] text-ink transition-colors duration-base after:absolute after:inset-0 after:content-[''] hover:text-acc"
              >
                <Clamp lines={2} className="relative z-10">
                  {n.titleKo ?? n.title}
                </Clamp>
                <span className="sr-only"> (새 창에서 열림)</span>
              </a>
              {/* 번역 제목을 세웠으면 그 자리에 원문 제목을 둔다 — 요약도 영문이라 번역 밑에 영문 두 줄이 붙으면 읽을 것이 늘기만 한다 */}
              {n.titleKo ? (
                <Clamp lines={1} className="relative z-10 mt-0.5 text-[12.5px] leading-[1.5] text-mut">
                  {n.title}
                </Clamp>
              ) : null}
              {/* 요약 한 줄(목업). 잘리면 Clamp 말풍선이 전문을 보여 준다 — 덮개 위로 올리는 이유는 제목 Clamp 와 같다 */}
              {!n.titleKo && n.summary && (
                <Clamp lines={1} className="relative z-10 mt-0.5 text-[12.5px] leading-[1.5] text-mut">
                  {n.summary}
                </Clamp>
              )}
              {/* 출처 줄은 12px — 11.5px 는 휴대폰에서 읽기 버거웠다(2026-11-20 점검). 라운지 뉴스 블록 메타 줄(news-blocks/lists)과 같은 크기 */}
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12px] text-dim">
                <span>{n.sourceName}</span>
                <span aria-hidden>|</span>
                <time dateTime={n.publishedAt}>{formatDateTime(n.publishedAt)}</time>
                {n.titleKo && (
                  <>
                    <span aria-hidden>|</span>
                    <span>{NEWS_MESSAGES.machineTranslated}</span>
                  </>
                )}
                {showGame && n.game && (
                  <>
                    <span aria-hidden>|</span>
                    <Link href={`/games/${n.game.slug}`} className="relative z-10 text-acc hover:underline">
                      {n.game.title}
                    </Link>
                  </>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** 기사 제목 글자 — 위 NewsList 의 제목 링크와 같은 크기, 같은 줄 간격 */
const NEWS_TITLE_TEXT = "text-[13px] font-semibold leading-[1.5]";
/** 제목 막대 폭 — 줄마다 조금씩 달라야 실제 목록처럼 읽힌다(모두 같으면 판박이 줄무늬가 된다) */
const NEWS_TITLE_W = ["w-[64%]", "w-[52%]", "w-[70%]", "w-[58%]", "w-[46%]", "w-[66%]"] as const;
/** 요약 줄 막대 폭 — 제목보다 짧게 */
const NEWS_SUMMARY_W = ["w-[40%]", "w-[48%]", "w-[34%]", "w-[44%]", "w-[38%]", "w-[50%]"] as const;

/**
 * 다시 조회 중 NewsList 자리(ui/nav-pending 의 PendingRegion)와 뉴스 화면 첫 진입(news/loading). 실물과 같은 줄 틀(ROWS, ROW, py-[13px], 72x48 썸네일 7px 모서리)에
 * 제목 막대, 그보다 짧은 요약 막대, 짧은 출처 막대를 세운다 — 글자 줄마다 긴 막대를 깔면 로딩바처럼 보였다(2026-12-17 사용자).
 * 줄 상자는 실물과 같은 글자 클래스로 세운다(skeleton-parts 의 TextBone) — 막대 높이를 픽셀로 적었더니 1280 에서 줄마다 13px 짧았다(rem 이 폭마다 다르다).
 * 좁은 화면은 글자 칸이 좁아 실물 제목이 대개 두 줄로 꺾인다(2026-12-17 390 실측) — 제목 둘째 줄을 그 폭에만 세운다
 */
export function NewsListSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <ul aria-hidden className={ROWS}>
      {repeat(rows, (i) => (
        <li key={i} className={cn(ROW, "relative flex gap-3 py-[13px]")}>
          <Bone className="h-12 w-[72px] shrink-0 rounded-[7px]" />
          <div className="min-w-0 flex-1">
            <TextBone text={NEWS_TITLE_TEXT} bone={cn("h-3", NEWS_TITLE_W[i % NEWS_TITLE_W.length])} />
            <TextBone text={NEWS_TITLE_TEXT} bone="h-3 w-2/5" className="sm:hidden" />
            {/* 요약(또는 원문 제목) 한 줄 — 실물에 늘 서는 줄이라 빼면 줄 높이가 달라진다. 제목보다 짧게 두어 긴 막대로 읽히지 않게 */}
            <TextBone text="mt-0.5 text-[12.5px] leading-[1.5]" bone={cn("h-2.5", NEWS_SUMMARY_W[i % NEWS_SUMMARY_W.length])} />
            <TextBone text="mt-1 text-[12px]" bone="h-2.5 w-28" />
          </div>
        </li>
      ))}
    </ul>
  );
}
