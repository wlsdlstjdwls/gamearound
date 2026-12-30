// 출시 예정 화면 맨 위의 기대작 영역("1월의 기대작") — 인기 1위를 왼쪽에 크게, 나머지를 오른쪽 가로 줄로 세운다(2026-12-30 사용자가 고른 시안 P4).
//
// 아래 날짜순 카드(GameCard)와 일부러 다른 모양이다. 처음엔 같은 카드 넷에 제목만 얹었더니 목록 전체의 제목처럼 읽혔고("이름만 있고 없는데?"),
// 연한 회색 판으로 묶어도 "눈에 안 띈다" 였다. 판이나 색을 더하는 대신 크기와 배치를 달리해 영역을 가른다.
// 서버 컴포넌트다. 남은 날만 브라우저가 센다(ui/release-left).
import Link from "next/link";
import { largeCoverSrc } from "@/lib/cover-src";
import { CoverImage, DiscountStamp } from "@/components/game-card";
import { SectionHead } from "@/components/ui/page";
import { ReleaseLeft } from "@/components/ui/release-left";
import { Clamp } from "@/components/ui/tooltip";
import { WishHeart } from "@/components/wish-heart";
import { formatPrice } from "@/lib/currency";
import { formatReleaseDay, kstDateKey } from "@/lib/format";
import { PREORDER_LABEL, UPCOMING_MESSAGES as M } from "@/lib/games/messages";
import { isPreorder } from "@/lib/games/preorder";
import { stagger } from "@/lib/motion";
import { DEVICE_LABEL, devicesOf } from "@/lib/platform";
import type { GameSummary, UpcomingEntry } from "@/server/services/games";

const titleOf = (g: GameSummary) => g.titleKo ?? g.titleEn;
const devicesOfGame = (g: GameSummary) => devicesOf(g.platforms ?? []).map((d) => DEVICE_LABEL[d]).join(", ");
/** 카드 전체를 덮는 제목 링크(GameCard 와 같은 방식). 하트만 z-10 으로 그 위에 뜬다 */
const COVER_LINK =
  "min-w-0 flex-1 outline-none after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:after:ring-2 focus-visible:after:ring-ink focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-bg";
const PANEL = "card-panel group relative overflow-hidden !rounded-[var(--radius-card)]";

/**
 * 글자 묶음 — 큰 카드와 가로 줄이 같은 네 줄을 쓴다. 줄 짜임은 목록 카드(GameCard 의 출시 갈래)와 같다:
 * 제목과 하트 / 장르 / 남은 날, 날짜, 오른쪽에 값 / 기기.
 * 처음엔 장르와 기기를 한 줄에 "|" 로 잇고 값을 줄 밖 오른쪽 기둥에 세웠더니 기기가 잘리고 하트가 줄 가운데에 떴다
 * (2026-12-30 사용자 "하트 위치가 다 이상하네", "장르랑 기기도 한 줄에 나오고"). 하트는 늘 제목 줄의 오른쪽 끝이다
 */
function PickBody({ entry, today, big = false }: { entry: UpcomingEntry; today: string; big?: boolean }) {
  const g = entry.game;
  const day = entry.releaseDate.slice(0, 10);
  const b = g.best;
  const priced = b !== null && b.currentPrice !== null && b.currentPrice > 0;
  const pre = priced && isPreorder({ releaseDate: entry.releaseDate, currentPrice: b.currentPrice });
  const sale = priced && Boolean(b.discountPct && b.discountPct > 0);
  return (
    <div className={`flex min-w-0 flex-1 flex-col ${big ? "gap-1.5" : "gap-1"}`}>
      <div className="flex min-w-0 items-center gap-1">
        <Link href={`/games/${g.slug}`} className={COVER_LINK}>
          <Clamp className={`${big ? "text-[18px] font-bold tracking-[-0.02em]" : "text-[15px] font-semibold tracking-[-0.015em]"} text-ink transition-colors duration-fast group-hover:text-acc`}>{titleOf(g)}</Clamp>
        </Link>
        <WishHeart slug={g.slug} title={titleOf(g)} size="bare" className="relative z-10 -my-1 -mr-1 shrink-0" />
      </div>
      <span className="flex h-5 min-w-0 items-center text-[12.5px] text-dim">
        <Clamp>{(g.genres ?? []).join(", ")}</Clamp>
      </span>
      {/* 자리가 모자라면(휴대폰 폭의 가로 줄) 값이 잘리지 않고 다음 줄로 내려간다 */}
      <div className="flex min-w-0 flex-wrap items-end gap-x-2 gap-y-0.5">
        <span className="flex shrink-0 items-baseline gap-2">
          <ReleaseLeft day={day} serverToday={today} className={`${big ? "text-[22px]" : "text-[17px]"} font-extrabold tracking-[-0.03em] text-ink tabular-nums`} />
          <span className="text-[12.5px] text-dim">{formatReleaseDay(day)}</span>
        </span>
        {priced && (
          <span className="flex shrink-0 items-center gap-x-1.5 pb-0.5 sm:ml-auto">
            {pre && <span className="shrink-0 text-[12px] font-bold text-ok">{PREORDER_LABEL}</span>}
            {sale && <DiscountStamp pct={b.discountPct} size="sm" />}
            <span className={`shrink-0 ${big ? "text-[15px]" : "text-[14px]"} font-bold tracking-[-0.02em] text-ink`}>{formatPrice(b.currentPrice ?? 0, b.currency)}</span>
          </span>
        )}
      </div>
      <span className="flex h-5 min-w-0 items-center text-[12.5px] text-mut">
        <Clamp>{devicesOfGame(g)}</Clamp>
      </span>
    </div>
  );
}

