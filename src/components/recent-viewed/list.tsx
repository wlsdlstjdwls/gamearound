"use client";
// 찜 목록 화면의 "최근 본 게임" 탭 내용(2026-12-17 시안 5번 C안). 계정에 쌓인 최근 본 게임, 인디 게임을 본 순서대로 세운다(서버가 준 items).
// 2026-12-17 사용자 "로그인한 회원은 기기 아니고 계정에 속하게": 손님일 때 이 브라우저에 쌓인 목록이 있으면 처음 열 때 계정으로 옮기고 비운다.
// 카드는 찜 카드와 같은 판(흰 면, 둥근 표지, 카드 전체가 상세로 가는 링크)이다. 값은 적지 않는다 — 낡은 값을 보여 주느니 상세에서 본다.
// 지우기, 전체 지우기는 누른 순간 사라지고 실패하면 되돌린다(규약 6).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { ClockIcon } from "@/components/ui/icons";
import { FadeImage } from "@/components/ui/fade-image";
import { ImageFallback } from "@/components/ui/image-fallback";
import { SectionHead } from "@/components/ui/page";
import { Bone, repeat } from "@/components/ui/skeleton";
import { Clamp } from "@/components/ui/tooltip";
import { guestRecentViewed } from "@/components/recent-viewed/store";
import { useToast } from "@/components/ui/toast";
import { clearViewsAction, mergeViewsAction, removeViewAction } from "@/app/(user)/wishlist/recent-actions";
import { cn } from "@/lib/cn";
import { formatAgo } from "@/lib/format";
import { stagger } from "@/lib/motion";
import { RECENT_VIEWED_MESSAGES as M, type RecentViewed } from "@/lib/recent-viewed";
import { gamePath, indiePath, ROUTES } from "@/lib/routes";

// 격자, 카드 판, 표지, 글 칸 — 실물과 스켈레톤(RecentViewedListSkeleton)이 같은 값을 써야 결과가 와도 칸이 밀리지 않는다.
// 찜 카드와 같은 판이다 — 좁은 화면은 표지 왼쪽 가로 카드, 넓으면 표지 위 세로 카드
const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] sm:gap-5";
const CARD = "relative flex gap-3 overflow-hidden rounded-[var(--radius-panel)] bg-surface p-2 shadow-[var(--elev-card)] sm:flex-col sm:gap-1 sm:p-2.5";
const COVER = "relative block min-h-[72px] w-[108px] shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-surface-3 shadow-hair sm:w-auto";
const BODY = "flex min-w-0 flex-1 flex-col gap-1.5 py-1 pr-1 sm:px-1.5 sm:pb-1 sm:pt-2";
// 스켈레톤 카드 수 — 넓은 화면 한 줄(4~5장)과 다음 줄 일부. 한 화면을 채울 만큼만 둔다(ui/skeleton 의 repeat 주석)
const SKELETON_CARDS = 8;

const hrefOf = (it: RecentViewed) => (it.kind === "indie" ? indiePath(it.slug) : gamePath(it.slug));

/** "3시간 전" 의 기준 시각. 렌더 안에서 Date.now() 를 부르지 않는다(순수 렌더) — 탭을 연 때 한 번 잡는다 */
function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저에서만 아는 지금 시각을 한 번 잡는다
  useEffect(() => setNow(Date.now()), []);
  return now;
}

/** 손님일 때 쌓인 브라우저 목록을 계정으로 한 번 옮긴다. 옮기면 브라우저 목록을 비우고 화면을 다시 받는다 */
function useMergeGuestList() {
  const guest = guestRecentViewed.useList();
  const router = useRouter();
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current || guest.length === 0) return;
    sent.current = true;
    void mergeViewsAction(guest.map(({ kind, slug, at }) => ({ kind, slug, at }))).then((r) => {
      if (!r.ok) return;
      guestRecentViewed.clear();
      router.refresh();
    });
  }, [guest, router]);
}

export function RecentViewedList({ items: initial }: { items: RecentViewed[] }) {
  const now = useNow();
  const toast = useToast();
  const [items, setItems] = useState(initial);
  // 서버가 새 목록을 주면(옮겨 담은 뒤 refresh) 그것을 따른다 — 렌더 중 비교로 맞춘다(effect 로 맞추면 한 번 옛 목록이 그려진다)
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setItems(initial);
  }
  useMergeGuestList();

  const remove = (it: RecentViewed) => {
    const before = items;
    setItems(before.filter((x) => !(x.kind === it.kind && x.slug === it.slug)));
    void removeViewAction({ kind: it.kind, slug: it.slug }).then((r) => {
      if (r.ok) return;
      setItems(before);
      toast(r.error);
    });
  };
  const clear = () => {
    const before = items;
    setItems([]);
    void clearViewsAction().then((r) => {
      if (r.ok) return;
      setItems(before);
      toast(r.error);
    });
  };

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
          <ul className={GRID}>
            {items.map((it, i) => (
              <li
                key={`${it.kind}:${it.slug}`}
                className={cn(CARD, "enter-item lift group transition-shadow duration-base hover:shadow-[var(--elev-card-hover)]")}
                style={stagger(i)}
              >
                <span className={COVER}>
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
                <div className={BODY}>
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
        </>
      )}
    </div>
  );
}

/**
 * 최근 본 게임 탭의 스켈레톤 — 다시 조회 중 탭 자리(ui/nav-pending 의 PendingRegion)에 선다.
 * 칸 머리(제목, 개수 | 오른쪽 전체 지우기)와 같은 격자의 카드(표지, 제목 줄 + 지우기 단추, 본 때 줄)를 실물 순서대로 둔다.
 * 줄마다 긴 막대를 세우지 않는다 — 로딩바처럼 읽혔다(2026-12-17 사용자)
 */
export function RecentViewedListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <SectionHead title={M.section} note={<Bone className="h-[13px] w-6" />} size="sub" />
        <Bone className="mb-[3px] h-[13px] w-14" />
      </div>
      <ul className={GRID}>
        {repeat(SKELETON_CARDS, (i) => (
          <li key={i} className={CARD}>
            <Bone className="min-h-[72px] w-[108px] shrink-0 rounded-[var(--radius-md)] sm:aspect-[460/215] sm:w-auto" />
            <div className={BODY}>
              <div className="flex items-start justify-between gap-2">
                <Bone className="my-[2px] h-4 w-[64%]" />
                <Bone className="m-1 size-4" />
              </div>
              <Bone className="my-[2px] h-3 w-14" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
