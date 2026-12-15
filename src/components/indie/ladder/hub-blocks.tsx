// 인디게임 허브의 작은 덩어리들(2026-11-30 기획안 v0.3 화면 6) — 현황 숫자 칸, 도전 중 줄, 새로 올라온 게임 줄.
// 서버 컴포넌트다. 모양은 라운지 홈의 흰 판(NEWS_BOX)과 명예의 전당 줄(fame-rows)을 따른다 — 같은 화면군에서 판이 달라 보이지 않게.
// 파랑은 누르는 것과 문턱 막대에만 쓴다. 초록, 누런색은 쓰지 않는다(사용자 "초록 배지 금지", "누런색 금지").
import Link from "next/link";
import { FadeImage } from "@/components/ui/fade-image";
import { IndieStageBadge } from "@/components/indie/stage-badge";
import { HOF_MIN_LIKES } from "@/lib/indie/fame";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indieDetailHref } from "@/lib/indie/query";
import { stagger } from "@/lib/motion";
import type { IndieCardDto } from "@/lib/indie/dto";
import type { ChallengerIndie } from "@/server/services/indie";

/** 현황 숫자 칸 하나. 누르면 그 단계 화면으로 간다(기획안 "눌러서 해당 하위 메뉴로 이동") */
export function HubStatTile({ label, value, unit, note, href, i }: { label: string; value: string; unit?: string; note: string; href: string; i: number }) {
  return (
    // 칸 사이는 판 하나 안의 가는 세로줄이다(hub 화면의 HubStats). 이름표는 진하게, 숫자는 크게, 단위와 풀이는 작게 — 한 칸에서 읽는 차례대로
    <li className="enter-item min-w-0" style={stagger(i)}>
      <Link href={href} className="press flex h-full min-w-0 flex-col gap-1.5 px-4 py-4 transition-colors hover:bg-surface-2 sm:px-5">
        <span className="text-[13px] font-bold text-ink-2">{label}</span>
        <span className="flex items-baseline gap-0.5 text-ink">
          <b className="text-[26px] font-black leading-none tracking-[-0.03em] tabular-nums">{value}</b>
          {unit && <span className="text-[14px] font-bold text-mut">{unit}</span>}
        </span>
        <span className="text-[12.5px] leading-[1.5] text-mut">{note}</span>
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
                {/* 목업 "개발자 | 찜 3/5 | 문턱까지 2개". 좁은 폭은 개발자 이름만(오른쪽 막대가 같은 말) */}
                <span className="truncate text-[12px] text-dim">
                  {card.developerName}
                  <span className="max-sm:hidden">{` | ${M.challengeLikes(monthLikes)} | ${M.challengeLeft(HOF_MIN_LIKES - monthLikes)}`}</span>
                </span>
              </span>
              <span className="flex w-[92px] shrink-0 flex-col items-end gap-1.5">
                <span className="text-[12px] font-semibold tabular-nums text-ink-2">{M.challengePct(pct)}</span>
                <span className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={HOF_MIN_LIKES} aria-valuenow={monthLikes} aria-label={M.challengeLikes(monthLikes)}>
                  <span className="block h-full rounded-full bg-ink-2" style={{ width: `${pct}%` }} />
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
export function daysSince(iso: string, now: number): number {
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

/**
 * 이번 달 명예의 전당 한 줄(목업 06 "1 빛의 조각 / 등불 공방 / 점수 64 / ▲ 2"). 명예의 전당 화면의 줄(fame-rows)보다 가볍다 —
 * 허브는 요약이라 장르, 플랫폼, 조회는 걷고 지난달 대비 계단 변화만 단다. ▲▼ 는 목업과 라운지 홈 증감 표기 그대로다(사용자가 고른 기호)
 */
export function HubFameRow({ rank, card, score, prevRank, href, i }: { rank: number; card: IndieCardDto; score: number; prevRank: number | undefined; href: string; i: number }) {
  const move = prevRank === undefined ? null : prevRank - rank;
  return (
    <li className="enter-item" style={stagger(i)}>
      <Link href={href} className={ROW}>
        <span className="w-6 shrink-0 text-center text-[18px] font-black tabular-nums text-ink">{rank}</span>
        <Thumb card={card} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[14.5px] font-bold text-ink">{card.title}</span>
          <span className="truncate text-[12px] text-dim">{card.developerName}</span>
        </span>
        <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-ink-2">{M.fameScore(score)}</span>
        <span className="w-10 shrink-0 text-right text-[12px] font-bold tabular-nums">
          {move === null ? (
            <span className="text-ink-2">{M.rankNew}</span>
          ) : move === 0 ? (
            <span className="text-dim">-</span>
          ) : (
            <span className={move > 0 ? "text-danger" : "text-acc"}>
              <span aria-hidden>{`${move > 0 ? "▲" : "▼"} ${Math.abs(move)}`}</span>
              <span className="sr-only">{move > 0 ? M.rankUp(move) : M.rankDown(-move)}</span>
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
