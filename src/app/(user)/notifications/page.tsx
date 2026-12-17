// /notifications — 알림함 전체(2026-10-30). 머리 종 팝오버는 최근 20건만 펴서, 그보다 오래된 알림은 읽을 자리가 없었다.
//
// 편 쪽의 안 읽은 알림은 응답을 보낸 뒤 읽음으로 친다(after) — 이번 화면은 "새 알림" 점을 그대로 보여 주고, 다음에 열면 사라진다.
// 읽음 단추를 따로 두지 않는다: 이 화면에 온 것이 곧 읽은 것이다. 지우기도 두지 않는다 — 알림은 저절로 쌓이는 기록이라 고를 일이 드물다.
import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { BellIcon, ChatIcon, CheckCircleIcon, FileTextIcon, GamepadIcon, TagIcon, TicketIcon, TrophyIcon } from "@/components/ui/icons";
import { NavPendingScope, PendingRegion } from "@/components/ui/nav-pending";
import { Page, PageHead } from "@/components/ui/page";
import { Bone, repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatPostDate } from "@/lib/format";
import { stagger } from "@/lib/motion";
import { NOTIFICATION_MESSAGES as M } from "@/lib/notifications/messages";
import { readPageParam } from "@/lib/pagination";
import { notificationsPath, ROUTES } from "@/lib/routes";
import type { NotificationKind } from "@/server/db/schema";
import { requireUserOrRedirect } from "@/server/auth/guards";
import { listMyNotificationsPage, markNotificationsRead, NOTIFICATION_PAGE_SIZE } from "@/server/services/notifications";

export const metadata: Metadata = { title: M.pageTitle, robots: { index: false } };

/** 갈래마다 그림 하나 — 줄을 읽기 전에 무슨 소식인지 눈이 먼저 가른다 */
const KIND_ICON: Record<NotificationKind, React.ReactNode> = {
  price_drop: <TagIcon size={17} />,
  comment: <ChatIcon size={17} />,
  approval: <CheckCircleIcon size={17} />,
  release: <GamepadIcon size={17} />,
  dev_news: <BellIcon size={17} />,
  payment: <TicketIcon size={17} />,
  notice: <BellIcon size={17} />,
  news: <FileTextIcon size={17} />,
  ranking: <TrophyIcon size={17} />,
};

/** 알림 판, 줄 상자, 갈래 그림 원 — 실물과 스켈레톤이 같은 틀을 쓴다 */
const LIST = "flex flex-col divide-y divide-line-soft overflow-hidden rounded-[var(--radius-panel)] bg-surface shadow-hair";
const ROW_BOX = "flex items-center gap-3.5 px-4 py-3.5 sm:px-5";
const ICON_DOT = "grid size-9 shrink-0 place-items-center rounded-full";

/** 스켈레톤 줄 수 — 한 화면을 채울 만큼(줄 하나 약 72px) */
const SKELETON_ROWS = 8;

/** 알림 글 막대 폭 — 줄마다 달라야 실제 목록처럼 읽힌다 */
const BODY_W = ["w-[62%]", "w-[48%]", "w-[70%]", "w-[54%]", "w-[40%]", "w-[66%]"] as const;

/**
 * 다시 조회 중 알림 목록 자리. 같은 판, 같은 줄 상자에 36px 원 하나, 알림 글 막대(14px x 1.5 줄 안 가운데) 하나, 짧은 시각 막대 하나.
 * 글 막대는 실물처럼 줄마다 폭이 다르고 판 끝까지 가지 않는다 — 긴 막대가 로딩바처럼 보였다(2026-12-17 사용자)
 */
function NotificationListSkeleton() {
  return (
    <ul className={LIST}>
      {repeat(SKELETON_ROWS, (i) => (
        <li key={i} className={ROW_BOX}>
          <Bone className={ICON_DOT} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Bone className={cn("my-[3px] h-[15px]", BODY_W[i % BODY_W.length])} />
            <Bone className="my-[3px] h-3 w-14" />
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = readPageParam((await searchParams).page);
  const [me, { items, total, unread }] = await Promise.all([requireUserOrRedirect(), listMyNotificationsPage(page)]);
  const totalPages = Math.max(Math.ceil(total / NOTIFICATION_PAGE_SIZE), 1);
  const unreadIds = items.filter((n) => !n.read).map((n) => n.id);
  if (unreadIds.length > 0) after(() => markNotificationsRead(me.id, unreadIds));

  return (
    <Page gap={22}>
      <NavPendingScope>
        <PageHead menuScreen title={M.pageTitle} note={
            total > 0 ? (
              <>
                {M.pageNoteTotal(total)}
                {/* 새 알림 수는 빨강(2026-11-23 사용자 "새 알림 빨간색으로") */}
                {unread > 0 && <b className="font-bold text-danger">{M.pageNoteUnread(unread)}</b>}
              </>
            ) : undefined
          } />
        <PendingRegion skeleton={<NotificationListSkeleton />}>
          {items.length === 0 ? (
            <EmptyState icon={<span className="bell-ring"><BellIcon size={20} /></span>} title={M.empty} description={M.pageEmptyBody} action={{ href: ROUTES.game, label: M.pageEmptyAction }} />
          ) : (
            <div className="flex flex-col gap-5">
              <ul className={LIST}>
                {items.map((n, i) => {
                  const body = (
                    <>
                      <span aria-hidden className={cn(ICON_DOT, n.read ? "bg-surface-2 text-mut" : "bg-surface-2 text-ink")}>
                        {KIND_ICON[n.kind]}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className={cn("text-[14px] leading-[1.5]", n.read ? "text-ink-2" : "font-semibold text-ink")}>{n.body}</span>
                        <span className="text-[12px] text-dim">{formatPostDate(n.createdAt)}</span>
                      </span>
                      {!n.read && (
                        <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] font-semibold text-danger">
                          <span aria-hidden className="size-2 rounded-full bg-danger" />
                          {M.unread}
                        </span>
                      )}
                    </>
                  );
                  return (
                    <li key={n.id} className="enter-item" style={stagger(i)}>
                      {n.link ? (
                        <Link href={n.link} className={cn(ROW_BOX, "transition-colors duration-fast hover:bg-surface-2")}>
                          {body}
                        </Link>
                      ) : (
                        <div className={ROW_BOX}>{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <Pagination page={page} totalPages={totalPages} hrefFor={notificationsPath} />
            </div>
          )}
        </PendingRegion>
      </NavPendingScope>
    </Page>
  );
}