function BigPick({ entry, today }: { entry: UpcomingEntry; today: string }) {
  const g = entry.game;
  return (
    <div className={`${PANEL} flex h-full flex-col`}>
      <span className="relative block aspect-[460/215] w-full overflow-hidden bg-surface-3">
        <span className="absolute inset-0 block">
          {/* 폭이 600px 을 넘는 자리라 PlayStation 그림은 큰 판을 받는다(스팀은 srcset 이 두 배 판을 고른다) */}
          <CoverImage src={largeCoverSrc(g.coverUrl)} alt={`${titleOf(g)} 커버`} sizes="(max-width: 1024px) 100vw, 50vw" />
        </span>
      </span>
      <div className="flex min-w-0 flex-1 items-center p-4">
        <PickBody entry={entry} today={today} big />
      </div>
    </div>
  );
}

function SidePick({ entry, today }: { entry: UpcomingEntry; today: string }) {
  const g = entry.game;
  return (
    <div className={`${PANEL} flex min-w-0 flex-1 items-center gap-3.5 p-2.5 pr-3.5`}>
      <span className="relative block aspect-[460/215] w-[124px] shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-surface-3 sm:w-[200px]">
        <span className="absolute inset-0 block">
          <CoverImage src={g.coverUrl} alt={`${titleOf(g)} 커버`} sizes="200px" />
        </span>
      </span>
      <PickBody entry={entry} today={today} />
    </div>
  );
}

/** picks 는 인기 순번 순(services/games/upcoming 의 picksCte). monthKey 는 "2027-01" — 제목의 달 이름이 된다 */
export function UpcomingPicks({ picks, monthKey }: { picks: UpcomingEntry[]; monthKey: string }) {
  const [first, ...others] = picks;
  if (!first) return null;
  const today = kstDateKey(new Date());
  return (
    // 기대작은 연한 판 위에 선다 — 순서를 기대작, 막대, 목록으로 바꾼 뒤에도 "영역 구분이 잘 안 된다"(2026-12-30 사용자).
    // 판 안의 카드는 흰 면이라 판 색과 갈리고, 판이 끝나는 자리가 곧 경계다. 색 띠가 아니라 면 전체다
    <section aria-labelledby="upcoming-picks-heading" className="flex flex-col gap-3.5 rounded-[var(--radius-sm)] bg-surface-3/60 p-4 sm:p-5">
      <SectionHead id="upcoming-picks-heading" as="h2" size="sub" title={M.picksTitle(monthKey)} />
      {/* 하나뿐이면 큰 카드가 폭을 다 쓰지 않게 두 칸 격자를 그대로 둔다(오른쪽은 빈다) — 폭을 다 채우면 커버가 화면 절반을 덮는다 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="enter-item" style={stagger(0)}>
          <BigPick entry={first} today={today} />
        </div>
        {others.length > 0 && (
          <ul className="flex flex-col gap-3">
            {others.map((e, i) => (
              <li key={e.game.slug} className="enter-item flex flex-1" style={stagger(i + 1)}>
                <SidePick entry={e} today={today} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
