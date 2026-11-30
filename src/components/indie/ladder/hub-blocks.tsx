// 인디게임 허브의 작은 덩어리들(2026-11-30 기획안 v0.3 화면 6) — 현황 숫자 칸, 도전 중 줄, 새로 올라온 게임 줄.
// 서버 컴포넌트다. 모양은 라운지 홈의 흰 판(NEWS_BOX)과 명예의 전당 줄(fame-rows)을 따른다 — 같은 화면군에서 판이 달라 보이지 않게.
// 파랑은 누르는 것과 문턱 막대에만 쓴다. 초록, 누런색은 쓰지 않는다(사용자 "초록 배지 금지", "누런색 금지").
import Link from "next/link";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { FadeImage } from "@/components/ui/fade-image";
import { IndieStageBadge } from "@/components/indie/stage-badge";
import { cn } from "@/lib/cn";
import { HOF_MIN_LIKES } from "@/lib/indie/fame";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indieDetailHref } from "@/lib/indie/query";
import { stagger } from "@/lib/motion";
import type { IndieCardDto } from "@/lib/indie/dto";
import type { ChallengerIndie } from "@/server/services/indie";

/** 현황 숫자 칸 하나. 누르면 그 단계 화면으로 간다(기획안 "눌러서 해당 하위 메뉴로 이동") */
export function HubStatTile({ label, value, note, href, i }: { label: string; value: string; note: string; href: string; i: number }) {
  return (
    <li className="enter-item" style={stagger(i)}>
      <Link href={href} className={cn(NEWS_BOX, "press flex h-full flex-col gap-1 px-4 py-3.5 transition-colors hover:bg-surface-2")}>
        <span className="text-[12.5px] text-mut">{label}</span>
        <span className="text-[22px] font-black leading-tight tracking-[-0.03em] tabular-nums text-ink sm:text-[24px]">{value}</span>
        <span className="text-[12px] text-dim">{note}</span>
      </Link>
    </li>
  );
}

function Thumb({ card }: { card: IndieCardDto }) {
  return (
    <span className="relative block aspect-[460/215] w-[88px] shrink-0 overflow-hidden rounded-[var(--radius-cover)] bg-surface-3">
      <FadeImage src={card.cover.url} alt="" fill sizes="88px" className="object-cover" />
    </span>
  );
}

const ROW = "press flex min-w-0 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2 sm:px-5";

/** 명예의 전당 도전 중 한 줄 — 찜 문턱까지 채운 막대 */
export function ChallengerRows({ items }: { items: ChallengerIndie[] }) {
  return (
    <ul className="divide-y divide-line-soft">
      {items.map(({ card, monthLikes }, i) => {
        const pct = Math.min(Math.round((monthLikes / HOF_MIN_LIKES) * 100), 100);
        return (
          <li key={card.slug} className="enter-item" style={stagger(i)}>
            <Link href={indieDetailHref(card.slug)} className={ROW}>
              <Thumb card={card} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-[14.5px] font-bold text-ink">{card.title}</span>
                {/* 남은 찜 수는 넓은 화면에서만 — 오른쪽 "찜 3 / 5" 막대가 같은 말을 해서 좁은 폭에서는 개발자 이름이 잘리지 않게 뺀다 */}
                <span className="truncate text-[12px] text-dim">
                  {card.developerName}
                  <span className="max-sm:hidden">{` | ${M.challengeLeft(HOF_MIN_LIKES - monthLikes)}`}</span>
                </span>
              </span>
              <span className="flex w-[92px] shrink-0 flex-col items-end gap-1.5">
                <span className="text-[12px] font-semibold tabular-nums text-ink-2">{M.challengeLikes(monthLikes)}</span>
                <span className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={HOF_MIN_LIKES} aria-valuenow={monthLikes} aria-label={M.challengeLikes(monthLikes)}>
                  <span className="block h-full rounded-full bg-acc" style={{ width: `${pct}%` }} />
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** 승인된 날로부터 지난 날 — 화면이 그리는 시각 기준 */
function daysSince(iso: string, now: number): number {
  return Math.floor((now - new Date(iso).getTime()) / 86_400_000);
}

/** 새로 올라온 인디 게임 한 줄 — 개발 단계 딱지와 며칠 전 공개인지 */
export function RecentRows({ items, now }: { items: IndieCardDto[]; now: number }) {
  return (
    <ul className="divide-y divide-line-soft">
      {items.map((card, i) => (
        <li key={card.slug} className="enter-item" style={stagger(i)}>
          <Link href={indieDetailHref(card.slug)} className={ROW}>
            <Thumb card={card} />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate text-[14.5px] font-bold text-ink">{card.title}</span>
              <span className="truncate text-[12px] text-dim">{card.developerName}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1.5">
              <IndieStageBadge stage={card.stage} />
              <span className="text-[12px] tabular-nums text-dim">{M.daysAgo(daysSince(card.registeredAt, now))}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
