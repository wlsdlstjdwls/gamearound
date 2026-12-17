"use client";
// 찜 목록 화면의 "최근 본" 탭 내용(2026-12-17 시안 5번 C안). 이 브라우저에 적어 둔 최근 본 게임, 인디 게임을 본 순서대로 세운다.
// 카드는 찜 카드와 같은 판(흰 면, 둥근 표지, 카드 전체가 상세로 가는 링크)이다. 값은 적어 두지 않았다 — 낡은 값을 보여 주느니 상세에서 본다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { ClockIcon } from "@/components/ui/icons";
import { FadeImage } from "@/components/ui/fade-image";
import { ImageFallback } from "@/components/ui/image-fallback";
import { Spinner } from "@/components/ui/loader";
import { SectionHead } from "@/components/ui/page";
import { Clamp } from "@/components/ui/tooltip";
import { useRecentViewed } from "@/components/recent-viewed/store";
import { formatAgo } from "@/lib/format";
import { stagger } from "@/lib/motion";
import { RECENT_VIEWED_MESSAGES as M, type RecentViewed } from "@/lib/recent-viewed";
import { gamePath, indiePath, ROUTES } from "@/lib/routes";

const hrefOf = (it: RecentViewed) => (it.kind === "indie" ? indiePath(it.slug) : gamePath(it.slug));

/** "3시간 전" 의 기준 시각. 렌더 안에서 Date.now() 를 부르지 않는다(순수 렌더) — 탭을 연 때 한 번 잡는다 */
function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저에서만 아는 지금 시각을 한 번 잡는다
  useEffect(() => setNow(Date.now()), []);
  return now;
}

export function RecentViewedList() {
  const { items, ready, remove, clear } = useRecentViewed();
  const now = useNow();

  if (!ready) {
    return (
      <div role="status" className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-[13px] text-mut">
        <Spinner />
        불러오는 중입니다.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <SectionHead title={M.section} note={items.length > 0 ? `${items.length}개` : undefined} size="sub" />
        {items.length > 0 && (
          <button type="button" onClick={clear} className="press relative shrink-0 text-[13px] text-mut underline underline-offset-4 after:absolute after:-inset-2.5 after:content-[''] hover:text-ink">
            {M.clear}
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyState icon={<ClockIcon size={22} />} title={M.emptyTitle} description={M.emptyBody} action={{ href: ROUTES.game, label: M.emptyAction }} />
      ) : (
        <>
          {/* 찜 카드와 같은 격자 — 좁은 화면은 표지 왼쪽 가로 카드, 넓으면 표지 위 세로 카드 */}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] sm:gap-5">
            {items.map((it, i) => (
              <li
                key={`${it.kind}:${it.slug}`}
                className="enter-item lift group relative flex gap-3 overflow-hidden rounded-[var(--radius-panel)] bg-surface p-2 shadow-[var(--elev-card)] transition-shadow duration-base hover:shadow-[var(--elev-card-hover)] sm:flex-col sm:gap-1 sm:p-2.5"
                style={stagger(i)}
              >
                <span className="relative block min-h-[72px] w-[108px] shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-surface-3 shadow-hair sm:w-auto">
                  {it.coverUrl ? (
                    <FadeImage
                      src={it.coverUrl}
                      alt=""
                      width={460}
                      height={215}
                      unoptimized
                      className="absolute inset-0 h-full w-full object-cover sm:static sm:aspect-[460/215] sm:h-auto"
                      fallback={<ImageFallback label="" className="absolute inset-0 h-full w-full sm:static sm:aspect-[460/215] sm:h-auto" />}
                    />
                  ) : (
                    <ImageFallback label="" className="absolute inset-0 h-full w-full sm:static sm:aspect-[460/215] sm:h-auto" />
                  )}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1 pr-1 sm:px-1.5 sm:pb-1 sm:pt-2">
                  <div className="flex items-start justify-between gap-2">
                    {/* 제목 링크의 덧면을 카드 전체로 펼친다 — 카드 어디를 눌러도 상세로 간다(찜 카드와 같은 방식) */}
                    <Link href={hrefOf(it)} className="min-w-0 text-[14.5px] font-extrabold tracking-[-0.025em] text-ink underline-offset-4 after:absolute after:inset-0 after:content-[''] group-hover:underline">
                      <Clamp>{it.title}</Clamp>
                    </Link>
                    <button
                      type="button"
                      aria-label={M.remove(it.title)}
                      onClick={() => remove(it)}
                      className="press relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[12px] text-dim transition-colors after:absolute after:-inset-2.5 after:content-[''] hover:bg-surface-2 hover:text-ink"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="flex items-center gap-1.5 text-[12px] text-dim">
                    {it.kind === "indie" && <span className="rounded-[4px] bg-surface-2 px-1.5 py-px text-[11px] font-semibold text-ink-2">{M.indieBadge}</span>}
                    {now !== null && formatAgo(new Date(it.at), now)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[12.5px] text-dim">{M.note}</p>
        </>
      )}
    </div>
  );
}
